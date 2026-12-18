/**
 * How NAFDAC alerts bear on a pack. Plain code, no model. Kept free of imports for `node --test`.
 *
 *   strong           a serious alert names both the pack's NAFDAC number and its batch
 *   falsifiedNumber  an alert says the NAFDAC number itself is fake (or doesn't belong to the product),
 *                    so any pack carrying it is a warning sign, whatever the batch
 *   toCompare        alerts about this product (by number or name) that don't name the batch:
 *                    the shopper compares the batch with the alert; nothing else changes
 */

export interface AlertForMatch {
  kind: string;
  title: string;
  body: string;
  batchCodes: string[];
  nrnKeys: string[];
  productNames: string[];
}

export interface AlertMatches<A extends AlertForMatch> {
  strong: A[];
  falsifiedNumber: A[];
  toCompare: A[];
}

/** Alerts strong enough to change a Verify outcome when they name the number and the batch. */
export const SERIOUS_ALERT_KINDS = new Set(["falsified", "counterfeit", "substandard", "unregistered", "recall"]);

/** Kinds that, about a number missing from NAFDAC's register, mean the number on the pack is fake. */
const FAKE_PRODUCT_KINDS = new Set(["falsified", "counterfeit", "unregistered"]);

/** Same key as the register's nrn_key: letters and digits only, upper case. */
export const nrnMatchKey = (nrn: string) => nrn.toUpperCase().replace(/[^A-Z0-9]/g, "");
export const batchMatchKey = (batch: string) => batch.toUpperCase().replace(/\s+/g, "").replace(/[–—]/g, "-");

/**
 * The alert text says the registration number itself is fake: "NAFDAC Registration Number 02-3457
 * displayed on the product is fake", "Registration Number 02-3457 (Fake)", "… does not exist",
 * "… is falsified", "… does not belong to …". The words must follow "registration number" in the same
 * sentence, so "Registration Number on the falsified product" doesn't count.
 */
const NUMBER_IS_FAKE =
  /registration\s+(?:number|no\.?)[^.]{0,80}?(?:\(\s*fake\s*\)|\b(?:is|are|was)\s+(?:fake|falsified|forged|false)\b|\bdoes\s+not\s+(?:exist|belong)\b|\bbelongs?\s+to\s+(?:another|a\s+different)\b)/i;

export const saysNumberIsFake = (a: Pick<AlertForMatch, "title" | "body">) => NUMBER_IS_FAKE.test(`${a.title}. ${a.body}`);

const FORM_WORDS =
  /\b(?:tablets?|caplets?|capsules?|caps|syrup|suspension|injection|injectable|infusion|cream|ointment|gel|drops?|solution|powder|sachets?|lotion|spray|inhaler|vials?|ampoules?|film[- ]coated|oral|for|and)\b/g;

/**
 * The part of a product name worth looking for in alert titles: "Artemetrin DS Tablet 80/480mg" →
 * "artemetrin ds". Null when what's left is too short to be a name.
 */
export function alertNameNeedle(productName: string): string | null {
  const name = productName
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\d[\d.,/]*\s*(?:mg|mcg|µg|g|ml|iu|%|units?)?\b/g, " ")
    .replace(FORM_WORDS, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return name.length >= 4 ? name : null;
}

const words = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;

/** The alert's title or product names contain the needle as whole words. */
export const alertNamesProduct = (a: Pick<AlertForMatch, "title" | "productNames">, needle: string) =>
  [a.title, ...a.productNames].some((t) => words(t).includes(` ${needle} `));

export function matchAlerts<A extends AlertForMatch>(input: {
  /** The pack's NAFDAC number(s): what was read off the pack, and the picked product's number. */
  numbers: (string | null | undefined)[];
  batch: string | null | undefined;
  productName: string | null | undefined;
  /** Numbers that were looked up in NAFDAC's register and aren't there. Leave out any lookup that failed. */
  notInRegister: (string | null | undefined)[];
  alerts: A[];
}): AlertMatches<A> {
  const keys = new Set(input.numbers.filter((n): n is string => !!n).map(nrnMatchKey).filter((k) => k.length >= 5));
  const missing = new Set(input.notInRegister.filter((n): n is string => !!n).map(nrnMatchKey));
  const batch = input.batch ? batchMatchKey(input.batch) : null;
  const needle = input.productName ? alertNameNeedle(input.productName) : null;
  const out: AlertMatches<A> = { strong: [], falsifiedNumber: [], toCompare: [] };

  for (const a of input.alerts) {
    const named = a.nrnKeys.map(nrnMatchKey).filter((k) => keys.has(k));
    if (named.length) {
      const fakeNumber =
        (FAKE_PRODUCT_KINDS.has(a.kind) && named.some((k) => missing.has(k))) ||
        // The text alone is only trusted when the alert is about one number.
        (a.nrnKeys.length === 1 && saysNumberIsFake(a));
      if (SERIOUS_ALERT_KINDS.has(a.kind) && batch && a.batchCodes.map(batchMatchKey).includes(batch)) out.strong.push(a);
      else if (fakeNumber) out.falsifiedNumber.push(a);
      else out.toCompare.push(a);
    } else if (needle && alertNamesProduct(a, needle)) {
      out.toCompare.push(a);
    }
  }
  return out;
}
