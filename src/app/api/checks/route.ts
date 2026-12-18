import { z } from "zod";
import { AnalysisUnavailableError, comparePhotos, loadReferenceBlocks, MODEL } from "@/lib/ai/compare";
import { extractNrn, productId, snapshotLabel } from "@/lib/data/greenbook";
import { getProfile, getSessionUser } from "@/lib/auth";
import { alertSourceLabel, findAlertsForPack, formatAlertDate, type Alert } from "@/lib/data/alerts";
import { getRepo, normaliseBatch } from "@/lib/data/repo";
import { matchAlerts } from "@/lib/domain/alert-match";
import { decideOutcome, type EvidenceItem } from "@/lib/domain/outcome";
import { barcodeEvidence, registrationEvidence } from "@/lib/domain/supporting";
import { adminClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { dispatchWebhooks } from "@/lib/webhooks";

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
    const selected = body.productId ? await repo.getProduct(body.productId) : null;
    if (body.productId && !selected) return problem(404, "product_not_found", "We couldn't find that product.");

    const references = await loadReferenceBlocks(selected);
    const comparison = await comparePhotos({ product: selected, photos: body.photos, references });

    // Supporting evidence, worked out by code from what was read off the pack.
    const snapshot = await repo.getSnapshot();
    const nrnRead = comparison.nafdacNumberRead ? (extractNrn(comparison.nafdacNumberRead) ?? comparison.nafdacNumberRead) : null;
    const found = nrnRead && snapshot ? await repo.findRegistrations(nrnRead) : [];
    const registration = registrationEvidence({ selected: selected?.registration ?? null, read: nrnRead, found, snapshot });
    const barcode = barcodeEvidence({
      digits: body.barcode ?? comparison.barcodeDigitsRead,
      readOnDevice: !!body.barcode,
    });

    // No product picked: name the check after the registration printed on the pack, if we found one.
    const product = selected ?? (found[0] ? await repo.getProduct(productId(found[0].greenbookId)) : null);

    const rawBatch = body.batchCode || comparison.batchCodeRead;
    const batch = rawBatch ? normaliseBatch(rawBatch) : null;

    // NAFDAC alerts that name this pack. If the lookup fails the check goes ahead without them.
    const packNumbers = [nrnRead, selected?.registration.nrn];
    const packAlerts = await findAlertsForPack({ nrns: packNumbers, batch, productId: product?.id ?? null }).catch((err) => {
      console.error("[POST /api/checks] alert lookup failed", err);
      return [];
    });
    const alertMatch = matchAlerts({
      numbers: packNumbers,
      batch,
      productName: null,
      notInRegister: nrnRead && snapshot && found.length === 0 ? [nrnRead] : [],
      alerts: packAlerts.filter((a) => a.source === "nafdac"),
    });
    const nafdacAlert = alertMatch.strong.length ? "batch" : alertMatch.falsifiedNumber.length ? "number" : null;
    const alertItem = nafdacAlert ? alertEvidence(nafdacAlert, (alertMatch.strong[0] ?? alertMatch.falsifiedNumber[0])!, batch) : null;

    // The alert comes first: when there is one, it is what decided the result.
    const evidence = [...(alertItem ? [alertItem] : []), ...comparison.evidence, registration, barcode];
    const [approvedReportsForBatch, confirmedCounterfeit] =
      product && batch
        ? await Promise.all([repo.countApprovedReports(product.id, batch), repo.isConfirmedCounterfeit(product.id, batch)])
        : [0, false];
    const photoQualityOk = comparison.photoQualityOk && !body.clientQualityWarning;

    const decision = decideOutcome({
      evidence,
      hasReference: references.length > 0,
      photoQualityOk,
      approvedReportsForBatch,
      // Only a verified manufacturer's confirmation for this exact batch can set this, never the AI.
      authorityConfirmedCounterfeit: confirmedCounterfeit,
      // From NAFDAC's own notice, matched by code: makes the result Suspicious, never "Confirmed counterfeit".
      nafdacAlert,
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

/** The NAFDAC alert as evidence: its title, date and a link to NAFDAC's notice. */
function alertEvidence(match: "batch" | "number", a: Alert, batch: string | null): EvidenceItem {
  const date = formatAlertDate(a.publishedAt);
  return {
    check: "nafdac_alert",
    result: "mismatch",
    label: match === "batch" ? "Batch named" : "Number flagged",
    detail:
      match === "batch"
        ? `NAFDAC's alert "${a.title}" (${date}) names this NAFDAC number and batch ${batch}.`
        : `NAFDAC has warned that this number is used on falsified products: "${a.title}" (${date}).`,
    source: `${alertSourceLabel(a)}${a.reference ? `, ${a.reference}` : ""}`,
    ...(a.link ? { link: { href: a.link, label: "Read NAFDAC's notice" } } : {}),
  };
}
