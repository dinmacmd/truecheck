import type { EvidenceItem, Outcome, OutcomeReason } from "@/lib/domain/outcome";

export type CaptureSlotId = "front" | "batch_code" | "seal" | "barcode";

export interface ReferenceImage {
  slot: CaptureSlotId;
  /** Absolute https URL (Supabase Storage) or a path under /public (local demo). */
  src: string;
  mediaType: "image/jpeg" | "image/png" | "image/webp";
}

/** Which registry snapshot a record came from. Shown next to the data as "Source: … snapshot <date>". */
export interface RegistrySnapshot {
  source: "NAFDAC Greenbook";
  /** ISO date the snapshot was taken, e.g. "2026-12-14". */
  takenOn: string;
  /** Number of registrations in the snapshot. */
  recordCount?: number;
}

/** A product registration from the NAFDAC Greenbook snapshot. Factual fields only. */
export interface Registration {
  /** NAFDAC registration number as listed, e.g. "A4-100160". */
  nrn: string;
  greenbookId: number;
  productName: string;
  activeIngredient: string | null;
  /** Greenbook product class, e.g. "Drugs", "Herbals and Nutraceuticals". */
  category: string | null;
  form: string | null;
  route: string | null;
  strength: string | null;
  description: string | null;
  packSize: string | null;
  /** Registration holder (the Greenbook "applicant"). */
  holder: string | null;
  approvalDate: string | null;
  expiryDate: string | null;
  /** e.g. "Active", "Ongoing Renewal", "Expired". */
  status: string | null;
  snapshot: RegistrySnapshot;
}

/** A real registered product. Reference packaging photos are added by the team, product by product. */
export interface Product {
  /** "gb-<Greenbook product id>". */
  id: string;
  name: string;
  /** Registration holder, shown as the brand owner. */
  brand: string;
  category: string;
  /** GS1 barcode, if the team has recorded it. The Greenbook does not list barcodes. */
  barcode: string | null;
  packagingNotes: string;
  referenceImages: ReferenceImage[];
  /** Who supplied the reference photos: a verified company ("brand") or the TrueCheck team ("truecheck"). */
  referenceSource?: "brand" | "truecheck";
  registration: Registration;
}

export interface CheckRecord {
  id: string;
  createdAt: string;
  productId: string | null;
  productName: string;
  batchCode: string | null;
  outcome: Outcome;
  reason: OutcomeReason;
  evidence: EvidenceItem[];
  photoQualityOk: boolean;
  photoQualityNote: string;
  approvedReportsForBatch: number;
  /** Registry data used, e.g. "NAFDAC Greenbook, snapshot 2026-12-14", or null. */
  registrySource: string | null;
  model: string;
  /** The signed-in person who ran the check, when they keep a history. */
  userId: string | null;
}

export type NewCheckRecord = Omit<CheckRecord, "id" | "createdAt">;
export type CheckUpdate = Pick<CheckRecord, "productId" | "productName" | "outcome" | "reason" | "evidence" | "approvedReportsForBatch">;
