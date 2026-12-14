/**
 * Outcome rules. These are plain code, not the model: the model only reports
 * evidence, and this function decides what TrueCheck is allowed to say.
 *
 * Kept free of imports so it can be unit-tested with `node --test` directly.
 */

export const EVIDENCE_CHECKS = ["logo_print", "batch_code", "seal", "barcode"] as const;
export type EvidenceCheck = (typeof EVIDENCE_CHECKS)[number];

export const EVIDENCE_RESULTS = ["match", "mismatch", "conflict", "unavailable"] as const;
export type EvidenceResult = (typeof EVIDENCE_RESULTS)[number];

export interface EvidenceItem {
  check: EvidenceCheck;
  result: EvidenceResult;
  /** Plain-language explanation shown to the shopper. */
  detail: string;
}

export type Outcome =
  | "verified"
  | "suspicious"
  | "unverified"
  | "inconclusive"
  | "confirmed_counterfeit";

export type OutcomeReason =
  | "authority_confirmed_counterfeit"
  | "photo_quality_low"
  | "evidence_mismatch"
  | "batch_reported"
  | "no_reference"
  | "evidence_conflict"
  | "enough_matches"
  | "not_enough_evidence";

export interface OutcomeInput {
  evidence: EvidenceItem[];
  /** Reference packaging photos exist for this product. */
  hasReference: boolean;
  /** A registry record (e.g. NAFDAC sample table) exists for this product. */
  hasRegistryRecord: boolean;
  /** Photo quality acceptable (browser checks + model's own assessment). */
  photoQualityOk: boolean;
  /** Approved community reports for this product's batch. */
  approvedReportsForBatch: number;
  /**
   * Set only from a manufacturer / NAFDAC record. The AI can never set this.
   */
  authorityConfirmedCounterfeit: boolean;
}

export interface OutcomeDecision {
  outcome: Outcome;
  reason: OutcomeReason;
  matches: number;
  mismatches: number;
  conflicts: number;
}

export const SUSPICIOUS_REPORT_THRESHOLD = 3;
export const VERIFIED_MIN_MATCHES = 2;

export function decideOutcome(input: OutcomeInput): OutcomeDecision {
  const count = (r: EvidenceResult) => input.evidence.filter((e) => e.result === r).length;
  const matches = count("match");
  const mismatches = count("mismatch");
  const conflicts = count("conflict");
  const base = { matches, mismatches, conflicts };

  // Only an authority record can say "confirmed counterfeit".
  if (input.authorityConfirmedCounterfeit) {
    return { ...base, outcome: "confirmed_counterfeit", reason: "authority_confirmed_counterfeit" };
  }
  // Bad photos: we can't trust any comparison, mismatches included.
  if (!input.photoQualityOk) {
    return { ...base, outcome: "inconclusive", reason: "photo_quality_low" };
  }
  if (mismatches > 0) {
    return { ...base, outcome: "suspicious", reason: "evidence_mismatch" };
  }
  if (input.approvedReportsForBatch >= SUSPICIOUS_REPORT_THRESHOLD) {
    return { ...base, outcome: "suspicious", reason: "batch_reported" };
  }
  if (!input.hasReference && !input.hasRegistryRecord) {
    return { ...base, outcome: "unverified", reason: "no_reference" };
  }
  if (conflicts > 0) {
    return { ...base, outcome: "inconclusive", reason: "evidence_conflict" };
  }
  if (input.hasReference && matches >= VERIFIED_MIN_MATCHES) {
    return { ...base, outcome: "verified", reason: "enough_matches" };
  }
  return { ...base, outcome: "inconclusive", reason: "not_enough_evidence" };
}
