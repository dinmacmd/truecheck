import type { EvidenceItem, Outcome, OutcomeReason } from "@/lib/domain/outcome";

export type CaptureSlotId = "front" | "batch_code" | "seal" | "barcode";

export interface ReferenceImage {
  slot: CaptureSlotId;
  /** Absolute https URL (Supabase Storage) or a path under /public (local demo). */
  src: string;
  mediaType: "image/jpeg" | "image/png" | "image/webp";
}

/** Sample registry entry, standing in for a NAFDAC lookup. Always labelled as sample data. */
export interface RegistryRecord {
  registrationNumber: string;
  holder: string;
  status: "registered" | "expired" | "suspended";
  /** Batches known to the manufacturer / registry. */
  knownBatches: string[];
  /** Batches an authority (manufacturer or NAFDAC) has confirmed as counterfeit. */
  confirmedCounterfeitBatches: string[];
  isSample: true;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: "skincare" | "medicine" | "food" | "agro";
  barcode: string | null;
  packagingNotes: string;
  referenceImages: ReferenceImage[];
  registry: RegistryRecord | null;
  /** Seeded demo product, shown with a "Demo data" label. */
  isDemo: boolean;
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
  /** Registry/authority data used was seeded sample data. */
  usedSampleData: boolean;
  model: string;
}

export type NewCheckRecord = Omit<CheckRecord, "id" | "createdAt">;
