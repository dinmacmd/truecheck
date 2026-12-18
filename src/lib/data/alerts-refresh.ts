/**
 * Daily refresh of NAFDAC public alerts (Vercel Cron → /api/cron/alerts).
 *
 * Reads the newest posts in NAFDAC's "Recalls and Safety Alerts" category from the site's public WordPress
 * JSON, the same source as scripts/fetch-nafdac-alerts.ts, and adds alerts we don't have yet.
 * Safe to run repeatedly: existing alerts are never changed or deleted (insert-if-missing on external_id).
 * If NAFDAC's site is down, slow or returns anything unexpected, nothing is written.
 * No Next.js or database imports, so `npm test` can load it.
 */
import { timingSafeEqual } from "node:crypto";
import { alertFromPost, type AlertRow, type NafdacAlertPost } from "./nafdac-alerts.ts";

export const NAFDAC_ALERTS_API = "https://nafdac.gov.ng/wp-json/wp/v2/posts";
export const NAFDAC_ALERTS_CATEGORY = 29; // "Recalls and Safety Alerts"
const PER_PAGE = 20; // NAFDAC posts a few alerts a month; the newest 20 cover any gap between daily runs
const TIMEOUT_MS = 20_000;
const UA = "Mozilla/5.0 (compatible; TrueCheck-alerts/1.0; daily check of public alerts)";

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', lt: "<", gt: ">", nbsp: " ", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', ndash: "–", mdash: "—", hellip: "…" };
const decode = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n: string) => ENTITIES[n.toLowerCase()] ?? m);

/** HTML → plain text, as the snapshot script does. */
export const htmlToText = (html: string) =>
  decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<\/(p|td|th|tr|li|h\d)>/gi, "$& ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

interface RawPost {
  id: number;
  date: string;
  link: string;
  title: { rendered: string };
  content: { rendered: string };
}

const isRawPost = (p: unknown): p is RawPost => {
  const r = p as RawPost;
  return !!r && typeof r.id === "number" && typeof r.date === "string" && typeof r.link === "string" && typeof r.title?.rendered === "string" && typeof r.content?.rendered === "string";
};

export type RefreshResult =
  | { status: "ok"; fetched: number; added: number }
  | { status: "skipped"; reason: string };

export interface RefreshDeps {
  fetch: typeof fetch;
  /** Inserts rows whose external_id isn't stored yet; returns how many were new. Throws on a database error. */
  insertMissing: (rows: AlertRow[]) => Promise<number>;
  today: () => string; // "YYYY-MM-DD", the snapshot date stored with each alert
}

export async function refreshNafdacAlerts(deps: RefreshDeps): Promise<RefreshResult> {
  const url = `${NAFDAC_ALERTS_API}?categories=${NAFDAC_ALERTS_CATEGORY}&per_page=${PER_PAGE}&orderby=date&order=desc&_fields=id,date,link,title,content`;
  let raw: unknown;
  try {
    const res = await deps.fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    if (!res.ok) return { status: "skipped", reason: `NAFDAC returned HTTP ${res.status}` };
    raw = await res.json();
  } catch (err) {
    return { status: "skipped", reason: `NAFDAC unreachable: ${(err as Error).message}` };
  }
  // Anything but a list of well-formed posts (an error page, a maintenance notice): write nothing.
  if (!Array.isArray(raw) || raw.length === 0 || !raw.every(isRawPost)) return { status: "skipped", reason: "NAFDAC returned no usable posts" };

  const takenOn = deps.today();
  const posts: NafdacAlertPost[] = raw.map((p) => ({ postId: p.id, publishedAt: p.date, link: p.link, title: htmlToText(p.title.rendered), text: htmlToText(p.content.rendered) }));
  const rows = posts.map((p) => alertFromPost(p, takenOn));
  const added = await deps.insertMissing(rows);
  return { status: "ok", fetched: rows.length, added };
}

/** Vercel Cron sends "Authorization: Bearer <CRON_SECRET>". Without a configured secret, nobody is let in. */
export function cronAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret || secret.length < 16 || !header) return false;
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
