import assert from "node:assert/strict";
import { test } from "node:test";
import { nrnKey } from "../data/greenbook.ts";
import {
  cleanQuery,
  createRateLimiter,
  handleSuggest,
  highlightName,
  highlightNrn,
  isSearchDisabled,
  nameNeedle,
  NO_MATCH_MESSAGE,
  nrnPrefix,
  rankSuggestions,
  SEARCH_DISABLED_MESSAGE,
  SEARCH_ERROR_MESSAGE,
  type SuggestDeps,
  type Suggestion,
} from "./suggest.ts";

const AMOX: Suggestion = { id: "gb-1", name: "AG Amoxicillin", nrn: "A4-1234", maker: "AnnyGod Pharmaceutical Company Ltd" };

function deps(over: Partial<SuggestDeps> = {}): SuggestDeps & { calls: unknown[]; logged: unknown[] } {
  const calls: unknown[] = [];
  const logged: unknown[] = [];
  return {
    disabled: false,
    limiter: createRateLimiter({ limit: 100, windowMs: 1000 }),
    search: async (input) => {
      calls.push(input);
      return [AMOX];
    },
    logError: (message, err) => logged.push([message, err]),
    ...over,
    calls,
    logged,
  };
}

/* ------------------------------------------------------- NAFDAC numbers */

test("NAFDAC prefix ignores spaces, dashes and letter case", () => {
  assert.equal(nrnPrefix("a4 12"), "A412");
  assert.equal(nrnPrefix("A4-1234"), "A41234");
  assert.equal(nrnPrefix("a4–12"), "A412"); // en dash
  assert.equal(nrnPrefix(" 04/5678 "), "045678");
  assert.equal(nrnPrefix("A4"), "A4");
});

test("\"a4 12\" is a prefix of A4-1234 but not of A4-1324", () => {
  const p = nrnPrefix("a4 12")!;
  assert.ok(nrnKey("A4-1234").startsWith(p));
  assert.ok(!nrnKey("A4-1324").startsWith(p));
});

test("text that can't start a NAFDAC number gives no prefix", () => {
  assert.equal(nrnPrefix("paracetamol"), null); // no digit
  assert.equal(nrnPrefix("a"), null); // too short
  assert.equal(nrnPrefix("4"), null);
  assert.equal(nrnPrefix("50% off"), null); // other punctuation
  assert.equal(nrnPrefix(""), null);
});

test("name needle is lower case, without accents or LIKE wildcards", () => {
  assert.equal(nameNeedle("  Paracétamol  500 "), "paracetamol 500");
  assert.equal(nameNeedle("50%_off\\"), "50 off");
});

test("cleanQuery trims, collapses spaces and caps at 80 characters", () => {
  assert.equal(cleanQuery("  amox   500 "), "amox 500");
  assert.equal(cleanQuery(null), "");
  assert.equal(cleanQuery("x".repeat(200)).length, 80);
});

/* ------------------------------------------------------------ highlight */

test("highlights the typed letters in the name, preferring a word start", () => {
  assert.deepEqual(highlightName("AG Amoxicillin", "amox"), [
    { text: "AG ", match: false },
    { text: "Amox", match: true },
    { text: "icillin", match: false },
  ]);
  // "ol" occurs inside "Paracetamol" and at the start of "Olmesartan": the word start wins.
  assert.deepEqual(highlightName("Paracetamol Olmesartan", "ol")[1], { text: "Ol", match: true });
  assert.deepEqual(highlightName("Ibuprofen", "xyz"), [{ text: "Ibuprofen", match: false }]);
});

test("highlights the NAFDAC number up to the typed prefix, across the dash", () => {
  assert.deepEqual(highlightNrn("A4-1234", "A412"), [
    { text: "A4-12", match: true },
    { text: "34", match: false },
  ]);
  assert.deepEqual(highlightNrn("A4-1234", "B1"), [{ text: "A4-1234", match: false }]);
  assert.deepEqual(highlightNrn("A4-1234", null), [{ text: "A4-1234", match: false }]);
});

/* ------------------------------------------------- the three states */

test("results: status ok with up to 8 suggestions, and the parsed query goes to the search", async () => {
  const d = deps();
  const r = await handleSuggest("a4 12", "1.2.3.4", d);
  assert.equal(r.httpStatus, 200);
  assert.deepEqual(r.body, { status: "ok", query: "a4 12", suggestions: [AMOX] });
  assert.deepEqual(d.calls, [{ name: "a4 12", nrnPrefix: "A412", limit: 8 }]);
});

test("no results: status ok with an empty list, not an error", async () => {
  const r = await handleSuggest("zzzz", "ip", deps({ search: async () => [] }));
  assert.equal(r.httpStatus, 200);
  assert.deepEqual(r.body, { status: "ok", query: "zzzz", suggestions: [] });
  assert.equal(NO_MATCH_MESSAGE, "No product matches that name or number");
});

test("never more than 8 suggestions", async () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ ...AMOX, id: `gb-${i}` }));
  const r = await handleSuggest("amox", "ip", deps({ search: async () => many }));
  assert.equal(r.body.status === "ok" && r.body.suggestions.length, 8);
});

test("temporary error: a failed lookup is logged and returns 503 'try again', never 'disabled'", async () => {
  const boom = new Error("Database error (suggestProducts): connection reset");
  const d = deps({
    search: async () => {
      throw boom;
    },
  });
  const r = await handleSuggest("amox", "ip", d);
  assert.equal(r.httpStatus, 503);
  assert.deepEqual(r.body, { status: "error", query: "amox", message: SEARCH_ERROR_MESSAGE });
  assert.equal(d.logged.length, 1);
  assert.equal((d.logged[0] as unknown[])[1], boom);
});

