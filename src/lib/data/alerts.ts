import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isSupabaseConfigured, publicClient } from "@/lib/supabase/server";
import type { AlertKind, AlertSeverity } from "./nafdac-alerts";
import { nrnKey } from "./greenbook";

/**
 * Safety alerts shown to shoppers.
 *   nafdac:       NAFDAC public alerts (snapshot, imported by scripts/import-nafdac-alerts.ts)
 *   manufacturer: a verified company confirmed a batch of its product as counterfeit
 *   community:    3 or more moderated reports about the same batch
 */

export type AlertSource = "nafdac" | "manufacturer" | "community";

export interface Alert {
  id: string;
  source: AlertSource;
  reference: string | null;
  kind: AlertKind;
  severity: AlertSeverity;
  title: string;
  body: string;
  productNames: string[];
  batchCodes: string[];
  nrnKeys: string[];
  state: string | null;
  link: string | null;
  publishedAt: string;
  snapshotTakenOn: string | null;
  productId: string | null;
}

const COLUMNS =
  "id, source, reference, kind, severity, title, body, product_names, batch_codes, nrn_keys, state, link, published_at, snapshot_taken_on, product_id";

type Row = {
  id: string;
  source: AlertSource;
  reference: string | null;
  kind: AlertKind;
  severity: AlertSeverity;
  title: string;
  body: string;
  product_names: string[];
  batch_codes: string[];
  nrn_keys: string[];
  state: string | null;
  link: string | null;
  published_at: string;
  snapshot_taken_on: string | null;
  product_id: string | null;
};

const toAlert = (r: Row): Alert => ({
  id: r.id,
  source: r.source,
  reference: r.reference,
  kind: r.kind,
  severity: r.severity,
  title: r.title,
  body: r.body,
  productNames: r.product_names ?? [],
  batchCodes: r.batch_codes ?? [],
  nrnKeys: r.nrn_keys ?? [],
  state: r.state,
  link: r.link,
  publishedAt: r.published_at,
  snapshotTakenOn: r.snapshot_taken_on,
  productId: r.product_id,
});

/** Filters on the alerts pages. "fakes" covers counterfeit and falsified; "warnings" the rest. */
export const ALERT_FILTERS = {
  all: { label: "All", kinds: null },
  recalls: { label: "Recalls", kinds: ["recall"] },
  fakes: { label: "Fakes", kinds: ["counterfeit", "falsified"] },
  warnings: { label: "Other warnings", kinds: ["substandard", "unregistered", "watchlist", "other"] },
} as const satisfies Record<string, { label: string; kinds: AlertKind[] | null }>;
export type AlertFilter = keyof typeof ALERT_FILTERS;

export const isAlertFilter = (v: unknown): v is AlertFilter => typeof v === "string" && v in ALERT_FILTERS;

export const ALERT_KIND_LABEL: Record<AlertKind, string> = {
  counterfeit: "Counterfeit",
  falsified: "Falsified",
  recall: "Recall",
  substandard: "Substandard",
  watchlist: "Watchlist",
  unregistered: "Unregistered",
  other: "Safety notice",
};

export function alertSourceLabel(a: Pick<Alert, "source" | "snapshotTakenOn">): string {
  if (a.source === "nafdac") return "NAFDAC public alert";
  if (a.source === "manufacturer") return "Confirmed by the manufacturer";
  return "Moderated community reports";
}

export interface AlertPage {
  alerts: Alert[];
  total: number;
}

