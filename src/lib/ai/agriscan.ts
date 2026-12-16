import "server-only";
import { z } from "zod";
import type { Crop, ScanResult } from "@/lib/domain/agriscan";
import { imageBlock, readStructured, type ImageInput } from "./structured";


const Confidence = z.enum(["high", "medium", "low"]);

const ScanOutput = z.object({
  photo_usable: z.boolean(),
  /** Why the photos can't be used, in a few words, e.g. "Leaf is too small in the photo". */
  photo_problem: z.string().nullable(),
  /** What to do differently, e.g. "Move closer so the leaf fills most of the photo". */
  photo_tip: z.string().nullable(),
  crop_matches: z.boolean(),
  looks_healthy: z.boolean(),
  likely: z
    .object({
      name: z.string(),
      kind: z.enum(["disease", "pest", "nutrient", "environmental", "other"]),
      confidence: Confidence,
      signs: z.string(),
    })
    .nullable(),
  other_possibilities: z.array(z.object({ name: z.string(), confidence: Confidence })),
  actions: z.array(z.object({ title: z.string(), detail: z.string() })),
});

const SYSTEM = `You help smallholder farmers in Nigeria understand what might be wrong with a crop, from photos of its leaves, for AgriScan, part of TrueCheck.

You give a guide, never a diagnosis. Be honest about uncertainty: a wrong confident answer can make a farmer spend money on the wrong treatment.

Rules:
- photo_usable is false if the leaf is too small, blurry, dark, or not a plant. Then give photo_problem (a few words) and photo_tip (one short sentence), and leave likely null.
- crop_matches is false if the plant clearly isn't the crop the farmer named.
- likely is the single most likely problem, or null if nothing fits well. Use "high" confidence only when the signs are clear and typical; "medium" when it's a reasonable guess; "low" when several problems fit about equally.
- If the plant looks healthy, set looks_healthy to true and likely to null.
- other_possibilities: up to 3 other problems that could look like this, each with a confidence. Empty if none.
- Use common names a farmer would know (for example "Cassava mosaic disease", "Fall armyworm", "Nitrogen deficiency").
- signs: one or two plain sentences on what you can see in the photos that points to it.
- actions: 2 to 4 practical, low-cost things to do now (remove and destroy affected leaves, crop rotation, spacing, clean tools, resistant varieties next season). Always include checking with an extension officer or agronomist before buying or spraying any chemical. Never name a brand, product, chemical or dose to buy or apply.
- Write in short, plain English. No jargon.`;

export async function scanLeaf(crop: Crop, photos: ImageInput[]): Promise<ScanResult> {
  return readStructured({
    system: SYSTEM,
    schema: ScanOutput,
    effort: "medium",
    content: [
      { type: "text", text: `The farmer says this is ${crop}. Photos (${photos.length}):` },
      ...photos.map(imageBlock),
      { type: "text", text: "Give your answer now." },
    ],
  });
}
