"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { releaseMismatchedProducts } from "@/lib/business";
import { notify } from "@/lib/data/notifications";
import { publishAlert } from "@/lib/data/publish-alert";
import { getRepo } from "@/lib/data/repo";
import { adminClient } from "@/lib/supabase/server";
import { dispatchWebhooks } from "@/lib/webhooks";

export type AdminState = { ok: boolean; message: string } | null;

/** Approved reports for one product and batch that publish a community alert. */
const COMMUNITY_ALERT_THRESHOLD = 3;

const uuid = (v: FormDataEntryValue | null) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null);
const note = (form: FormData) => String(form.get("note") ?? "").trim().slice(0, 2000);

async function companyMembers(companyId: string): Promise<string[]> {
  const { data } = await adminClient().from("company_members").select("user_id").eq("company_id", companyId);
  return (data ?? []).map((m) => m.user_id as string);
}

/* Companies ------------------------------------------------------------------ */

export async function approveCompany(_prev: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin("/admin/companies");
  const id = uuid(form.get("company_id"));
  const registeredName = String(form.get("registered_name") ?? "").trim();
  if (!id) return { ok: false, message: "That company wasn't found." };
  if (registeredName.length < 4 || registeredName.length > 160) return { ok: false, message: "Enter the NAFDAC holder name (4–160 characters)." };
  const admin = adminClient();
  const { data: company } = await admin.from("companies").select("id, name, status").eq("id", id).maybeSingle();
  if (!company) return { ok: false, message: "That company wasn't found." };
  const { error } = await admin
    .from("companies")
    .update({ status: "verified", status_note: note(form) || null, registered_name: registeredName, verified_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, message: "Couldn't save. Try again." };
  const released = await releaseMismatchedProducts(id, registeredName);
  // Reports approved before the company was verified now reach it.
  const { data: products } = await admin.from("products").select("id").eq("company_id", id);
  const ids = (products ?? []).map((p) => p.id as string);
  if (ids.length) await admin.from("reports").update({ company_id: id }).in("product_id", ids).eq("status", "approved").is("company_id", null);
  await notify(await companyMembers(id), {
    kind: "business",
    title: `${company.name} is verified`,
    body: "Consumer checks now use your reference photos, and approved reports about your products reach you.",
    href: "/business",
  });
  refresh();
  return { ok: true, message: `Verified.${released ? ` ${released} product(s) didn't match the holder name and were released.` : ""}` };
}

export async function rejectCompany(_prev: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin("/admin/companies");
  const id = uuid(form.get("company_id"));
  const reason = note(form);
  if (!id) return { ok: false, message: "That company wasn't found." };
  if (reason.length < 10) return { ok: false, message: "Tell the company what to fix (at least a sentence). They'll see it." };
  const admin = adminClient();
  const { data: company } = await admin.from("companies").select("name").eq("id", id).maybeSingle();
  if (!company) return { ok: false, message: "That company wasn't found." };
  const { error } = await admin.from("companies").update({ status: "rejected", status_note: reason, verified_at: null }).eq("id", id);
  if (error) return { ok: false, message: "Couldn't save. Try again." };
  await notify(await companyMembers(id), { kind: "business", title: `${company.name}'s verification needs another look`, body: reason, href: "/business/verification" });
  refresh();
  return { ok: true, message: "Declined. The company can see your note and send documents again." };
}

/* Reports -------------------------------------------------------------------- */

async function tellReporter(userId: string | null, reportId: string, title: string, body: string) {
  if (!userId) return;
  const { data } = await adminClient().from("profiles").select("notify_reports").eq("id", userId).maybeSingle();
  if (data?.notify_reports === false) return;
  await notify([userId], { kind: "report", title, body, href: `/reports/${reportId}` });
}

export async function approveReport(_prev: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin("/admin/reports");
  const id = uuid(form.get("report_id"));
  if (!id) return { ok: false, message: "That report wasn't found." };
  const admin = adminClient();
  const { data: r } = await admin.from("reports").select("id, reference, user_id, status, product_id, product_name, batch_key, nafdac_number, kind, state, created_at").eq("id", id).maybeSingle();
  if (!r || r.status !== "pending") return { ok: false, message: "This report was already handled." };

  // Shared with the manufacturer only if a verified company manages the product.
  let companyId: string | null = null;
  if (r.product_id) {
    const { data: p } = await admin.from("products").select("company_id, companies(status)").eq("id", r.product_id).maybeSingle();
    const prod = p as unknown as { company_id: string | null; companies: { status: string } | null } | null;
    if (prod?.company_id && prod.companies?.status === "verified") companyId = prod.company_id;
  }
  const message = note(form);
  const { error } = await admin
    .from("reports")
    .update({ status: "approved", reviewed_at: new Date().toISOString(), reviewer_note: message || null, company_id: companyId })
    .eq("id", id)
    .eq("status", "pending");
  if (error) return { ok: false, message: "Couldn't save. Try again." };
  await admin.from("report_events").insert({ report_id: id, actor: "moderator", kind: "approved", body: message });
  await tellReporter(r.user_id, id, "Your report was approved", companyId ? "We've shared it with the manufacturer. You'll hear when they respond." : message || "Thank you. It now counts towards alerts for this batch.");

  if (companyId) {
    dispatchWebhooks(companyId, "report.approved", {
      report: { id, reference: r.reference, kind: r.kind, product_id: r.product_id, product_name: r.product_name, batch_code: r.batch_key, state: r.state, created_at: r.created_at },
    });
    const members = await companyMembers(companyId);
    await notify(members, { kind: "business", title: `New report: ${r.product_name}`, body: r.batch_key ? `Batch ${r.batch_key}` : "", href: `/business/reports/${id}` });
  }

  // Enough independent approved reports about one batch publish a community alert.
  let published = false;
  if (r.product_id && r.batch_key) {
    const { data: same } = await admin.from("reports").select("state").eq("product_id", r.product_id).eq("batch_key", r.batch_key).eq("status", "approved");
    const { count: existing } = await admin.from("alerts").select("id", { count: "exact", head: true }).eq("source", "community").eq("product_id", r.product_id).contains("batch_codes", [r.batch_key]);
    if ((same ?? []).length >= COMMUNITY_ALERT_THRESHOLD && !existing) {
      const states = new Map<string, number>();
      for (const s of same ?? []) if (s.state) states.set(s.state, (states.get(s.state) ?? 0) + 1);
      const state = [...states.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      const product = await getRepo().getProduct(r.product_id);
      const alertId = await publishAlert({
        source: "community",
        kind: "other",
        severity: "warning",
        title: `Several reports about ${r.product_name}, batch ${r.batch_key}`,
        body: `${(same ?? []).length} people reported problems with ${r.product_name}, batch ${r.batch_key}${state ? `, mostly in ${state}` : ""}. A TrueCheck moderator approved each report. This is not a confirmation that the batch is fake: check your pack and report anything that looks wrong.`,
        productId: r.product_id,
        productName: r.product_name,
        nrn: product?.registration.nrn ?? r.nafdac_number,
        batch: r.batch_key,
        state,
        companyId,
        reportId: id,
      });
      if (alertId) {
        published = true;
        await admin.from("report_events").insert({ report_id: id, actor: "system", kind: "alert_published", body: "Enough reports about this batch were approved to publish a community alert." });
      }
    }
  }
  refresh();
  return { ok: true, message: `Approved${companyId ? " and shared with the manufacturer" : ""}.${published ? " A community alert was published." : ""}` };
}

export async function rejectReport(_prev: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin("/admin/reports");
  const id = uuid(form.get("report_id"));
  const reason = note(form);
  if (!id) return { ok: false, message: "That report wasn't found." };
  if (reason.length < 10) return { ok: false, message: "Tell the reporter why, in at least a sentence. They'll see it." };
  const admin = adminClient();
  const { data: r } = await admin.from("reports").select("user_id, status").eq("id", id).maybeSingle();
  if (!r || r.status !== "pending") return { ok: false, message: "This report was already handled." };
  const { error } = await admin.from("reports").update({ status: "rejected", reviewed_at: new Date().toISOString(), reviewer_note: reason }).eq("id", id).eq("status", "pending");
  if (error) return { ok: false, message: "Couldn't save. Try again." };
  await admin.from("report_events").insert({ report_id: id, actor: "moderator", kind: "rejected", body: reason });
  await tellReporter(r.user_id, id, "Your report wasn't approved", reason);
  refresh();
  return { ok: true, message: "Not approved. The reporter can see your note." };
}

/* Inboxes ---------------------------------------------------------------------- */

export async function setMessageStatus(form: FormData): Promise<void> {
  await requireAdmin("/admin/messages");
  const id = uuid(form.get("id"));
  const status = form.get("status") === "open" ? "open" : "closed";
  if (id) await adminClient().from("contact_messages").update({ status }).eq("id", id);
  refresh();
}

export async function setExpertRequestStatus(form: FormData): Promise<void> {
  await requireAdmin("/admin/experts");
  const id = uuid(form.get("id"));
  const status = form.get("status") === "open" ? "open" : "closed";
  if (id) await adminClient().from("expert_requests").update({ status }).eq("id", id);
  refresh();
}