/** Newest first. Cached for a few minutes; new community and manufacturer alerts invalidate the "alerts" tag. */
export async function listAlerts(opts: { filter?: AlertFilter; state?: string | null; q?: string | null; page?: number; pageSize?: number } = {}): Promise<AlertPage> {
  "use cache";
  cacheLife("minutes");
  cacheTag("alerts");
  if (!isSupabaseConfigured()) return { alerts: [], total: 0 };
  const pageSize = Math.min(opts.pageSize ?? 20, 50);
  const page = Math.max(1, opts.page ?? 1);
  let query = publicClient()
    .from("alerts")
    .select(COLUMNS, { count: "exact" })
    .order("published_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  const kinds = ALERT_FILTERS[opts.filter ?? "all"].kinds;
  if (kinds) query = query.in("kind", kinds as unknown as string[]);
  if (opts.state) query = query.eq("state", opts.state);
  const q = opts.q?.trim().slice(0, 60);
  if (q) query = query.ilike("title", `%${q.replace(/[%_,()]/g, " ")}%`);
  const { data, count, error } = await query;
  if (error) throw new Error(`listAlerts: ${error.message}`);
  return { alerts: ((data ?? []) as Row[]).map(toAlert), total: count ?? 0 };
}

export async function getAlert(id: string): Promise<Alert | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("alerts");
  if (!isSupabaseConfigured() || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await publicClient().from("alerts").select(COLUMNS).eq("id", id).maybeSingle<Row>();
  if (error) throw new Error(`getAlert: ${error.message}`);
  return data ? toAlert(data) : null;
}

/**
 * Alerts that name this NAFDAC number or batch. Used by MedSight and check results.
 * A batch on its own is only a match together with the product's NAFDAC number or product id, because
 * different makers can use the same batch code.
 */
export async function findAlertsFor(opts: { nrn?: string | null; batch?: string | null; productId?: string | null }): Promise<Alert[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("alerts");
  if (!isSupabaseConfigured()) return [];
  const key = opts.nrn ? nrnKey(opts.nrn) : null;
  const batch = opts.batch ? opts.batch.toUpperCase().replace(/\s+/g, "") : null;
  const ors: string[] = [];
  if (key && key.length >= 5) ors.push(`nrn_keys.cs.{${key}}`);
  if (opts.productId && /^gb-\d+$/.test(opts.productId)) ors.push(`product_id.eq.${opts.productId}`);
  if (!ors.length) return [];
  const { data, error } = await publicClient().from("alerts").select(COLUMNS).or(ors.join(",")).order("published_at", { ascending: false }).limit(10);
  if (error) throw new Error(`findAlertsFor: ${error.message}`);
  const alerts = ((data ?? []) as Row[]).map(toAlert);
  if (!batch) return alerts;
  // Put alerts that name this batch first.
  return alerts.sort((a, b) => Number(b.batchCodes.includes(batch)) - Number(a.batchCodes.includes(batch)));
}

/** Alerts for every NAFDAC number on a pack (read off it, or the picked product's), newest first, without repeats. */
export async function findAlertsForPack(opts: { nrns: (string | null | undefined)[]; batch?: string | null; productId?: string | null }): Promise<Alert[]> {
  const nrns = [...new Set(opts.nrns.filter((n): n is string => !!n).map(nrnKey))];
  const lists = await Promise.all(
    (nrns.length ? nrns : [null]).map((nrn) => findAlertsFor({ nrn, batch: opts.batch, productId: opts.productId })),
  );
  const seen = new Set<string>();
  return lists.flat().filter((a) => !seen.has(a.id) && !!seen.add(a.id));
}

/**
 * Alerts whose title names a product with this name ("artemetrin ds", from alertNameNeedle). Only used to
 * suggest comparing the batch: it never changes a result.
 */
export async function findAlertsByName(needle: string): Promise<Alert[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("alerts");
  const q = needle.replace(/[%_,()\\]/g, " ").trim().slice(0, 60);
  if (!isSupabaseConfigured() || q.length < 4) return [];
  const { data, error } = await publicClient().from("alerts").select(COLUMNS).ilike("title", `%${q.replace(/ +/g, "%")}%`).order("published_at", { ascending: false }).limit(10);
  if (error) throw new Error(`findAlertsByName: ${error.message}`);
  return ((data ?? []) as Row[]).map(toAlert);
}

/** Where "Check yours" goes: MedSight for medicines named by NAFDAC number, otherwise a photo check. */
export function checkHrefFor(a: Pick<Alert, "source" | "nrnKeys" | "batchCodes">): string {
  if (a.nrnKeys[0]) {
    const q = new URLSearchParams({ nrn: a.nrnKeys[0] });
    return `/medsight/confirm?${q}`;
  }
  return a.source === "nafdac" ? "/medsight" : "/check";
}

/** "19 Aug 2026" in Lagos time. */
export function formatAlertDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" }).format(new Date(iso));
}

/** Alerts that name any of a company's products (by NAFDAC number or product id), or that the company published. */
export async function alertsForCompany(opts: { companyId: string; productIds: string[]; nrns: string[] }): Promise<Alert[]> {
  if (!isSupabaseConfigured()) return [];
  const keys = [...new Set(opts.nrns.map(nrnKey).filter((k) => k.length >= 5))];
  const ids = opts.productIds.filter((id) => /^gb-\d+$/.test(id));
  const ors = [`company_id.eq.${opts.companyId}`];
  if (keys.length) ors.push(`nrn_keys.ov.{${keys.join(",")}}`);
  if (ids.length) ors.push(`product_id.in.(${ids.join(",")})`);
  const { data, error } = await publicClient().from("alerts").select(COLUMNS).or(ors.join(",")).order("published_at", { ascending: false }).limit(100);
  if (error) throw new Error(`alertsForCompany: ${error.message}`);
  return ((data ?? []) as Row[]).map(toAlert);
}
