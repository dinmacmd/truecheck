import type { Product } from "./types";

/**
 * Demo products. Everything here is DEMO / SAMPLE DATA:
 * - "Lumière Skin Labs" is a fictional brand.
 * - "Kemfort" is a fictional medicine brand.
 * - Registration numbers are fake and prefixed SAMPLE-. They are not real NAFDAC numbers.
 *
 * Reference photos live in /public/seed/<product-id>/ (taken by the team) and are
 * mirrored to Supabase Storage by `npm run seed`.
 */
export const SEED_PRODUCTS: Product[] = [
  {
    id: "lumiere-vitc-serum-30ml",
    name: "Radiance Vitamin C Serum 30ml",
    brand: "Lumière Skin Labs",
    category: "skincare",
    barcode: "6150000100017",
    packagingNotes:
      "White carton, gold foil wordmark 'LUMIÈRE' with grave accent on the E. Batch code is laser-printed on the base flap as LSL-YYMM-X. Clear shrink-wrap with a gold tamper sticker across the cap.",
    referenceImages: [
      { slot: "front", src: "/seed/lumiere-vitc-serum-30ml/front.jpg", mediaType: "image/jpeg" },
      { slot: "batch_code", src: "/seed/lumiere-vitc-serum-30ml/batch_code.jpg", mediaType: "image/jpeg" },
      { slot: "seal", src: "/seed/lumiere-vitc-serum-30ml/seal.jpg", mediaType: "image/jpeg" },
      { slot: "barcode", src: "/seed/lumiere-vitc-serum-30ml/barcode.jpg", mediaType: "image/jpeg" },
    ],
    registry: {
      registrationNumber: "SAMPLE-02-4471",
      holder: "Lumière Skin Labs Ltd (fictional)",
      status: "registered",
      knownBatches: ["LSL-2610-A", "LSL-2611-A", "LSL-2611-B"],
      confirmedCounterfeitBatches: [],
      isSample: true,
    },
    isDemo: true,
  },
  {
    id: "kemfort-paracetamol-500",
    name: "Kemfort Paracetamol 500mg, 2×10 tablets",
    brand: "Kemfort Pharma (fictional)",
    category: "medicine",
    barcode: "6150000200014",
    packagingNotes:
      "Blue and white carton, red cross logo left of the name. Batch number and expiry printed on the side panel as 'BN: KP24-XXXX'. Blister strips are silver foil with the batch repeated on every strip.",
    referenceImages: [
      { slot: "front", src: "/seed/kemfort-paracetamol-500/front.jpg", mediaType: "image/jpeg" },
      { slot: "batch_code", src: "/seed/kemfort-paracetamol-500/batch_code.jpg", mediaType: "image/jpeg" },
      { slot: "seal", src: "/seed/kemfort-paracetamol-500/seal.jpg", mediaType: "image/jpeg" },
      { slot: "barcode", src: "/seed/kemfort-paracetamol-500/barcode.jpg", mediaType: "image/jpeg" },
    ],
    registry: {
      registrationNumber: "SAMPLE-A4-9012",
      holder: "Kemfort Pharma Ltd (fictional)",
      status: "registered",
      knownBatches: ["KP24-0912", "KP24-1003", "KP24-0777"],
      // Simulated authority alert, used to demo "Confirmed counterfeit".
      confirmedCounterfeitBatches: ["KP24-0666"],
      isSample: true,
    },
    isDemo: true,
  },
  {
    id: "golden-palm-oil-1l",
    name: "Golden Palm Oil 1L",
    brand: "Unknown seller",
    category: "food",
    barcode: null,
    packagingNotes: "No reference packaging on file.",
    referenceImages: [],
    registry: null,
    isDemo: true,
  },
];

/** Seeded approved community reports per batch (demo data). KP24-0777 crosses the threshold. */
export const SEED_APPROVED_REPORTS: Record<string, number> = {
  "KP24-0777": 3,
  "LSL-2611-B": 1,
};
