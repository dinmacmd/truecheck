import { test } from "node:test";
import assert from "node:assert/strict";
import { decideOutcome, type EvidenceItem, type OutcomeInput } from "./outcome.ts";

const ev = (...results: EvidenceItem["result"][]): EvidenceItem[] =>
  results.map((result, i) => ({
    check: (["logo_print", "batch_code", "seal", "barcode"] as const)[i],
    result,
    detail: "",
  }));

const base: OutcomeInput = {
  evidence: ev("match", "match", "unavailable", "unavailable"),
  hasReference: true,
  hasRegistryRecord: true,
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

test("not verified without reference packaging, even with matches", () => {
  const d = decideOutcome({ ...base, hasReference: false });
  assert.equal(d.outcome, "inconclusive");
});

test("suspicious: any mismatch beats matches", () => {
  const d = decideOutcome({ ...base, evidence: ev("match", "match", "match", "mismatch") });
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

test("unverified: no reference and no registry record", () => {
  const d = decideOutcome({ ...base, hasReference: false, hasRegistryRecord: false });
  assert.equal(d.outcome, "unverified");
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
  const allMismatch = decideOutcome({ ...base, evidence: ev("mismatch", "mismatch", "mismatch", "mismatch") });
  assert.notEqual(allMismatch.outcome, "confirmed_counterfeit");
});
