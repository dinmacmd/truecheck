import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import {
  EVIDENCE_CHECKS,
  EVIDENCE_RESULTS,
  type EvidenceCheck,
  type EvidenceItem,
} from "@/lib/domain/outcome";
import type { CaptureSlotId, Product } from "@/lib/data/types";

export const MODEL = "claude-opus-5-5";

export interface UserPhoto {
  slot: CaptureSlotId;
  mediaType: "image/jpeg" | "image/png" | "image/webp";
  /** base64, no data: prefix */
  data: string;
}

const ModelOutput = z.object({
  photo_quality: z.enum(["ok", "poor"]),
  photo_quality_note: z.string(),
  batch_code_read: z.string().nullable(),
  evidence: z.array(
    z.object({
      check: z.enum(EVIDENCE_CHECKS),
      result: z.enum(EVIDENCE_RESULTS),
      detail: z.string(),
    }),
  ),
});
export type ModelOutput = z.infer<typeof ModelOutput>;

export interface ComparisonResult {
  photoQualityOk: boolean;
  photoQualityNote: string;
  batchCodeRead: string | null;
  evidence: EvidenceItem[];
}

export class AnalysisUnavailableError extends Error {}

const SYSTEM_PROMPT = `You are the evidence reader for TrueCheck, a product-safety app used by shoppers in Nigerian markets.

You compare a shopper's photos of a product with the manufacturer's reference packaging photos and report what you can actually see. You never decide whether a product is genuine or fake. Code outside you makes that call from your evidence, so be precise and conservative.

Report exactly one evidence item for each of these four checks:
- logo_print: logo, wordmark, fonts, colours, print sharpness and alignment on the front of the pack.
- batch_code: whether a batch/lot code is present and printed in the same format, position and method as the reference, and whether it is one of the known batches when a list is given.
- seal: tamper seal, shrink-wrap, sticker or blister foil, compared with the reference.
- barcode: whether a barcode is visible and its digits match the expected barcode.

For each check pick one result:
- match: clearly visible in the shopper's photo and consistent with the reference.
- mismatch: clearly visible and clearly different from the reference (for example misspelt brand name, wrong font, different colour, a batch code in a different format, wrong barcode digits).
- conflict: the photos disagree with each other, or some signs match and others don't, so a reasonable person could not tell.
- unavailable: not visible, not photographed, too blurry, or there is no reference to compare with.

Rules:
- If there are no reference photos for a check, use "unavailable" for it, unless a known batch list or expected barcode lets you compare that check.
- Small differences from lighting, angle or camera are not mismatches.
- Do not call something a mismatch unless you could point to the difference.
- photo_quality is "poor" only if the shopper's photos are too blurry, dark or cropped to compare at all.
- batch_code_read is the batch/lot code exactly as printed on the shopper's pack, or null if you can't read it.
- Write each detail in one or two short, plain sentences a shopper can understand. Say what you saw, not a verdict. No jargon.`;

async function loadReference(src: string, mediaType: UserPhoto["mediaType"]): Promise<Anthropic.Beta.BetaImageBlockParam | null> {
  if (/^https:\/\//.test(src)) {
    return { type: "image", source: { type: "url", url: src } };
  }
  try {
    const file = path.join(process.cwd(), "public", path.normalize(src).replace(/^([/\\])+/, ""));
    const data = await readFile(file);
    return { type: "image", source: { type: "base64", media_type: mediaType, data: data.toString("base64") } };
  } catch {
    return null; // reference photo missing on disk: treated as no reference for that slot
  }
}

const SLOT_LABEL: Record<CaptureSlotId, string> = {
  front: "front of pack",
  batch_code: "batch code / expiry panel",
  seal: "seal / tamper strip",
  barcode: "barcode",
};

export async function loadReferenceBlocks(product: Product | null) {
  if (!product) return [];
  const loaded = await Promise.all(
    product.referenceImages.map(async (r) => ({ slot: r.slot, block: await loadReference(r.src, r.mediaType) })),
  );
  return loaded.filter((l): l is { slot: CaptureSlotId; block: Anthropic.Beta.BetaImageBlockParam } => l.block !== null);
}

export async function comparePhotos(args: {
  product: Product | null;
  photos: UserPhoto[];
  references: Awaited<ReturnType<typeof loadReferenceBlocks>>;
}): Promise<ComparisonResult> {
  const { product, photos, references } = args;
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new AnalysisUnavailableError("ANTHROPIC_API_KEY is not set on the server.");
  }
  const client = new Anthropic();

  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  content.push({
    type: "text",
    text: product
      ? `Product the shopper selected: ${product.brand}, ${product.name}.\nPackaging notes from the manufacturer: ${product.packagingNotes}\nExpected barcode: ${product.barcode ?? "unknown"}\nKnown batches (sample registry data): ${product.registry?.knownBatches.join(", ") || "none on file"}`
      : "The shopper did not pick a product from our catalogue. There is no reference packaging.",
  });

  if (references.length > 0) {
    content.push({ type: "text", text: "REFERENCE PHOTOS (genuine packaging, from the manufacturer):" });
    for (const r of references) {
      content.push({ type: "text", text: `Reference: ${SLOT_LABEL[r.slot]}` });
      content.push(r.block);
    }
  } else {
    content.push({ type: "text", text: "REFERENCE PHOTOS: none available." });
  }

  content.push({ type: "text", text: "SHOPPER'S PHOTOS:" });
  for (const p of photos) {
    content.push({ type: "text", text: `Shopper: ${SLOT_LABEL[p.slot]}` });
    content.push({ type: "image", source: { type: "base64", media_type: p.mediaType, data: p.data } });
  }
  content.push({ type: "text", text: "Report the four evidence items now." });

  let response;
  try {
    response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thinking: { type: "adaptive" },
      output_config: { effort: "medium", format: betaZodOutputFormat(ModelOutput) },
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content }],
    });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) throw new AnalysisUnavailableError("The analysis service is busy. Try again in a minute.");
    if (err instanceof Anthropic.APIConnectionError) throw new AnalysisUnavailableError("Couldn't reach the analysis service.");
    if (err instanceof Anthropic.APIError) throw new AnalysisUnavailableError(`Analysis service error (${err.status ?? "unknown"}).`);
    throw err;
  }

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new AnalysisUnavailableError("The analysis didn't return usable evidence.");
  }
  return normaliseOutput(response.parsed_output);
}

/** Exactly one item per check, in a fixed order; missing checks become "unavailable". */
export function normaliseOutput(out: ModelOutput): ComparisonResult {
  const byCheck = new Map<EvidenceCheck, EvidenceItem>();
  for (const item of out.evidence) if (!byCheck.has(item.check)) byCheck.set(item.check, item);
  const evidence = EVIDENCE_CHECKS.map(
    (check) => byCheck.get(check) ?? { check, result: "unavailable" as const, detail: "This wasn't checked." },
  );
  return {
    photoQualityOk: out.photo_quality === "ok",
    photoQualityNote: out.photo_quality_note,
    batchCodeRead: out.batch_code_read?.trim() || null,
    evidence,
  };
}
