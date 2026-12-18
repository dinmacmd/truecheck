/**
 * NAFDAC Greenbook snapshot helpers, shared by the app and scripts/import-greenbook.ts.
 * No imports except types, so the scripts can load this file directly with Node.
 */
import type { Product, ReferenceImage, Registration, RegistrySnapshot } from "./types";

/** One row of data/greenbook/snapshot-<date>.json, written by scripts/fetch-greenbook.ts. */
export interface GreenbookRecord {
  greenbookId: number;
  nrn: string;
  productName: string;
  activeIngredient: string | null;
  category: string | null;
  form: string | null;
  route: string | null;
  strength: string | null;
  description: string | null;
  packSize: string | null;
  applicant: string | null;
  approvalDate: string | null;
  expiryDate: string | null;
  status: string | null;
}

export interface GreenbookSnapshotFile {
  source: "NAFDAC Greenbook";
  url: string;
  takenOn: string;
  count: number;
  records: GreenbookRecord[];
}

/** Lookup key for a NAFDAC number: letters and digits only, upper case ("a4-100160" → "A4100160"). */
export function nrnKey(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Pulls the registration number out of text such as "NAFDAC Reg. No.: A4-1234". */
export function extractNrn(raw: string): string | null {
  const cleaned = raw.toUpperCase().replace(/NAFDAC|REG(ISTRATION)?\.?|N[O0]\.?|NUMBER|[:#]/g, " ").trim();
  const m = cleaned.match(/\b([A-Z0-9]{1,3})\s*[-–—/ ]\s*(\d{2,7}[A-Z]?)\b/) ?? cleaned.match(/\b([A-Z]\d)(\d{3,7})\b/);
  return m ? `${m[1]}-${m[2]}` : null;
}

/* Typed or pasted numbers (search, suggestions, MedSight). Verify's photo reading keeps extractNrn above. */

/** Label words people paste with a number: "NAFDAC Reg. No:", "Registration Number #". */
const stripNrnLabels = (raw: string) =>
  raw
    .toUpperCase()
    .replace(/\bNAFDAC\b|\bREG(ISTRATION)?\b\.?|\bN[O0]\b\.?|\bNUMBER\b|[:#]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** The old format NAFDAC still lists for a few products: "4/1/9086". */
const OLD_NRN = /^(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{3,6})$/;

/**
 * Reads the letter O as zero, but only inside something shaped like a NAFDAC number ("O2-1234",
 * "A4-1O23", "4/1/9O86"). Words such as "Ovaltine" are left alone.
 */
function zeroForO(text: string): string {
  const zero = (s: string) => s.replace(/O/g, "0");
  if (OLD_NRN.test(zero(text)) && /\d/.test(text)) return zero(text);
  return text
    .replace(/\b([A-Z0-9]{1,3})(\s*[-–—/ ]\s*)([0-9O]{2,7})([A-Z]?)\b/g, (m, a: string, sep: string, b: string, tail: string) => {
      const prefix = zero(a);
      // The prefix must look like a real one (A4, B4, A11, 04, 03…) once O is read as zero.
      return /\d/.test(m) && /^[A-Z]{0,2}\d{1,2}$/.test(prefix) ? `${prefix}${sep}${zero(b)}${tail}` : m;
    })
    .replace(/\b([A-Z][0-9O])([0-9O]{3,7})\b/g, (m, a: string, b: string) => (/\d/.test(m) ? zero(a) + zero(b) : m));
}

/**
 * A NAFDAC number from text a person typed or pasted: label words are ignored, spaces, dashes and case
 * don't matter, the letter O counts as zero inside a number, and the old "4/1/9086" format is kept whole.
 * Leading zeros are never dropped ("02-1234" stays "02-1234").
 */
export function parseNrnInput(raw: string): string | null {
  const text = zeroForO(stripNrnLabels(raw));
  const old = OLD_NRN.exec(text);
  if (old) return `${old[1]}/${old[2]}/${old[3]}`;
  // Started in the old "4/1/…" shape but incomplete: don't misread it as a modern number ("1-90").
  if (/^\d{1,2}\s*\/\s*\d{1,2}\s*\//.test(text)) return null;
  return extractNrn(text);
}

/** True when the input is nothing but a NAFDAC number, labels aside ("NAFDAC Reg. No: 02-1234", "O2-1234"). */
export function isOnlyNrn(raw: string): boolean {
  const nrn = parseNrnInput(raw);
  return !!nrn && nrnKey(nrn) === nrnKey(zeroForO(stripNrnLabels(raw)));
}

/** For search-as-you-type: the NAFDAC number typed so far, as a lookup key ("a4 12" → "A412", "O2" → "02"), or null. */
export function nrnInputPrefix(raw: string): string | null {
  const full = parseNrnInput(raw);
  if (full) return nrnKey(full);
  const text = stripNrnLabels(raw);
  // Part of the old format: "4/1", "4/1/90".
  const old = /^([0-9O]{1,2})\s*\/\s*([0-9O]{0,2})\s*\/?\s*([0-9O]*)$/.exec(text);
  if (old && /\d/.test(text)) return nrnKey(old[0].replace(/O/g, "0"));
  // A prefix, maybe with the start of the number: "A4", "O2", "A4-1", "a4 12".
  const m = /^([A-Z0-9]{1,3})(?:\s*[-–—/ .]\s*([0-9O]*))?$/.exec(text);
  if (!m) return null;
  const prefix = m[1].replace(/O/g, "0");
  if (!/^[A-Z]{0,2}\d{1,2}$/.test(prefix)) return null;
  const key = nrnKey(prefix + (m[2] ?? "").replace(/O/g, "0"));
  return key.length >= 2 ? key : null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-14" → "14 Dec 2026" (no time zone maths, so it reads the same everywhere). */
export function formatIsoDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : iso;
}

/** "NAFDAC Greenbook, snapshot 14 Dec 2026". */
export function snapshotLabel(s: RegistrySnapshot): string {
  return `${s.source}, snapshot ${formatIsoDate(s.takenOn)}`;
}

export const productId = (greenbookId: number) => `gb-${greenbookId}`;

/** The Greenbook marks some records "(duplicate)" of another record with the same number. */
export const isDuplicateRecord = (productName: string) => /\(duplicate\)/i.test(productName);

/** Removes data-entry markers the Greenbook leaves on names, e.g. a trailing "_" or "$2". */
export function cleanProductName(name: string): string {
  return name.replace(/(\s*[_$]\d*)+$/, "").replace(/\s{2,}/g, " ").trim();
}

export function registrationFromRecord(r: GreenbookRecord, snapshot: RegistrySnapshot): Registration {
  return {
    nrn: r.nrn,
    greenbookId: r.greenbookId,
    productName: cleanProductName(r.productName),
    activeIngredient: r.activeIngredient,
    category: r.category,
    form: r.form,
    route: r.route,
    strength: r.strength,
    description: r.description,
    packSize: r.packSize,
    holder: r.applicant,
    approvalDate: r.approvalDate,
    expiryDate: r.expiryDate,
    status: r.status,
    snapshot,
  };
}

/** What the registry says the product is, in a sentence the evidence reader can use. */
export function packagingNotes(r: Registration): string {
  const parts = [
    r.description,
    [r.form, r.strength].filter(Boolean).join(", "),
    r.packSize && `Pack size: ${r.packSize}`,
    r.activeIngredient && `Active ingredient: ${r.activeIngredient}`,
    r.holder && `Registration holder: ${r.holder}`,
  ].filter(Boolean);
  return parts.length ? `${parts.join(". ")}.` : "";
}

export function productFromRegistration(
  registration: Registration,
  extras: { referenceImages?: ReferenceImage[]; barcode?: string | null; referenceSource?: Product["referenceSource"] } = {},
): Product {
  return {
    ...(extras.referenceImages?.length && extras.referenceSource ? { referenceSource: extras.referenceSource } : {}),
    id: productId(registration.greenbookId),
    name: registration.productName,
    brand: registration.holder ?? "Unknown holder",
    category: registration.category ?? "Other",
    barcode: extras.barcode ?? null,
    packagingNotes: packagingNotes(registration),
    referenceImages: extras.referenceImages ?? [],
    registration,
  };
}
