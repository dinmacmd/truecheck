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
