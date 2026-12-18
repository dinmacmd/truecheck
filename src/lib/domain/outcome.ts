/**
 * Outcome rules. These are plain code, not the model: the model only reports
 * evidence, and this function decides what TrueCheck is allowed to say.
 *
 * Kept free of imports so it can be unit-tested with `node --test` directly.
 */

export const EVIDENCE_CHECKS = ["logo_print", "batch_code", "seal", "registration", "barcode", "nafdac_alert"] as const;
export type EvidenceCheck = (typeof EVIDENCE_CHECKS)[number];

/**
 * The photo comparison is the main evidence: only these checks can add up to "Verified".
 * "registration" (NAFDAC Greenbook lookup) and "barcode" (GS1 number checks) are supporting checks,
 * because a valid registration number or barcode can be copied onto a fake pack.
 * "nafdac_alert" records a NAFDAC alert that names this pack; it is evidence, the rule below uses OutcomeInput.nafdacAlert.
 */
export const PHOTO_CHECKS = ["logo_print", "batch_code", "seal"] as const satisfies readonly EvidenceCheck[];
export const isPhotoCheck = (check: EvidenceCheck) => (PHOTO_CHECKS as readonly string[]).includes(check);

export const EVIDENCE_RESULTS = ["match", "mismatch", "conflict", "unavailable"] as const;
export type EvidenceResult = (typeof EVIDENCE_RESULTS)[number];

export interface EvidenceItem {
  check: EvidenceCheck;
  result: EvidenceResult;
  /** Plain-language explanation shown to the shopper. */
  detail: string;
  /** Overrides the generic result word, e.g. "Registered" or "Valid number". */
  label?: string;
  /** Where the data came from, e.g. "NAFDAC Greenbook, snapshot 14 Dec 2026". */
  source?: string;
  /** A place the shopper can look this up themselves, e.g. Verified by GS1. */
  link?: { href: string; label: string };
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
  | "nafdac_alert"
  | "number_not_read"
  | "no_reference"
  | "evidence_conflict"
  | "enough_matches"
  | "not_enough_evidence";

export interface OutcomeInput {
  evidence: EvidenceItem[];
  /** Reference packaging photos exist for this product. */
  hasReference: boolean;
  /** Photo quality acceptable (browser checks + model's own assessment). */
  photoQualityOk: boolean;
  /** Approved community reports for this product's batch. */
  approvedReportsForBatch: number;
  /**
   * Set only from a manufacturer / NAFDAC record. The AI can never set this.
   */
  authorityConfirmedCounterfeit: boolean;
  /**
   * A NAFDAC alert bears on this pack (worked out by matchAlerts, from NAFDAC's own notices):
   *   "batch":  a serious alert names both the pack's NAFDAC number and its batch
   *   "number": an alert says the NAFDAC number itself is fake or doesn't belong to the product
   * Either makes the result Suspicious, never "Confirmed counterfeit". Omitted or null: no effect.
   */
  nafdacAlert?: "batch" | "number" | null;
  /**
   * Whether we have the pack's NAFDAC number: read from the photos, or typed by the shopper.
   * false makes the result Inconclusive (never Unverified or Verified): without the number we can't say more.
   * Omitted: not considered.
   */
  numberRead?: boolean;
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
  const photo = input.evidence.filter((e) => isPhotoCheck(e.check));
  const count = (r: EvidenceResult) => photo.filter((e) => e.result === r).length;
  const matches = count("match");
  // A registration number that belongs to a different product is a warning sign in its own right.
  const registrationMismatch = input.evidence.some((e) => e.check === "registration" && e.result === "mismatch");
  const mismatches = count("mismatch") + (registrationMismatch ? 1 : 0);
  const conflicts = count("conflict");
  const base = { matches, mismatches, conflicts };

  // Only an authority record can say "confirmed counterfeit".
  if (input.authorityConfirmedCounterfeit) {
    return { ...base, outcome: "confirmed_counterfeit", reason: "authority_confirmed_counterfeit" };
  }
  // NAFDAC's own alert names this pack. That doesn't depend on how good the photos are.
  if (input.nafdacAlert) {
    return { ...base, outcome: "suspicious", reason: "nafdac_alert" };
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
  // We couldn't read the NAFDAC number: say so, rather than "not on file". Clear differences above still count.
  if (input.numberRead === false) {
    return { ...base, outcome: "inconclusive", reason: "number_not_read" };
  }
  // Without reference packaging there is nothing to compare the photos with, registered or not.
  if (!input.hasReference) {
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
