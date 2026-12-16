"use server";

import { refresh } from "next/cache";
import { requireCompany } from "@/lib/auth";
import { publishAlert } from "@/lib/data/publish-alert";
import { notify } from "@/lib/data/notifications";
import { adminClient } from "@/lib/supabase/server";

export type InvestigationState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

const UPDATE_LABEL = {
  investigating: "The manufacturer is investigating your report",
  genuine: "The manufacturer says this item is genuine",
  closed: "The manufacturer closed your report",
} as const;

/** An approved report shared with the person's (verified) company. */
async function ownReport(reportId: string, opts: { roles?: ("owner" | "admin" | "member")[] } = {}) {
  const { user, company } = await requireCompany("/business/reports", { verified: true, roles: opts.roles });
  if (!/^[0-9a-f-]{36}$/i.test(reportId)) return null;
  const { data } = await adminClient()
    .from("reports")
    .select("id, reference, user_id, product_id, product_name, batch_code, batch_key, nafdac_number, state, company_id, company_status, status")
    .eq("id", reportId)
    .eq("company_id", company.id)
    .eq("status", "approved")
    .maybeSingle();
  return data ? { user, company, report: data } : null;
}

async function tellReporter(userId: string | null, reportId: string, title: string, body: string) {
  if (!userId) return;
  const { data } = await adminClient().from("profiles").select("notify_reports").eq("id", userId).maybeSingle();
  if (data?.notify_reports === false) return;
  await notify([userId], { kind: "report", title, body, href: `/reports/${reportId}` });
}

export async function updateInvestigation(_prev: InvestigationState, form: FormData): Promise<InvestigationState> {
  const own = await ownReport(String(form.get("report_id") ?? ""));
  if (!own) return { ok: false, message: "That report wasn't found." };
  const status = String(form.get("company_status") ?? "") as keyof typeof UPDATE_LABEL;
  if (!(status in UPDATE_LABEL)) return { ok: false, message: "Choose a status." };
  if (own.report.company_status === "confirmed_counterfeit") return { ok: false, message: "This report is already confirmed as counterfeit." };
  const note = String(form.get("note") ?? "").trim();
  if (note.length > 2000) return { ok: false, message: "", errors: { note: "Keep the message under 2,000 characters." } };
  if ((status === "genuine" || status === "closed") && note.length < 10) {
    return { ok: false, message: "", errors: { note: "Tell the reporter what you found, in at least a sentence." } };
  }
  const admin = adminClient();
  const { error } = await admin.from("reports").update({ company_status: status, company_note: note || null }).eq("id", own.report.id);
  if (error) return { ok: false, message: "We couldn't save that just now. Please try again." };
  const events: { report_id: string; actor: string; kind: string; body: string }[] = [{ report_id: own.report.id, actor: "company", kind: "company_status", body: UPDATE_LABEL[status] }];
  if (note) events.push({ report_id: own.report.id, actor: "company", kind: "company_note", body: note });
  await admin.from("report_events").insert(events);
  await tellReporter(own.report.user_id, own.report.id, UPDATE_LABEL[status], note || `Report ${own.report.reference ?? ""}`.trim());
  refresh();
  return { ok: true, message: "Saved. The reporter can see this update." };
}

/**
 * The company confirms that the reported batch is not theirs. From then on, checks of this product and batch
 * show "Confirmed counterfeit", a manufacturer alert is published, and people who checked the product are told.
 */
export async function confirmCounterfeit(_prev: InvestigationState, form: FormData): Promise<InvestigationState> {
  const own = await ownReport(String(form.get("report_id") ?? ""), { roles: ["owner", "admin"] });
  if (!own) return { ok: false, message: "Only owners and admins of a verified company can confirm a counterfeit." };
  const { report, company, user } = own;
  if (!report.product_id || !report.batch_key) return { ok: false, message: "This report has no registered product and batch code, so there's nothing specific to confirm." };
  if (report.company_status === "confirmed_counterfeit") return { ok: false, message: "This report is already confirmed as counterfeit." };
  const evidence = String(form.get("evidence") ?? "").trim();
  const errors: Record<string, string> = {};
  if (evidence.length < 10) errors.evidence = "Say how you know, e.g. “Batch ABC123 was never produced; our batch codes are 8 characters.”";
  else if (evidence.length > 2000) errors.evidence = "Keep this under 2,000 characters.";
  if (form.get("attest") !== "on") errors.attest = "Tick to confirm.";
  if (Object.keys(errors).length) return { ok: false, message: "", errors };

  const admin = adminClient();
  const { error } = await admin.from("counterfeit_confirmations").insert({
    company_id: company.id,
    product_id: report.product_id,
    batch_code: report.batch_key,
    evidence,
    report_id: report.id,
    confirmed_by: user.id,
  });
  // 23505: this batch is already confirmed (e.g. from another report). The alert already exists then.
  if (error && error.code !== "23505") return { ok: false, message: "We couldn't save the confirmation just now. Please try again." };
  const fresh = !error;

  await admin.from("reports").update({ company_status: "confirmed_counterfeit" }).eq("id", report.id);
  const events: { report_id: string; actor: string; kind: string; body: string }[] = [
    { report_id: report.id, actor: "company", kind: "company_status", body: `${company.name} confirmed batch ${report.batch_key} is counterfeit` },
  ];
  if (fresh) {
    const alertId = await publishAlert({
      source: "manufacturer",
      kind: "counterfeit",
      severity: "danger",
      title: `Counterfeit ${report.product_name}, batch ${report.batch_key}`,
      body: `${company.name}, the registered holder, has confirmed that ${report.product_name} with batch ${report.batch_key} was not made or distributed by them. If you have this batch, stop using it and report where you bought it.`,
      productId: report.product_id,
      productName: report.product_name,
      nrn: report.nafdac_number,
      batch: report.batch_key,
      state: null,
      companyId: company.id,
      reportId: report.id,
    });
    if (alertId) events.push({ report_id: report.id, actor: "system", kind: "alert_published", body: "A public alert about this batch was published." });
  }
  await admin.from("report_events").insert(events);
  await tellReporter(report.user_id, report.id, "Confirmed: the item you reported is counterfeit", `${company.name} confirmed batch ${report.batch_key} is not theirs. Thank you for reporting it.`);
  refresh();
  return { ok: true, message: fresh ? "Confirmed. Checks of this batch now show “Confirmed counterfeit”, and an alert was published." : "Confirmed. This batch was already confirmed earlier." };
}
