/**
 * Facts pulled out of NAFDAC public alerts (snapshot from scripts/fetch-nafdac-alerts.ts).
 *
 * The app shows only these facts, the title and a link to the notice on nafdac.gov.ng. Extraction is
 * deliberately conservative: a batch or NAFDAC number is kept only when the notice labels it as one.
 */
import { nrnKey } from "./greenbook.ts";

export interface NafdacAlertPost {
  postId: number;
  publishedAt: string;
  link: string;
  title: string;
  text: string;
}

export interface NafdacAlertSnapshotFile {
  source: "NAFDAC public alerts";
  url: string;
  takenOn: string;
  count: number;
  posts: NafdacAlertPost[];
}

export type AlertKind = "counterfeit" | "falsified" | "recall" | "substandard" | "watchlist" | "unregistered" | "other";
export type AlertSeverity = "info" | "warning" | "danger";

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta",
  "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi",
  "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto",
  "Taraba", "Yobe", "Zamfara",
] as const;

/** "Public Alert No. 042/2026" from titles written many ways ("No:0020/2019", "No.028/2022", "Alert: 019/2022"). */
export function alertReference(title: string): string | null {
  const m = title.match(/public\s+alert\s*(?:no\.?|number)?\s*[:.]?\s*0*(\d{1,3})\s*\/\s*(\d{4})/i);
  if (!m) return null;
  return `Public Alert No. ${m[1].padStart(3, "0")}/${m[2]}`;
}

/** What kind of alert it is, from the title first (most specific word wins), then the opening of the text. */
export function alertKind(title: string, text = ""): AlertKind {
  const order: [AlertKind, RegExp][] = [
    ["falsified", /\bfalsified\b/i],
    ["counterfeit", /\b(counterfeit|fake)\b/i],
    ["recall", /\brecall(s|ed|ing)?\b|\bwithdraw(al|n)?\b/i],
    ["substandard", /\bsubstandard\b|\bcontaminat/i],
    ["watchlist", /\bwatch-?list\b/i],
    ["unregistered", /\bunregistered\b|\bnot registered\b|\bunauthori[sz]ed\b/i],
  ];
  for (const source of [title, text.slice(0, 600)]) {
    for (const [kind, re] of order) if (re.test(source)) return kind;
  }
  return "other";
}

export function alertSeverity(kind: AlertKind): AlertSeverity {
  return kind === "counterfeit" || kind === "falsified" || kind === "recall" ? "danger" : kind === "other" ? "info" : "warning";
}

const BATCH_STOP = /^(NUMBER|NUMBERS|NO|NOS|DATE|EXPIRY|MANUFACTURING|MANUFACTURED|AND|THE|OF|IS|ARE|STATED|PRODUCT|NAFDAC|N\/A|NA|UNKNOWN|NOT|INFORMATION)$/;

/** Batch or lot numbers the notice labels as such, normalised (upper case, no spaces). */
export function extractBatchCodes(text: string): string[] {
  const found = new Set<string>();
  const re = /\b(?:batch|lot)\s*(?:numbers?|nos?\.?|#)?\s*[:.\-–]?\s*((?:[A-Za-z0-9][A-Za-z0-9\-/.]{1,24}(?:\s*(?:,|;|&|\band\b)\s*)?){1,8})/gi;
  for (const m of text.matchAll(re)) {
    for (const raw of m[1].split(/\s*(?:,|;|&|\band\b)\s*/i)) {
      const t = raw.replace(/[.\-/]+$/, "").toUpperCase();
      if (t.length < 3 || t.length > 20) continue;
      if (!/\d/.test(t)) continue; // real batch codes carry digits
      if (BATCH_STOP.test(t)) continue;
      if (/^\d{1,2}\/\d{2,4}$/.test(t) || (/^\d{4}$/.test(t) && +t > 1990 && +t < 2100)) continue; // dates and years
      if (/^(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(t)) continue; // yyyymmdd dates
      found.add(t);
    }
  }
  return [...found].slice(0, 20);
}

const NRN_TOKEN = /\b([A-Z]\d{1,2}-\d{3,6}|\d{2}-\d{4,6})(?:L)?\b/g;

/** NAFDAC registration numbers written next to "NAFDAC Reg…" (including ones the notice says are fake). */
export function extractNrns(text: string): string[] {
  const found = new Set<string>();
  const re = /NAFDAC\s*(?:Reg(?:istration)?\.?\s*(?:Number|No\.?|Nos?\.?)?|NRN|No\.)\s*[:.\-–]?\s*([^.;]{0,80})/gi;
  for (const m of text.matchAll(re)) {
    for (const t of m[1].toUpperCase().matchAll(NRN_TOKEN)) found.add(t[1]);
  }
  return [...found].slice(0, 20);
}

/** First Nigerian state the notice names, for showing alerts near the reader. */
export function extractState(text: string): string | null {
  let best: { state: string; at: number } | null = null;
  for (const s of NIGERIAN_STATES) {
    const name = s === "FCT" ? "(?:FCT|Federal Capital Territory|Abuja)" : s.replace(" ", "\\s+");
    // "Niger" is also the country "Niger Republic" and part of "Nigeria": require "Niger State".
    const re = s === "Niger" ? /\bNiger\s+State\b/ : new RegExp(`\\b${name}\\b(?!\\s+Republic)`);
    const m = re.exec(text);
    if (m && (!best || m.index < best.at)) best = { state: s, at: m.index };
  }
  return best?.state ?? null;
}

/** Product named in the title, with the "Public Alert No. …" prefix and alert wording removed. */
export function productHint(title: string): string {
  return title
    .replace(/^.*?public\s+alert\s*(?:no\.?|number)?\s*[:.]?\s*\d+(?:\s*\/\s*\d{4})?\s*[-–—:]?\s*/i, "")
    .replace(/^(?:public\s+)?alert\s+on\s+(?:the\s+)?/i, "")
    .replace(/^(?:sale|seizure|circulation|distribution|recall|surveillance and mop up)\s+(?:and\s+\w+\s+)?of\s+(?:the\s+)?/i, "")
    .replace(/^(?:suspected\s+|confirmed\s+)?(?:substandard\s+and\s+)?(?:counterfeit|falsified|fake|unregistered)(?:\/falsified)?\s+(?:of\s+)?/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export interface AlertRow {
  external_id: string;
  source: "nafdac";
  reference: string | null;
  kind: AlertKind;
  severity: AlertSeverity;
  title: string;
  body: string;
  product_names: string[];
  batch_codes: string[];
  nrn_keys: string[];
  state: string | null;
  link: string;
  published_at: string;
  snapshot_taken_on: string;
}

/** Short factual excerpt: the opening of the notice, cut at a sentence end. */
export function excerpt(text: string, max = 320): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "));
  return (end > 120 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, "") + "…").trim();
}

export function alertFromPost(post: NafdacAlertPost, takenOn: string): AlertRow {
  const kind = alertKind(post.title, post.text);
  return {
    external_id: `nafdac-${post.postId}`,
    source: "nafdac",
    reference: alertReference(post.title),
    kind,
    severity: alertSeverity(kind),
    title: post.title,
    body: excerpt(post.text),
    product_names: [productHint(post.title)].filter((n) => n.length > 2),
    batch_codes: extractBatchCodes(post.text),
    nrn_keys: extractNrns(post.text).map(nrnKey),
    state: extractState(`${post.title} ${post.text}`),
    link: post.link,
    // WordPress dates are Lagos time (UTC+1) without an offset.
    published_at: new Date(`${post.publishedAt}+01:00`).toISOString(),
    snapshot_taken_on: takenOn,
  };
}
