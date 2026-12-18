import { z } from "zod";
import { AnalysisUnavailableError, comparePhotos, loadReferenceBlocks, MODEL } from "@/lib/ai/compare";
import { decideCheck } from "@/lib/check/decide";
import { extractNrn, snapshotLabel } from "@/lib/data/greenbook";
import { getProfile, getSessionUser } from "@/lib/auth";
import { getRepo, normaliseBatch } from "@/lib/data/repo";
import { barcodeEvidence } from "@/lib/domain/supporting";
import { adminClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { dispatchWebhooks } from "@/lib/webhooks";

export const maxDuration = 120;

// Up to ~2.4 MB per photo (the front photo is sent at Claude's full reading size); Vercel caps request
// bodies at 4.5 MB, and the app keeps all photos together under that.
const MAX_B64_LENGTH = 3_200_000;

const Body = z.object({
  productId: z.string().max(100).nullable(),
  batchCode: z
    .string()
    .trim()
    .max(40)
    .regex(/^[A-Za-z0-9\-/ .]*$/, "Batch code has unexpected characters")
    .nullable()
    .optional(),
  /** Barcode digits decoded on the shopper's device from the barcode photo, if any. */
  barcode: z
    .string()
    .regex(/^\d{8,14}$/, "Barcode must be 8 to 14 digits")
    .nullable()
    .optional(),
  /** Browser checks flagged at least one photo as blurry/dark and the user continued anyway. */
  clientQualityWarning: z.boolean().default(false),
  photos: z
    .array(
      z.object({
        slot: z.enum(["front", "batch_code", "seal", "barcode", "label_closeup"]),
        mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
        data: z.string().min(100).max(MAX_B64_LENGTH).regex(/^[A-Za-z0-9+/=]+$/, "Photo must be base64"),
      }),
    )
    .min(1, "Add at least one photo")
    .max(5)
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
    const selected = body.productId ? await repo.getProduct(body.productId) : null;
    if (body.productId && !selected) return problem(404, "product_not_found", "We couldn't find that product.");

    const references = await loadReferenceBlocks(selected);
    const comparison = await comparePhotos({ product: selected, photos: body.photos, references });

    // Supporting evidence, worked out by code from what was read off the pack.
    const nrnRead = comparison.nafdacNumberRead ? (extractNrn(comparison.nafdacNumberRead) ?? comparison.nafdacNumberRead) : null;
    const barcode = barcodeEvidence({
      digits: body.barcode ?? comparison.barcodeDigitsRead,
      readOnDevice: !!body.barcode,
    });
    const rawBatch = body.batchCode || comparison.batchCodeRead;
    const batch = rawBatch ? normaliseBatch(rawBatch) : null;
    const photoQualityOk = comparison.photoQualityOk && !body.clientQualityWarning;

    const { evidence, product, decision, approvedReportsForBatch, snapshot } = await decideCheck({
      repo,
      selected,
      photoEvidence: comparison.evidence,
      barcodeItem: barcode,
      nrn: nrnRead,
      nrnTyped: false,
      batch,
      hasReference: references.length > 0,
      photoQualityOk,
    });

    // Signed-in people who keep a history get the check in History; everyone else stays anonymous.
    const user = await getSessionUser();
    const keepHistory = user ? ((await getProfile())?.saveHistory ?? true) : false;

    const check = await repo.createCheck({
      productId: product?.id ?? null,
      productName: product ? product.name : "Unlisted product",
      batchCode: batch,
      outcome: decision.outcome,
      reason: decision.reason,
      evidence,
      photoQualityOk,
      photoQualityNote: body.clientQualityWarning
        ? `${comparison.photoQualityNote} Your phone flagged at least one photo as blurry or dark.`.trim()
        : comparison.photoQualityNote,
      approvedReportsForBatch,
      registrySource: snapshot ? snapshotLabel(snapshot) : null,
      model: MODEL,
      userId: keepHistory && user ? user.id : null,
    });

    // Tell the product's (verified) company about suspicious results, after the response is sent.
    if (check.outcome === "suspicious" && check.productId && isSupabaseConfigured()) {
      const { data: owner } = await adminClient().from("products").select("company_id, companies(status)").eq("id", check.productId).maybeSingle();
      const verified = (owner?.companies as unknown as { status: string } | null)?.status === "verified";
      if (verified) dispatchWebhooks(owner?.company_id, "check.suspicious", { check_id: check.id, product_id: check.productId, batch: check.batchCode, outcome: check.outcome, reason: check.reason, created: check.createdAt });
    }

    return Response.json({ id: check.id, outcome: check.outcome }, { status: 201 });
  } catch (err) {
    if (err instanceof AnalysisUnavailableError) return problem(503, "analysis_unavailable", err.message);
    console.error("[POST /api/checks]", err);
    return problem(500, "lookup_failed", "Something went wrong looking this product up. Your photos weren't saved.");
  }
}

