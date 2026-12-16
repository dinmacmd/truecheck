"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { NIGERIAN_STATES } from "@/lib/data/nafdac-alerts";
import { getRepo, normaliseBatch } from "@/lib/data/repo";
import { newReportReference, REPORT_KINDS, type ReportKind } from "@/lib/data/reports";
import { checkFiles, filesFrom, uploadFiles } from "@/lib/storage";
import { adminClient, isSupabaseConfigured, userClient } from "@/lib/supabase/server";

export type ReportState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

const uuid = /^[0-9a-f-]{36}$/i;
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .transform((s) => s || null);

const NewReport = z.object({
  kinds: z.array(z.enum(Object.keys(REPORT_KINDS) as [ReportKind, ...ReportKind[]])).min(1, "Choose at least one"),
  description: z.string().trim().min(10, "Tell us a little more (10 characters or more)").max(2000, "Keep it under 2,000 characters"),
  productId: z.string().regex(/^gb-\d+$/).nullable(),
  productName: optional(160),
  checkId: z.string().regex(uuid).nullable(),
  batchCode: z
    .string()
    .trim()
    .max(40, "Batch codes are shorter than that")
    .regex(/^[A-Za-z0-9\-/ .]*$/, "Use only the letters, numbers and dashes printed on the pack")
    .transform((s) => s || null),
  nafdacNumber: optional(30),
  storeName: optional(120),
  storeArea: optional(120),
  state: z.union([z.literal(""), z.enum(NIGERIAN_STATES)]).transform((s) => s || null),
  boughtOn: z
    .string()
    .trim()
    .transform((s) => s || null)
    .refine((s) => !s || (/^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(s) <= new Date()), "Choose a date that isn't in the future"),
  hurt: z.enum(["yes", "no", "unsure"]).catch("unsure"),
});

/* Figma: C-D23–C-D26 · Report a product, and C-M47 · Report a product we don't know. */
export async function createReport(_prev: ReportState, form: FormData): Promise<ReportState> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Reports can't be sent from this copy of TrueCheck because it has no database." };
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Your session ran out. Sign in again; your report is still on this page." };

  const parsed = NewReport.safeParse({
    kinds: form.getAll("kinds"),
    description: form.get("description") ?? "",
    productId: form.get("product_id") || null,
    productName: form.get("product_name") ?? "",
    checkId: form.get("check_id") || null,
    batchCode: form.get("batch_code") ?? "",
    nafdacNumber: form.get("nafdac_number") ?? "",
    storeName: form.get("store_name") ?? "",
    storeArea: form.get("store_area") ?? "",
    state: form.get("state") ?? "",
    boughtOn: form.get("bought_on") ?? "",
    hurt: form.get("hurt"),
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Some answers need another look.", errors };
  }
  const v = parsed.data;

  // The product: a registered one (looked up again here, never trusted from the form) or a name typed in.
  const product = v.productId ? await getRepo().getProduct(v.productId) : null;
  if (v.productId && !product) return { ok: false, message: "We couldn't find that product any more. Choose it again.", errors: { product: "Choose the product again" } };
  const productName = product?.name ?? v.productName;
  if (!productName) return { ok: false, message: "Some answers need another look.", errors: { product: "Choose the product, or type its name as printed on the pack" } };

  // A check can only be attached by the person who ran it.
  let checkId: string | null = null;
  if (v.checkId) {
    const { data } = await (await userClient()).from("checks").select("id").eq("id", v.checkId).eq("user_id", user.id).maybeSingle();
    checkId = data?.id ?? null;
  }

  const photos = filesFrom(form, "photos");
  const photoProblem = await checkFiles(photos, { max: 6 });
  if (photoProblem) return { ok: false, message: photoProblem, errors: { photos: photoProblem } };

  // Several kinds can apply; the first chosen is the report's kind and the rest go in the description.
  const kind = v.hurt === "yes" ? "bad_reaction" : v.kinds[0];
  const extras = v.kinds.filter((k) => k !== kind).map((k) => REPORT_KINDS[k].label);
  const description = [
    v.description,
    extras.length ? `Also: ${extras.join("; ")}.` : "",
    v.hurt === "yes" ? "Someone got hurt or unwell." : v.hurt === "unsure" ? "Not sure whether anyone got unwell." : "",
  ]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 2000);

  const id = crypto.randomUUID();
  let paths: string[] = [];
  try {
    paths = await uploadFiles("report-photos", `${user.id}/${id}`, photos);
  } catch (err) {
    console.error("[createReport upload]", err);
    return { ok: false, message: "Your photos didn't upload. Check your connection and try again." };
  }

  const admin = adminClient();
  let reference = "";
  for (let attempt = 0; attempt < 4 && !reference; attempt++) {
    const candidate = newReportReference();
    const { error } = await admin.from("reports").insert({
      id,
      reference: candidate,
      user_id: user.id,
      check_id: checkId,
      kind,
      product_id: product?.id ?? null,
      product_name: productName,
      batch_code: v.batchCode,
      batch_key: v.batchCode ? normaliseBatch(v.batchCode) : null,
      nafdac_number: product?.registration.nrn ?? v.nafdacNumber,
      store_name: v.storeName,
      store_area: v.storeArea,
      state: v.state,
      bought_on: v.boughtOn,
      where_bought: [v.storeName, v.storeArea, v.state].filter(Boolean).join(", ") || null,
      description,
      photos: paths,
      status: "pending",
    });
    if (!error) reference = candidate;
    else if (error.code !== "23505") {
      console.error("[createReport insert]", error.message);
      break;
    }
  }
  if (!reference) {
    if (paths.length) await admin.storage.from("report-photos").remove(paths);
    return { ok: false, message: "We couldn't send your report just now. Please try again." };
  }
  await admin.from("report_events").insert({ report_id: id, actor: "reporter", kind: "sent", body: "" });
  redirect(`/reports/${id}?sent=1`);
}

