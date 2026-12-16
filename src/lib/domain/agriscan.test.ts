import assert from "node:assert/strict";
import { test } from "node:test";
import { scanVerdict, type ScanResult } from "./agriscan.ts";

const base: ScanResult = { photo_usable: true, photo_problem: null, photo_tip: null, crop_matches: true, looks_healthy: false, likely: null, other_possibilities: [], actions: [] };
const guess = (confidence: "high" | "medium" | "low") => ({ name: "Cassava mosaic disease", kind: "disease" as const, confidence, signs: "" });

test("unusable photos come first", () => assert.equal(scanVerdict({ ...base, photo_usable: false, likely: guess("high") }), "photo_problem"));
test("wrong crop", () => assert.equal(scanVerdict({ ...base, crop_matches: false }), "wrong_crop"));
test("high and medium guesses are shown", () => {
  assert.equal(scanVerdict({ ...base, likely: guess("high") }), "likely");
  assert.equal(scanVerdict({ ...base, likely: guess("medium") }), "likely");
});
test("a low-confidence guess is no confident match", () => assert.equal(scanVerdict({ ...base, likely: guess("low") }), "no_confident_match"));
test("nothing found and not healthy is no confident match", () => assert.equal(scanVerdict(base), "no_confident_match"));
test("healthy", () => assert.equal(scanVerdict({ ...base, looks_healthy: true }), "healthy"));
