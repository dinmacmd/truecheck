import { test } from "node:test";
import assert from "node:assert/strict";
import { decideOutcome, type EvidenceItem, type OutcomeInput } from "./outcome.ts";

const ev = (...results: EvidenceItem["result"][]): EvidenceItem[] =>
  results.map((result, i) => ({
    check: (["logo_print", "batch_code", "seal", "registration", "barcode"] as const)[i],
    result,
    detail: "",
  }));

const base: OutcomeInput = {
  evidence: ev("match", "match", "unavailable", "unavailable"),
  hasReference: true,
  photoQualityOk: true,
  approvedReportsForBatch: 0,
  authorityConfirmedCounterfeit: false,
};

test("verified: 2+ matches, no mismatches, reference exists", () => {
  assert.equal(decideOutcome(base).outcome, "verified");
});

test("not verified with only one match", () => {
  const d = decideOutcome({ ...base, evidence: ev("match", "unavailable", "unavailable", "unavailable") });
  assert.equal(d.outcome, "inconclusive");
  assert.equal(d.reason, "not_enough_evidence");
});

test("unverified without reference packaging, even with matches", () => {
  const d = decideOutcome({ ...base, hasReference: false });
  assert.equal(d.outcome, "unverified");
  assert.equal(d.reason, "no_reference");
});

test("suspicious: any mismatch beats matches", () => {
  const d = decideOutcome({ ...base, evidence: ev("match", "match", "mismatch", "unavailable") });
  assert.equal(d.outcome, "suspicious");
  assert.equal(d.reason, "evidence_mismatch");
});

test("suspicious: 3+ approved reports for the batch", () => {
  const d = decideOutcome({ ...base, approvedReportsForBatch: 3 });
  assert.equal(d.outcome, "suspicious");
  assert.equal(d.reason, "batch_reported");
});

test("two approved reports is not enough", () => {
  assert.equal(decideOutcome({ ...base, approvedReportsForBatch: 2 }).outcome, "verified");
});

test("supporting checks alone never make a product verified", () => {
  const d = decideOutcome({ ...base, evidence: ev("match", "unavailable", "unavailable", "match", "match") });
  assert.equal(d.outcome, "inconclusive");
  assert.equal(d.matches, 1);
});

test("suspicious: registration number belongs to a different product", () => {
  const d = decideOutcome({ ...base, evidence: ev("match", "match", "match", "mismatch", "match") });
  assert.equal(d.outcome, "suspicious");
  assert.equal(d.reason, "evidence_mismatch");
});

test("an unreadable or odd barcode does not block a photo match", () => {
  const d = decideOutcome({ ...base, evidence: ev("match", "match", "unavailable", "unavailable", "conflict") });
  assert.equal(d.outcome, "verified");
});

test("inconclusive: conflicting evidence", () => {
  const d = decideOutcome({ ...base, evidence: ev("match", "match", "conflict", "unavailable") });
  assert.equal(d.outcome, "inconclusive");
  assert.equal(d.reason, "evidence_conflict");
});

test("inconclusive: low photo quality overrides everything except authority", () => {
  const d = decideOutcome({ ...base, photoQualityOk: false, evidence: ev("mismatch", "mismatch", "match", "match") });
  assert.equal(d.outcome, "inconclusive");
  assert.equal(d.reason, "photo_quality_low");
});

test("confirmed counterfeit only from authority flag", () => {
  assert.equal(decideOutcome({ ...base, authorityConfirmedCounterfeit: true }).outcome, "confirmed_counterfeit");
  const allMismatch = decideOutcome({ ...base, evidence: ev("mismatch", "mismatch", "mismatch", "mismatch", "mismatch") });
  assert.notEqual(allMismatch.outcome, "confirmed_counterfeit");
});

test("NAFDAC alert naming the number and batch: suspicious, never confirmed counterfeit", () => {
  const d = decideOutcome({ ...base, nafdacAlert: "batch", evidence: ev("match", "match", "match", "match", "match") });
  assert.equal(d.outcome, "suspicious");
  assert.equal(d.reason, "nafdac_alert");
  // It applies even when the photos are poor, and doesn't need reference packaging.
  assert.equal(decideOutcome({ ...base, nafdacAlert: "batch", photoQualityOk: false }).outcome, "suspicious");
  assert.equal(decideOutcome({ ...base, nafdacAlert: "number", hasReference: false }).outcome, "suspicious");
});

test("an authority's confirmation still wins over a NAFDAC alert match", () => {
  const d = decideOutcome({ ...base, nafdacAlert: "batch", authorityConfirmedCounterfeit: true });
  assert.equal(d.outcome, "confirmed_counterfeit");
});

test("no NAFDAC alert match (null or omitted) leaves every outcome as it was", () => {
  const inputs: OutcomeInput[] = [
    { ...base, evidence: ev("match", "match", "match") },
    { ...base, hasReference: false },
    { ...base, photoQualityOk: false },
    { ...base, evidence: ev("match", "match", "conflict") },
  ];
  for (const input of inputs) assert.deepEqual(decideOutcome({ ...input, nafdacAlert: null }), decideOutcome(input));
});

test("number not read: Inconclusive, never Unverified", () => {
  const noRef = decideOutcome({ ...base, hasReference: false, numberRead: false });
  assert.equal(noRef.outcome, "inconclusive");
  assert.equal(noRef.reason, "number_not_read");
  assert.notEqual(noRef.outcome, "unverified");
});

test("number not read: Inconclusive even when the packaging matches", () => {
  const d = decideOutcome({ ...base, numberRead: false, evidence: ev("match", "match", "match") });
  assert.equal(d.outcome, "inconclusive");
  assert.equal(d.reason, "number_not_read");
});

test("number not read: clear differences, reports, alerts and authorities still decide first", () => {
  assert.equal(decideOutcome({ ...base, numberRead: false, evidence: ev("mismatch", "match") }).outcome, "suspicious");
  assert.equal(decideOutcome({ ...base, numberRead: false, approvedReportsForBatch: 3 }).outcome, "suspicious");
  assert.equal(decideOutcome({ ...base, numberRead: false, nafdacAlert: "batch" }).outcome, "suspicious");
  assert.equal(decideOutcome({ ...base, numberRead: false, authorityConfirmedCounterfeit: true }).outcome, "confirmed_counterfeit");
  assert.equal(decideOutcome({ ...base, numberRead: false, photoQualityOk: false }).reason, "photo_quality_low");
});

test("number read (or typed): outcomes are as before", () => {
  const inputs: OutcomeInput[] = [
    { ...base, hasReference: false },
    { ...base, evidence: ev("match", "match", "match") },
    { ...base, evidence: ev("match", "match", "conflict") },
  ];
  for (const input of inputs) assert.deepEqual(decideOutcome({ ...input, numberRead: true }), decideOutcome(input));
  assert.equal(decideOutcome({ ...base, hasReference: false, numberRead: true }).outcome, "unverified");
});
