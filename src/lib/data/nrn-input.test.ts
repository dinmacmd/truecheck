import assert from "node:assert/strict";
import { test } from "node:test";
import { extractNrn, isOnlyNrn, nrnInputPrefix, nrnKey, parseNrnInput } from "./greenbook.ts";
import { createRateLimiter, handleSuggest, nameNeedle, nrnPrefix } from "../search/suggest.ts";

/** Search through handleSuggest and return what it asked the database for. */
async function searchedFor(query: string) {
  const calls: unknown[] = [];
  await handleSuggest(query, "ip", {
    disabled: false,
    limiter: createRateLimiter({ limit: 100, windowMs: 1000 }),
    search: async (input) => {
      calls.push(input);
      return [];
    },
    logError: () => {},
  });
  return calls[0];
}

/* --------------------------------------------------- old 4/1/9086 numbers */

test("old 4/1/9086 numbers parse whole and match the stored record's key (MedSight lookup)", () => {
  // The four records NAFDAC lists in this format.
  for (const stored of ["4/1/9086", "4/1/4430", "4/1/2252", "4/1/8146"]) {
    assert.equal(parseNrnInput(stored), stored);
    assert.equal(nrnKey(parseNrnInput(stored)!), nrnKey(stored)); // findRegistrations looks up by this key
    assert.equal(isOnlyNrn(stored), true); // MedSight sends it straight to the details step
  }
  assert.equal(parseNrnInput(" 4 / 1 / 9086 "), "4/1/9086");
  assert.equal(parseNrnInput("NAFDAC Reg. No: 4/1/9086"), "4/1/9086");
});

test("Verify's photo reader is unchanged", () => {
  assert.equal(extractNrn("A4-1234"), "A4-1234");
  assert.equal(extractNrn("NAFDAC Reg. No.: A4-4724"), "A4-4724");
  assert.equal(extractNrn("4/1/9086"), "1-9086"); // the old behaviour Verify keeps
});

/* ---------------------------------------------------- letter O as zero */

test("the letter O reads as zero inside a NAFDAC number", () => {
  assert.equal(parseNrnInput("O2-1234"), "02-1234");
  assert.equal(parseNrnInput("o2 1234"), "02-1234");
  assert.equal(parseNrnInput("A4-1O23"), "A4-1023");
  assert.equal(parseNrnInput("a4-1o23"), "A4-1023");
  assert.equal(parseNrnInput("4/1/9O86"), "4/1/9086");
  assert.equal(isOnlyNrn("O2-1234"), true);
  assert.equal(nrnPrefix("O2"), "02");
  assert.equal(nrnPrefix("A4-1O"), "A410");
});

test("\"Ovaltine\" still searches as a name: no O-to-zero, no number", async () => {
  assert.equal(parseNrnInput("Ovaltine"), null);
  assert.equal(nrnInputPrefix("Ovaltine"), null);
  assert.equal(nrnPrefix("Ovaltine"), null);
  assert.equal(nrnPrefix("Ov"), null);
  assert.equal(nameNeedle("Ovaltine"), "ovaltine");
  assert.deepEqual(await searchedFor("Ovaltine"), { name: "ovaltine", nrnPrefix: null, limit: 8 });
  // Names with O elsewhere keep their letters too.
  assert.deepEqual(await searchedFor("Omeprazole 20"), { name: "omeprazole 20", nrnPrefix: null, limit: 8 });
});

/* ------------------------------------------------------ leading zeros */

test("leading zeros are never dropped", () => {
  assert.equal(parseNrnInput("02-1234"), "02-1234");
  assert.equal(parseNrnInput("02 1234"), "02-1234");
  assert.equal(parseNrnInput("04-5678"), "04-5678");
  assert.equal(nrnKey("02-1234"), "021234");
  assert.notEqual(nrnKey(parseNrnInput("02-1234")!), nrnKey("2-1234"));
});

/* ------------------------------------------------------- pasted labels */

test("pasted label text gives the number, in the full search and in suggestions alike", async () => {
  const label = "NAFDAC Reg. No: 02-1234";
  assert.equal(parseNrnInput(label), "02-1234");
  assert.equal(isOnlyNrn(label), true);
  assert.equal(nrnPrefix(label), "021234");
  assert.equal(nrnPrefix("NAFDAC Registration Number: A4-1234"), "A41234");
  assert.equal(nrnPrefix("Reg. No.: O2-1234"), "021234");
  assert.equal(((await searchedFor(label)) as { nrnPrefix: string }).nrnPrefix, "021234");
  // A number inside other text is found, but isn't "only a number".
  assert.equal(parseNrnInput("NAFDAC Reg. No.: A4-4724 Batch 230701"), "A4-4724");
  assert.equal(isOnlyNrn("NAFDAC Reg. No.: A4-4724 Batch 230701"), false);
});

test("partly typed numbers still give a prefix", () => {
  assert.equal(nrnPrefix("a4 12"), "A412");
  assert.equal(nrnPrefix("A11"), "A11");
  assert.equal(nrnPrefix("4/1/90"), "4190");
  assert.equal(nrnPrefix("a"), null);
  assert.equal(nrnPrefix("paracetamol"), null);
});
