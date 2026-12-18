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
