import "server-only";
import { updateTag } from "next/cache";
import { adminClient } from "@/lib/supabase/server";
import { dispatchWebhooks } from "@/lib/webhooks";
import { nrnKey } from "./greenbook";
import { notify } from "./notifications";
import type { AlertKind, AlertSeverity } from "./nafdac-alerts";

export interface NewAlert {
  source: "community" | "manufacturer";
  kind: AlertKind;
  severity: AlertSeverity;
  title: string;
  body: string;
  productId: string | null;
  productName: string;
  nrn: string | null;
  batch: string | null;
  state: string | null;
  companyId: string | null;
  reportId: string | null;
}

/**
 * Publishes a community or manufacturer alert, then tells the people it concerns: those who chose alerts
 * for its state, and those who checked this product. Call only from a Server Action, after the server has
 * decided the alert is justified (3 approved reports, or a verified company's confirmation).
 */
export async function publishAlert(a: NewAlert): Promise<string | null> {
  const admin = adminClient();
  const { data, error } = await admin
    .from("alerts")
    .insert({
      source: a.source,
      kind: a.kind,
      severity: a.severity,
      title: a.title.slice(0, 300),
      body: a.body.slice(0, 2000),
      product_id: a.productId,
      product_names: [a.productName],
      batch_codes: a.batch ? [a.batch] : [],
      nrn_keys: a.nrn ? [nrnKey(a.nrn)] : [],
      state: a.state,
      company_id: a.companyId,
      report_id: a.reportId,
      published_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[publishAlert]", error?.message);
    return null;
  }
  updateTag("alerts");

  const recipients = new Set<string>();
  if (a.productId) {
    const { data: checkers } = await admin.from("checks").select("user_id").eq("product_id", a.productId).not("user_id", "is", null).limit(5000);
    for (const c of checkers ?? []) recipients.add(c.user_id as string);
  }
  const candidates = [...recipients];
  const wanted = new Set<string>();
  // People who checked the product, if they want alerts.
  for (let i = 0; i < candidates.length; i += 500) {
    const { data: rows } = await admin.from("profiles").select("id").in("id", candidates.slice(i, i + 500)).eq("notify_alerts", true);
    for (const r of rows ?? []) wanted.add(r.id as string);
  }
  // People who chose this state.
  if (a.state) {
    const { data: rows } = await admin.from("profiles").select("id").eq("state", a.state).eq("notify_alerts", true).limit(10000);
    for (const r of rows ?? []) wanted.add(r.id as string);
  }
  await notify([...wanted], {
    kind: "alert",
    title: a.title,
    body: a.source === "manufacturer" ? "Confirmed by the manufacturer." : "Based on several moderated reports.",
    href: `/alerts/${data.id}`,
  });

  // The company whose product it is hears about it too (if it isn't the one that published it).
  if (a.productId) {
    const { data: product } = await admin.from("products").select("company_id").eq("id", a.productId).maybeSingle();
    dispatchWebhooks(product?.company_id, "alert.published", {
      alert_id: data.id,
      source: a.source,
      kind: a.kind,
      title: a.title,
      product_id: a.productId,
      batch: a.batch,
      state: a.state,
    });
  }
  return data.id as string;
}
