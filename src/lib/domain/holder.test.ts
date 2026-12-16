import assert from "node:assert/strict";
import { test } from "node:test";
import { holderMatches, normaliseHolder } from "./holder.ts";

test("normalises company suffixes and punctuation", () => {
  assert.equal(normaliseHolder("Emzor Pharmaceutical Ind. Ltd."), "emzor pharmaceutical ind");
  assert.equal(normaliseHolder("May & Baker Nigeria PLC"), "may baker");
});

test("same company with different suffixes matches", () => {
  assert.ok(holderMatches("Artemis Lab Limited", "ARTEMIS LAB LTD"));
  assert.ok(holderMatches("May & Baker Nigeria Plc", "May and Baker"));
});

test("a longer trading name that starts with the registered name matches", () => {
  assert.ok(holderMatches("Fidson Healthcare Plc", "Fidson"));
});

test("different companies and tiny names don't match", () => {
  assert.equal(holderMatches("Emzor Pharmaceutical", "Fidson Healthcare"), false);
  assert.equal(holderMatches("Abc Ltd", "Abc"), false); // too short to be sure
  assert.equal(holderMatches("Greenfield Pharma", "Green"), false); // not a whole-word prefix
  assert.equal(holderMatches(null, "Fidson"), false);
});
