import "server-only";
import { alertSourceLabel, findAlertsForPack, formatAlertDate, type Alert } from "@/lib/data/alerts";
import { productId } from "@/lib/data/greenbook";
import type { Repo } from "@/lib/data/repo";
import type { Product } from "@/lib/data/types";
import { matchAlerts } from "@/lib/domain/alert-match";
import { decideOutcome, isPhotoCheck, type EvidenceItem, type OutcomeDecision } from "@/lib/domain/outcome";
import { registrationEvidence } from "@/lib/domain/supporting";

/**
 * Everything after the photo reading: the register lookup, NAFDAC alerts, reports and the outcome rules.
 * Used when a check is created, and again when the shopper types a number we couldn't read, so both follow
 * exactly the same rules. No model call happens here.
 */
export async function decideCheck(args: {
  repo: Repo;
  /** The product the shopper picked, if any. */
  selected: Product | null;
  /** The three photo checks (logo_print, batch_code, seal). */
  photoEvidence: EvidenceItem[];
  barcodeItem: EvidenceItem;
  /** The NAFDAC number: read from the photos, or typed by the shopper (nrnTyped). */
  nrn: string | null;
  nrnTyped: boolean;
  batch: string | null;
  hasReference: boolean;
  photoQualityOk: boolean;
}) {
  const { repo, selected, nrn, batch } = args;
  const snapshot = await repo.getSnapshot();
  const found = nrn && snapshot ? await repo.findRegistrations(nrn) : [];
  let registration = registrationEvidence({ selected: selected?.registration ?? null, read: nrn, found, snapshot });
  if (nrn && args.nrnTyped) {
    registration = {
      ...registration,
      detail: `Number entered by you: ${nrn}. ${registration.detail}`,
      source: registration.source ? `${registration.source} · number entered by you` : "Number entered by you",
    };
  }

  // No product picked: name the check after the registration on the pack, if we found one.
  const product = selected ?? (found[0] ? await repo.getProduct(productId(found[0].greenbookId)) : null);

  const [approvedReportsForBatch, confirmedCounterfeit] =
    product && batch ? await Promise.all([repo.countApprovedReports(product.id, batch), repo.isConfirmedCounterfeit(product.id, batch)]) : [0, false];

  // NAFDAC alerts that name this pack. If the lookup fails the check goes ahead without them.
  const packNumbers = [nrn, selected?.registration.nrn];
  const packAlerts = await findAlertsForPack({ nrns: packNumbers, batch, productId: product?.id ?? null }).catch((err) => {
    console.error("[checks] alert lookup failed", err);
    return [];
  });
  const alertMatch = matchAlerts({
    numbers: packNumbers,
    batch,
    productName: null,
    notInRegister: nrn && snapshot && found.length === 0 ? [nrn] : [],
    alerts: packAlerts.filter((a) => a.source === "nafdac"),
  });
  const nafdacAlert = alertMatch.strong.length ? "batch" : alertMatch.falsifiedNumber.length ? "number" : null;
  const alertItem = nafdacAlert ? alertEvidence(nafdacAlert, (alertMatch.strong[0] ?? alertMatch.falsifiedNumber[0])!, batch) : null;

  // The alert comes first: when there is one, it is what decided the result.
  const evidence = [...(alertItem ? [alertItem] : []), ...args.photoEvidence.filter((e) => isPhotoCheck(e.check)), registration, args.barcodeItem];

  const decision: OutcomeDecision = decideOutcome({
    evidence,
    hasReference: args.hasReference,
    photoQualityOk: args.photoQualityOk,
    approvedReportsForBatch,
    // Only a verified manufacturer's confirmation for this exact batch can set this, never the AI.
    authorityConfirmedCounterfeit: confirmedCounterfeit,
    // From NAFDAC's own notice, matched by code: makes the result Suspicious, never "Confirmed counterfeit".
    nafdacAlert,
    // Without the NAFDAC number the result is Inconclusive, never Unverified.
    numberRead: !!nrn,
  });

  return { evidence, product, decision, approvedReportsForBatch, snapshot };
}

/** The NAFDAC alert as evidence: its title, date and a link to NAFDAC's notice. */
function alertEvidence(match: "batch" | "number", a: Alert, batch: string | null): EvidenceItem {
  const date = formatAlertDate(a.publishedAt);
  return {
    check: "nafdac_alert",
    result: "mismatch",
    label: match === "batch" ? "Batch named" : "Number flagged",
    detail:
      match === "batch"
        ? `NAFDAC's alert "${a.title}" (${date}) names this NAFDAC number and batch ${batch}.`
        : `NAFDAC has warned that this number is used on falsified products: "${a.title}" (${date}).`,
    source: `${alertSourceLabel(a)}${a.reference ? `, ${a.reference}` : ""}`,
    ...(a.link ? { link: { href: a.link, label: "Read NAFDAC's notice" } } : {}),
  };
}
