/**
 * Supporting evidence: the NAFDAC registration lookup and the GS1 barcode checks.
 * Worked out by plain code from what was read off the pack. The model never decides these.
 * Neither can make a product "Verified" (see PHOTO_CHECKS in outcome.ts).
 */
import { nrnKey, snapshotLabel } from "../data/greenbook.ts";
import type { Registration, RegistrySnapshot } from "../data/types";
import { analyseBarcode, VERIFIED_BY_GS1_URL } from "./gs1.ts";
import type { EvidenceItem } from "./outcome.ts";

const GREENBOOK_PRODUCT_URL = "https://greenbook.nafdac.gov.ng/products/details/";

const describe = (r: Registration) => [r.productName, r.strength].filter(Boolean).join(" ");

/** Statuses that mean the registration is in force. */
const IN_FORCE = new Set(["active", "ongoing renewal"]);

export function registrationEvidence(args: {
  /** Registration of the product the shopper picked, if any. */
  selected: Registration | null;
  /** NAFDAC number as read from the pack, if any. */
  read: string | null;
  /** Snapshot records listed under the number read (usually one, empty if not in the snapshot). */
  found: Registration[];
  /** The snapshot in use, or null when the register couldn't be reached. */
  snapshot: RegistrySnapshot | null;
}): EvidenceItem {
  const { selected, read, snapshot } = args;
  const base = { check: "registration" as const, ...(snapshot && { source: snapshotLabel(snapshot) }) };

  if (!snapshot) {
    return { ...base, result: "unavailable", label: "Not checked", detail: "We couldn't reach our copy of the NAFDAC register for this check." };
  }
  if (!read) {
    return {
      ...base,
      result: "unavailable",
      label: "Not read",
      detail: selected
        ? `We couldn't read a NAFDAC number in your photos. The registered number for this product is ${selected.nrn}. Check it's printed on the pack.`
        : "We couldn't read a NAFDAC registration number in your photos.",
    };
  }
  if (!args.found.length) {
    return {
      ...base,
      result: "unavailable",
      label: "Not in snapshot",
      detail:
        `We couldn't find ${read} in our snapshot of the NAFDAC Greenbook. It may be newer than the snapshot or misread from the photo, so that alone doesn't mean it's fake.` +
        (selected ? ` The registered number for this product is ${selected.nrn}.` : ""),
    };
  }

  // If the number is the selected product's own, judge that record; otherwise the newest record listed.
  const own = selected && args.found.find((r) => nrnKey(r.nrn) === nrnKey(selected.nrn));
  const found = own ? selected : args.found[0];
  const others = new Set(args.found.map((r) => r.holder)).size > 1;
  const link = { href: `${GREENBOOK_PRODUCT_URL}${found.greenbookId}`, label: "View on NAFDAC Greenbook" };
  const status = found.status ?? "Unknown";

  if (selected && !own) {
    const sameHolder = !!selected.holder && args.found.some((r) => r.holder === selected.holder);
    return sameHolder
      ? {
          ...base,
          link,
          result: "conflict",
          label: "Different version",
          detail: `${found.nrn} is registered to ${describe(found)}, another product from ${found.holder}. Check you picked the right product and strength.`,
        }
      : {
          ...base,
          link,
          result: "mismatch",
          label: "Registered to another product",
          detail: `${found.nrn} belongs to ${describe(found)} from ${found.holder ?? "another holder"}, not to ${selected.productName}. Fakes sometimes copy a real number from another product.`,
        };
  }

  if (!IN_FORCE.has(status.toLowerCase())) {
    return {
      ...base,
      link,
      result: "conflict",
      label: status,
      detail: `${found.nrn} is registered to ${describe(found)}${found.holder ? ` (${found.holder})` : ""}, but its status in the snapshot is "${status}".`,
    };
  }
  return {
    ...base,
    link,
    result: "match",
    label: status === "Active" ? "Registered" : status,
    detail:
      `${found.nrn} is registered to ${describe(found)}${found.holder ? ` (${found.holder})` : ""}.` +
      (others && !own ? " The Greenbook lists this number for more than one company, so check the name on your pack." : "") +
      " A real number can still be copied onto a fake pack.",
  };
}

export function barcodeEvidence(args: { digits: string | null; readOnDevice: boolean }): EvidenceItem {
  const base = { check: "barcode" as const };
  if (!args.digits) {
    return { ...base, result: "unavailable", label: "Not read", detail: "We couldn't read a barcode in your photos." };
  }
  const a = analyseBarcode(args.digits);
  if (!a.format) {
    return { ...base, result: "unavailable", label: "Not a product barcode", detail: `The code we read (${a.digits || args.digits}) isn't a standard product barcode.` };
  }
  if (!a.checkDigitOk) {
    return {
      ...base,
      result: "conflict",
      label: "Digits don't add up",
      detail: `The last digit of ${a.digits} doesn't fit the others. ${args.readOnDevice ? "Check the printed digits" : "It may have been misread from the photo"}: retake the barcode photo. Every genuine barcode passes this check.`,
    };
  }
  const kind = a.prefix?.kind;
  if (kind === "restricted") {
    return {
      ...base,
      result: "conflict",
      label: "In-store code",
      detail: `${a.digits} is an in-store code, not a manufacturer's barcode. Branded products normally carry a GS1 barcode.`,
    };
  }
  if (kind === "book" || kind === "serial" || kind === "coupon") {
    return { ...base, result: "conflict", label: "Not a product barcode", detail: `${a.digits} is a ${a.prefix?.issuer} number, not a product barcode.` };
  }
  return {
    ...base,
    result: "match",
    label: "Valid number",
    detail:
      `${a.digits} is a well-formed ${a.format} barcode${a.prefix ? ` issued through ${a.prefix.issuer}` : ""}. ` +
      "The prefix shows who issued the number, not where the product was made, and a valid number can be copied.",
    link: { href: VERIFIED_BY_GS1_URL, label: "Look up the owner on Verified by GS1" },
  };
}
