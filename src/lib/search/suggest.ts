/**
 * Search-as-you-type over the NAFDAC Greenbook: query parsing, highlighting, the rate limiter and the
 * request handler behind /api/search/suggest. No Next.js or database imports, so `npm test` can load it.
 */
import { nrnInputPrefix, nrnKey } from "../data/greenbook.ts";

export const SUGGEST_MIN_CHARS = 2;
export const SUGGEST_LIMIT = 8;
export const SUGGEST_MAX_QUERY = 80;

export interface Suggestion {
  /** "gb-<Greenbook product id>". */
  id: string;
  name: string;
  nrn: string;
  /** Registration holder, as the Greenbook lists it. */
  maker: string | null;
}

/**
 * ok        the search ran; suggestions may be empty ("no product matches").
 * error     a temporary failure (database, network, too many requests): show "try again".
 * disabled  switched off on purpose with TRUECHECK_SEARCH_DISABLED=true. Never inferred from a missing setting.
 */
export type SuggestBody =
  | { status: "ok"; query: string; suggestions: Suggestion[] }
  | { status: "error"; query: string; message: string }
  | { status: "disabled"; query: string; message: string };

export const SEARCH_ERROR_MESSAGE = "Couldn't search right now, try again.";
export const SEARCH_DISABLED_MESSAGE = "Product search is switched off for now.";
export const NO_MATCH_MESSAGE = "No product matches that name or number";

/** Only an explicit "true" turns search off; an unset or misspelt variable leaves it on. */
export const isSearchDisabled = (env: Record<string, string | undefined>) => env.TRUECHECK_SEARCH_DISABLED?.trim().toLowerCase() === "true";

/** Trims, collapses spaces and caps the length. */
export function cleanQuery(raw: string | null | undefined): string {
  return (raw ?? "").replace(/\s+/g, " ").trim().slice(0, SUGGEST_MAX_QUERY);
}

/**
 * The NAFDAC number prefix to look for, ignoring spaces, dashes and letter case ("a4 12" → "A412"), or null
 * when the text can't be the start of a number. Uses the same parser as the full search and MedSight, so a
 * pasted label ("NAFDAC Reg. No: 02-1234") and the letter O for zero ("O2-1234") work here too.
 */
export function nrnPrefix(query: string): string | null {
  const key = nrnInputPrefix(query);
  return key && key.length >= SUGGEST_MIN_CHARS && /\d/.test(key) ? key : null;
}