test("disabled: only when the deliberate setting says so", async () => {
  const r = await handleSuggest("amox", "ip", deps({ disabled: true }));
  assert.deepEqual(r.body, { status: "disabled", query: "amox", message: SEARCH_DISABLED_MESSAGE });
  assert.equal(isSearchDisabled({ TRUECHECK_SEARCH_DISABLED: "true" }), true);
  assert.equal(isSearchDisabled({ TRUECHECK_SEARCH_DISABLED: " TRUE " }), true);
  // A missing or unclear setting leaves search on.
  assert.equal(isSearchDisabled({}), false);
  assert.equal(isSearchDisabled({ TRUECHECK_SEARCH_DISABLED: "" }), false);
  assert.equal(isSearchDisabled({ TRUECHECK_SEARCH_DISABLED: "1" }), false);
  assert.equal(isSearchDisabled({ TRUECHECK_SEARCH_DISABLED: "false" }), false);
});

test("very short input returns an empty list without searching", async () => {
  const d = deps();
  for (const q of [null, "", " ", "a", " b "]) {
    const r = await handleSuggest(q, "ip", d);
    assert.equal(r.httpStatus, 200);
    assert.deepEqual(r.body.status === "ok" && r.body.suggestions, []);
  }
  assert.equal(d.calls.length, 0);
});

/* ----------------------------------------------------------- rate limit */

test("rate limit: over the limit gets 429 'try again'; other callers and the next window are fine", async () => {
  let t = 0;
  const limiter = createRateLimiter({ limit: 3, windowMs: 1000, now: () => t });
  const d = deps({ limiter });
  for (let i = 0; i < 3; i++) assert.equal((await handleSuggest("amox", "a", d)).httpStatus, 200);
  const blocked = await handleSuggest("amox", "a", d);
  assert.equal(blocked.httpStatus, 429);
  assert.equal(blocked.body.status, "error");
  assert.equal((await handleSuggest("amox", "b", d)).httpStatus, 200);
  t = 1000;
  assert.equal((await handleSuggest("amox", "a", d)).httpStatus, 200);
  assert.equal(d.calls.length, 5);
});

/* -------------------------------------------------------------- ranking */

const cand = (name: string, nrn: string, ingredient: string | null, i = 0) => ({ id: `gb-${nrn}-${i}`, name, nrn, maker: "Maker", ingredient });

// Names as the register lists them: brands starting with "Para", and generics with Paracetamol as a word.
const PARA = [
  cand("Parakris Extra", "A11-100262", "Paracetamol, Caffeine"),
  cand("Parakris-500", "A4-5653", "Paracetamol"),
  cand("Paras Syringe", "A3-100932", null),
  cand("Paratex Syrup", "B4-1594", "Paracetamol"),
  cand("Paraton Syrup", "A11-100056", "Paracetamol"),
  cand("Paradana Syrup", "04-8286", "Paracetamol"),
  cand("Parakris Syrup", "A4-9001", "Paracetamol"),
  cand("Paratex Tablet", "B4-1595", "Paracetamol"),
  cand("Parasam Tablets", "A4-9002", "Paracetamol"),
  cand("Marley Paracetamol Injection", "A4-9003", "Paracetamol"),
  cand("Rexall Paracetamol", "A4-9004", "Paracetamol"),
  cand("Dizpharm Paracetamol", "A4-9005", "Paracetamol"),
  cand("Pinnacle Paracetamol", "A4-9006", "Paracetamol"),
  cand("Emzor Paramol", "A4-9007", "Paracetamol"), // "paramol" is a brand word, not the ingredient
];

test("\"para\" puts Paracetamol products in the top 8, ahead of brand names", () => {
  const top = rankSuggestions("para", null, PARA);
  assert.equal(top.length, 8);
  const paracetamol = top.filter((s) => /paracetamol/i.test(s.name));
  assert.ok(paracetamol.length >= 1, "a Paracetamol product is in the top 8");
  assert.match(top[0].name, /Paracetamol/);
  // No more than three for the same word while other matches remain, so brands still show.
  assert.equal(paracetamol.length, 3);
  assert.ok(top.some((s) => s.name.startsWith("Parakris")));
});

test("among names, shorter generic names come first", () => {
  const top = rankSuggestions("para", null, PARA);
  assert.deepEqual(top.slice(0, 3).map((s) => s.name), ["Rexall Paracetamol", "Dizpharm Paracetamol", "Pinnacle Paracetamol"]);
});

test("the typed text as a whole word ranks first", () => {
  const top = rankSuggestions("ibu", null, [
    cand("Ibuprofen Tablet", "A4-1", "Ibuprofen"),
    cand("Ibulife", "A4-2", "Ibuprofen"),
    cand("Ibu 400", "A4-3", "Ibuprofen"),
  ]);
  assert.equal(top[0].name, "Ibu 400");
  assert.equal(top[1].name, "Ibuprofen Tablet"); // generic before the brand "Ibulife"
});

test("a fourth match for the same word still beats weaker matches", () => {
  const top = rankSuggestions("para", null, [
    ...PARA.filter((c) => /Paracetamol/.test(c.name)), // four generics
    cand("Ultrapara Gel", "A4-9", null), // only similar
  ]);
  assert.equal(top.length, 5);
  assert.equal(top.at(-1)!.name, "Ultrapara Gel");
});

test("a typed NAFDAC number still ranks the exact number first, then by prefix", () => {
  const top = rankSuggestions("a4 12", "A412", [
    cand("Aminophylline Tablets", "A4-1233", null),
    cand("Exact Match Product", "A4-12", null),
    cand("Paracetamol", "A4-9999", "Paracetamol"),
  ]);
  assert.deepEqual(top.map((s) => s.name), ["Exact Match Product", "Aminophylline Tablets", "Paracetamol"]);
});
