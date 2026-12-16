/** AgriScan rules, shared by the server and the browser. Kept free of imports. */

export const CROPS = ["Maize", "Cassava", "Tomato", "Cocoa", "Pepper", "Yam"] as const;
export type Crop = (typeof CROPS)[number];
export const isCrop = (v: unknown): v is Crop => typeof v === "string" && (CROPS as readonly string[]).includes(v);

export type Confidence = "high" | "medium" | "low";

export interface ScanResult {
  photo_usable: boolean;
  photo_problem: string | null;
  photo_tip: string | null;
  crop_matches: boolean;
  looks_healthy: boolean;
  likely: { name: string; kind: "disease" | "pest" | "nutrient" | "environmental" | "other"; confidence: Confidence; signs: string } | null;
  other_possibilities: { name: string; confidence: Confidence }[];
  actions: { title: string; detail: string }[];
}

export type ScanVerdict = "photo_problem" | "wrong_crop" | "healthy" | "likely" | "no_confident_match";

/** What the result page leads with. Code decides; a "low" confidence guess is never shown as the answer. */
export function scanVerdict(out: ScanResult): ScanVerdict {
  if (!out.photo_usable) return "photo_problem";
  if (!out.crop_matches) return "wrong_crop";
  if (out.likely && out.likely.confidence !== "low") return "likely";
  if (out.looks_healthy && !out.likely) return "healthy";
  return "no_confident_match";
}

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  high: "Fairly confident",
  medium: "Possible",
  low: "Not confident",
};