/** Text for name matching: lower case, accents removed, LIKE wildcards dropped. */
export function nameNeedle(query: string): string {
  return query
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[%_\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface Segment {
  text: string;
  match: boolean;
}

const plain = (text: string): Segment[] => (text ? [{ text, match: false }] : []);

/** Splits a product name so the typed letters can be shown in bold: the first match at a word start, else anywhere. */
export function highlightName(name: string, query: string): Segment[] {
  const q = query.trim().toLowerCase();
  if (!q) return plain(name);
  const lower = name.toLowerCase();
  let at = -1;
  for (let i = lower.indexOf(q); i !== -1; i = lower.indexOf(q, i + 1)) {
    if (i === 0 || !/[a-z0-9]/i.test(lower[i - 1])) {
      at = i;
      break;
    }
    if (at === -1) at = i;
  }
  if (at === -1) return plain(name);
  return [...plain(name.slice(0, at)), { text: name.slice(at, at + q.length), match: true }, ...plain(name.slice(at + q.length))];
}

/** Bolds the leading characters of a NAFDAC number that the typed prefix covers ("A412" over "A4-1234" → "A4-12"). */
export function highlightNrn(nrn: string, prefix: string | null): Segment[] {
  if (!prefix || !nrnKey(nrn).startsWith(prefix)) return plain(nrn);
  let seen = 0;
  let end = 0;
  while (end < nrn.length && seen < prefix.length) {
    if (/[A-Za-z0-9]/.test(nrn[end])) seen++;
    end++;
  }
  return [{ text: nrn.slice(0, end), match: true }, ...plain(nrn.slice(end))];
}

/* ---------------------------------------------------------------- ranking */

/** A possible suggestion, with the active ingredient used for ranking. */
export interface Candidate extends Suggestion {
  ingredient: string | null;
}

const words = (s: string) => nameNeedle(s).split(/[^a-z0-9]+/).filter(Boolean);

/** At most this many suggestions per matched word (e.g. "paracetamol"), while other matches remain. */
const PER_WORD = 3;

/**
 * Orders candidates for the suggestion list:
 *  1. the NAFDAC number typed (exact, then by prefix);
 *  2. names that start with the text, and names with a word that starts with the text when that word is the
 *     product's own generic ingredient ("para" → "Marley Paracetamol Injection");
 *  3. other names with a word starting with the text; 4. similar names.
 * Within a group: the text as a whole word first, then generic names, then shorter names. No more than
 * three suggestions share the same matched word, so one generic doesn't fill the list.
 */
export function rankSuggestions(name: string, nrnPrefixKey: string | null, candidates: Candidate[], limit = SUGGEST_LIMIT): Suggestion[] {
  const q = nameNeedle(name);
  const scored = candidates.map((c, i) => {
    const key = nrnKey(c.nrn);
    const n = nameNeedle(c.name);
    const ws = words(c.name);
    const matched = ws.find((w) => w.startsWith(q.split(" ")[0] ?? "")) ?? null;
    const ingredient = new Set(words(c.ingredient ?? ""));
    const generic = !!matched && ingredient.has(matched);
    const starts = n.startsWith(q);
    const wordStart = !!matched && !starts;
    const tier =
      nrnPrefixKey && key === nrnPrefixKey ? 5
      : nrnPrefixKey && key.startsWith(nrnPrefixKey) ? 4
      : starts || (wordStart && generic) ? 3
      : wordStart ? 2
      : 1;
    const whole = new RegExp(`(^|[^a-z0-9])${q.replace(/[.*+?^${}()|[\]\\]/g, "\\/* ------------------------------------------------------------ rate limiter */")}($|[^a-z0-9])`).test(n);
    return { c, i, tier, whole, generic, group: tier >= 4 ? key : (matched ?? n) };
  });
  scored.sort(
    (a, b) =>
      b.tier - a.tier ||
      Number(b.whole) - Number(a.whole) ||
      Number(b.generic) - Number(a.generic) ||
      a.c.name.length - b.c.name.length ||
      a.c.name.localeCompare(b.c.name) ||
      a.i - b.i,
  );
  // Variety: within a group, a fourth suggestion for the same matched word waits behind the group's others.
  const perWord = new Map<string, number>();
  const ranked = scored.map((s, pos) => {
    const n = (perWord.get(s.group) ?? 0) + 1;
    perWord.set(s.group, n);
    return { ...s, pos, held: s.tier < 4 && n > PER_WORD };
  });
  ranked.sort((a, b) => b.tier - a.tier || Number(a.held) - Number(b.held) || a.pos - b.pos);
  return ranked.slice(0, limit).map(({ c }) => ({ id: c.id, name: c.name, nrn: c.nrn, maker: c.maker }));
}

/* ------------------------------------------------------------ rate limiter */

export interface RateLimiter {
  /** True when this caller may make another request now. */
  take(key: string): boolean;
}

/** A fixed-window counter per caller, kept in memory. Basic: each server instance counts on its own. */
export function createRateLimiter({ limit, windowMs, now = Date.now }: { limit: number; windowMs: number; now?: () => number }): RateLimiter {
  const windows = new Map<string, { start: number; count: number }>();
  return {
    take(key) {
      const t = now();
      if (windows.size > 10_000) {
        for (const [k, w] of windows) if (t - w.start >= windowMs) windows.delete(k);
      }
      const w = windows.get(key);
      if (!w || t - w.start >= windowMs) {
        windows.set(key, { start: t, count: 1 });
        return true;
      }
      w.count++;
      return w.count <= limit;
    },
  };
}

/* ---------------------------------------------------------------- handler */

export interface SuggestDeps {
  disabled: boolean;
  limiter: RateLimiter;
  /** Searches the register. Throws on a database or network failure. */
  search: (input: { name: string; nrnPrefix: string | null; limit: number }) => Promise<Suggestion[]>;
  logError: (message: string, err: unknown) => void;
}

export interface SuggestResult {
  httpStatus: number;
  body: SuggestBody;
}

export async function handleSuggest(rawQuery: string | null, caller: string, deps: SuggestDeps): Promise<SuggestResult> {
  const query = cleanQuery(rawQuery);
  if (deps.disabled) return { httpStatus: 200, body: { status: "disabled", query, message: SEARCH_DISABLED_MESSAGE } };
  // Too short to search: an empty list, not an error.
  if (query.length < SUGGEST_MIN_CHARS) return { httpStatus: 200, body: { status: "ok", query, suggestions: [] } };
  if (!deps.limiter.take(caller)) {
    return { httpStatus: 429, body: { status: "error", query, message: "Too many searches at once. Wait a moment and try again." } };
  }
  try {
    const suggestions = await deps.search({ name: nameNeedle(query), nrnPrefix: nrnPrefix(query), limit: SUGGEST_LIMIT });
    return { httpStatus: 200, body: { status: "ok", query, suggestions: suggestions.slice(0, SUGGEST_LIMIT) } };
  } catch (err) {
    deps.logError(`[search/suggest] lookup failed for a ${query.length}-character query`, err);
    return { httpStatus: 503, body: { status: "error", query, message: SEARCH_ERROR_MESSAGE } };
  }
}
