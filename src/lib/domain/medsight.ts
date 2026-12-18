/**
 * MedSight result rules. Plain code, no model: the model only transcribes the pack, and the person
 * confirms what it read before anything here runs. Kept free of imports for `node --test`.
 */

export type ExpiryState = "not_given" | "invalid" | "expired" | "soon" | "ok";

/** Packs print a month; a medicine is usable to the end of that month. */
export function expiryState(expiry: string | null | undefined, today: Date): { state: ExpiryState; monthsLeft: number | null } {
  if (!expiry) return { state: "not_given", monthsLeft: null };
  const m = /^(\d{4})-(\d{2})$/.exec(expiry);
  if (!m) return { state: "invalid", monthsLeft: null };
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12 || year < 2000 || year > 2100) return { state: "invalid", monthsLeft: null };
  const ty = today.getUTCFullYear();
  const tm = today.getUTCMonth() + 1;
  const monthsLeft = (year - ty) * 12 + (month - tm); // 0 = expires at the end of this month
  if (monthsLeft < 0) return { state: "expired", monthsLeft };
  if (monthsLeft < 3) return { state: "soon", monthsLeft };
  return { state: "ok", monthsLeft };
}

export interface MedRegistration {
  productName: string;
  status: string | null;
}

export interface MedAlert {
  kind: string;
  batchCodes: string[];
}

export type MedOutcome =
  | "batch_alert" // a recall, falsified or counterfeit alert names this batch
  | "number_falsified" // a NAFDAC alert says this NAFDAC number itself is fake (see matchAlerts)
  | "expired"
  | "not_found"
  | "lookup_unavailable"
  | "registration_lapsed"
  | "alerts_to_read" // alerts about this medicine that don't name the batch (or no batch given)
  | "expires_soon"
  | "registered";

const SERIOUS = new Set(["recall", "falsified", "counterfeit", "substandard"]);

export function decideMedsight(input: {
  registryAvailable: boolean;
  registrations: MedRegistration[];
  expiry: ExpiryState;
  batch: string | null;
  alerts: MedAlert[];
  /** A NAFDAC alert says the number itself is fake or doesn't belong to the product. Omitted: false. */
  numberFalsified?: boolean;
}): MedOutcome {
  const batch = input.batch ? input.batch.toUpperCase().replace(/\s+/g, "") : null;
  const batchNamed = !!batch && input.alerts.some((a) => SERIOUS.has(a.kind) && a.batchCodes.includes(batch));
  if (batchNamed) return "batch_alert";
  if (input.numberFalsified) return "number_falsified";
  if (input.expiry === "expired") return "expired";
  if (!input.registryAvailable) return "lookup_unavailable";
  if (!input.registrations.length) return "not_found";
  const active = input.registrations.some((r) => !r.status || !/expired|cancel|suspend|withdrawn/i.test(r.status));
  if (!active) return "registration_lapsed";
  if (input.alerts.length) return "alerts_to_read";
  if (input.expiry === "soon") return "expires_soon";
  return "registered";
}