/* Report status (C-D27, C-M44) --------------------------------------------- */

async function ownReport(id: string) {
  const user = await getSessionUser();
  if (!user || !uuid.test(id)) return null;
  const { data } = await (await userClient()).from("reports").select("id, status").eq("id", id).eq("user_id", user.id).maybeSingle();
  return data as { id: string; status: string } | null;
}

export async function withdrawReport(_prev: ReportState, form: FormData): Promise<ReportState> {
  const report = await ownReport(String(form.get("id") ?? ""));
  if (!report) return { ok: false, message: "That report wasn't found." };
  if (report.status !== "pending") return { ok: false, message: "A moderator has already looked at this report, so it can't be withdrawn. Add information instead." };
  const admin = adminClient();
  const { error } = await admin.from("reports").update({ status: "withdrawn" }).eq("id", report.id).eq("status", "pending");
  if (error) return { ok: false, message: "We couldn't withdraw it just now. Please try again." };
  await admin.from("report_events").insert({ report_id: report.id, actor: "reporter", kind: "withdrawn", body: String(form.get("reason") ?? "").trim().slice(0, 500) });
  refresh();
  return { ok: true, message: "Report withdrawn." };
}

export async function addReportInfo(_prev: ReportState, form: FormData): Promise<ReportState> {
  const report = await ownReport(String(form.get("id") ?? ""));
  if (!report) return { ok: false, message: "That report wasn't found." };
  if (report.status === "withdrawn" || report.status === "rejected") return { ok: false, message: "This report is closed. Send a new report instead." };
  const body = String(form.get("body") ?? "").trim();
  if (body.length < 3) return { ok: false, message: "", errors: { body: "Write what you'd like to add" } };
  if (body.length > 2000) return { ok: false, message: "", errors: { body: "Keep it under 2,000 characters" } };
  const { error } = await adminClient().from("report_events").insert({ report_id: report.id, actor: "reporter", kind: "info_added", body });
  if (error) return { ok: false, message: "We couldn't add that just now. Please try again." };
  refresh();
  return { ok: true, message: "Added. The moderator will see it." };
}
