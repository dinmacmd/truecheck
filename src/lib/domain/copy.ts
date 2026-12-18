import type { EvidenceCheck, EvidenceResult, Outcome, OutcomeReason } from "./outcome";

/** Shopper-facing wording. AI is never presented as proof. */
export const OUTCOME_COPY: Record<Outcome, { label: string; headline: string; summary: string; nextStep: string }> = {
  verified: {
    label: "Verified",
    headline: "The packaging matches the manufacturer's reference",
    summary: "The signs we could check match the manufacturer's reference packaging. This lowers the risk, but no photo check is proof.",
    nextStep: "Keep your receipt and check the expiry date before you use it.",
  },
  suspicious: {
    label: "Suspicious",
    headline: "Some details don't match the original",
    summary: "At least one sign is different from the genuine packaging, or other shoppers have reported this batch. Only the manufacturer or NAFDAC can confirm a counterfeit.",
    nextStep: "Don't use it yet. Report it so the manufacturer can look into it.",
  },
  unverified: {
    label: "Unverified",
    headline: "We don't have this product's packaging on file yet",
    summary: "We don't have reference packaging for this product, so we couldn't compare your photos. Any registration or barcode checks are shown below, but a valid number can be copied.",
    nextStep: "Check the NAFDAC number on the pack matches the product, or buy from an authorised pharmacy or store.",
  },
  inconclusive: {
    label: "Inconclusive",
    headline: "We couldn't reach a clear result",
    summary: "The evidence is mixed or the photos weren't clear enough to compare. This is not a sign that the product is fake.",
    nextStep: "Retake the photos in good light, holding the phone steady.",
  },
  confirmed_counterfeit: {
    label: "Confirmed counterfeit",
    headline: "This batch is confirmed counterfeit",
    summary: "The manufacturer or NAFDAC has confirmed this batch is counterfeit. This comes from their record, not from our photo check.",
    nextStep: "Don't use it. Return it to the seller and report where you bought it.",
  },
};

export const REASON_COPY: Record<OutcomeReason, string> = {
  authority_confirmed_counterfeit: "This batch code is on the authority's counterfeit list.",
  photo_quality_low: "The photos were too blurry or dark to compare reliably.",
  evidence_mismatch: "At least one sign is clearly different from the genuine packaging, or the NAFDAC number belongs to another product.",
  batch_reported: "Three or more shoppers' reports about this batch have been approved.",
  number_not_read: "We couldn't read the NAFDAC number on the pack, so we can't say more yet. Type the number or retake the photo closer.",
  nafdac_alert: "A NAFDAC alert names this pack's NAFDAC number and batch, or says the number on it is fake. Only NAFDAC or the manufacturer can confirm a counterfeit.",
  no_reference: "No reference packaging on file, so the photos couldn't be compared.",
  evidence_conflict: "Some signs match and others don't.",
  enough_matches: "Two or more packaging signs match and none are different.",
  not_enough_evidence: "Not enough packaging signs were visible to compare.",
};

export const CHECK_COPY: Record<EvidenceCheck, { label: string; slotHint: string }> = {
  logo_print: { label: "Logo and print", slotHint: "Front of pack" },
  batch_code: { label: "Batch code", slotHint: "Batch / expiry panel" },
  seal: { label: "Seal", slotHint: "Seal or tamper strip" },
  registration: { label: "NAFDAC registration", slotHint: "Front of pack" },
  barcode: { label: "Barcode", slotHint: "Barcode" },
  nafdac_alert: { label: "NAFDAC alert", slotHint: "NAFDAC number and batch" },
};

export const RESULT_COPY: Record<EvidenceResult, string> = {
  // Figma Evidence Row (9:174): qualitative results only, no percentages.
  match: "Match",
  mismatch: "Differs",
  conflict: "Conflicting",
  unavailable: "Not available",
};
