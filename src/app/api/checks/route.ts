import { z } from "zod";
import { AnalysisUnavailableError, comparePhotos, loadReferenceBlocks, MODEL } from "@/lib/ai/compare";
import { getRepo, normaliseBatch } from "@/lib/data/repo";
import { decideOutcome } from "@/lib/domain/outcome";

export const maxDuration = 120;

// ~1.5 MB per photo after client-side downscaling; Vercel caps request bodies at 4.5 MB.
const MAX_B64_LENGTH = 2_000_000;

const Body = z.object({
  productId: z.string().max(100).nullable(),
  batchCode: z
    .string()
    .trim()
    .max(40)
    .regex(/^[A-Za-z0-9\-/ .]*$/, "Batch code has unexpected characters")
    .nullable()
    .optional(),
  /** Browser checks flagged at least one photo as blurry/dark and the user continued anyway. */
  clientQualityWarning: z.boolean().default(false),
  photos: z
    .array(
      z.object({
        slot: z.enum(["front", "batch_code", "seal", "barcode"]),
        mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
        data: z.string().min(100).max(MAX_B64_LENGTH).regex(/^[A-Za-z0-9+/=]+$/, "Photo must be base64"),
      }),
    )
    .min(1, "Add at least one photo")
    .max(4)
    .refine((ps) => new Set(ps.map((p) => p.slot)).size === ps.length, "One photo per slot"),
});

export type CreateCheckBody = z.input<typeof Body>;

const problem = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return problem(400, "invalid_json", "Request body must be JSON.");
  }
  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return problem(400, "invalid_input", parsed.error.issues[0]?.message ?? "Invalid input.");
  }
  const body = parsed.data;
  const repo = getRepo();

  try {
    const product = body.productId ? await repo.getProduct(body.productId) : null;
    if (body.productId && !product) return problem(404, "product_not_found", "We couldn't find that product.");

    const references = await loadReferenceBlocks(product);
    const comparison = await comparePhotos({ product, photos: body.photos, references });

    const rawBatch = body.batchCode || comparison.batchCodeRead;
    const batch = rawBatch ? normaliseBatch(rawBatch) : null;
    const registry = product?.registry ?? null;
    const authorityConfirmedCounterfeit =
      !!registry && !!batch && registry.confirmedCounterfeitBatches.map(normaliseBatch).includes(batch);
    const approvedReportsForBatch = product && batch ? await repo.countApprovedReports(product.id, batch) : 0;
    const photoQualityOk = comparison.photoQualityOk && !body.clientQualityWarning;

    const decision = decideOutcome({
      evidence: comparison.evidence,
      hasReference: references.length > 0,
      hasRegistryRecord: registry !== null,
      photoQualityOk,
      approvedReportsForBatch,
      authorityConfirmedCounterfeit,
    });

    const check = await repo.createCheck({
      productId: product?.id ?? null,
      productName: product ? `${product.brand} ${product.name}` : "Unlisted product",
      batchCode: batch,
      outcome: decision.outcome,
      reason: decision.reason,
      evidence: comparison.evidence,
      photoQualityOk,
      photoQualityNote: body.clientQualityWarning
        ? `${comparison.photoQualityNote} Your phone flagged at least one photo as blurry or dark.`.trim()
        : comparison.photoQualityNote,
      approvedReportsForBatch,
      usedSampleData: registry?.isSample ?? false,
      model: MODEL,
    });

    return Response.json({ id: check.id, outcome: check.outcome }, { status: 201 });
  } catch (err) {
    if (err instanceof AnalysisUnavailableError) return problem(503, "analysis_unavailable", err.message);
    console.error("[POST /api/checks]", err);
    return problem(500, "lookup_failed", "Something went wrong looking this product up. Your photos weren't saved.");
  }
}
