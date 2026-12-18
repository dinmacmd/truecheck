import { z } from "zod";
import { decideCheck } from "@/lib/check/decide";
import { parseNrnInput } from "@/lib/data/greenbook";
import { getRepo } from "@/lib/data/repo";
import { isPhotoCheck, type EvidenceItem } from "@/lib/domain/outcome";
import { createRateLimiter } from "@/lib/search/suggest";

/**
 * The shopper types the NAFDAC number we couldn't read in their photos. The check is decided again by the
 * same rules (register, alerts, outcome), with the number marked "entered by you". No model call.
 * Allowed only while the check has no number, so it can't replace a number read from the pack.
 */

const Body = z.object({ nrn: z.string().trim().min(3).max(40) });
const limiter = createRateLimiter({ limit: 10, windowMs: 60_000 });

const problem = (status: number, code: string, message: string) => Response.json({ error: { code, message } }, { status });

export async function POST(request: Request, { params }: RouteContext<"/api/checks/[id]/number">) {
  const { id } = await params;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!limiter.take(ip)) return problem(429, "rate_limited", "Too many tries. Wait a minute and try again.");

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return problem(400, "invalid_input", "Type the NAFDAC number as printed on the pack.");
  const nrn = parseNrnInput(parsed.data.nrn);
  if (!nrn) return problem(400, "invalid_number", "That doesn't look like a NAFDAC number. It looks like A4-1234 or 04-5678.");

  const repo = getRepo();
  try {
    const check = await repo.getCheck(id);
    if (!check) return problem(404, "not_found", "We couldn't find that check.");
    const registration = check.evidence.find((e) => e.check === "registration");
    if (registration?.label !== "Not read") {
      return problem(409, "number_known", "This check already has a NAFDAC number.");
    }

    const selected = check.productId ? await repo.getProduct(check.productId) : null;
    const barcodeItem: EvidenceItem = check.evidence.find((e) => e.check === "barcode") ?? {
      check: "barcode",
      result: "unavailable",
      label: "Not read",
      detail: "We couldn't read a barcode in your photos.",
    };
    const { evidence, product, decision, approvedReportsForBatch } = await decideCheck({
      repo,
      selected,
      photoEvidence: check.evidence.filter((e) => isPhotoCheck(e.check)),
      barcodeItem,
      nrn,
      nrnTyped: true,
      batch: check.batchCode,
      hasReference: (selected?.referenceImages.length ?? 0) > 0,
      photoQualityOk: check.photoQualityOk,
    });

    const updated = await repo.updateCheck(check.id, {
      productId: product?.id ?? null,
      productName: product ? product.name : check.productName,
      outcome: decision.outcome,
      reason: decision.reason,
      evidence,
      approvedReportsForBatch,
    });
    return Response.json({ id: updated.id, outcome: updated.outcome });
  } catch (err) {
    console.error("[POST /api/checks/:id/number]", err);
    return problem(500, "lookup_failed", "Something went wrong. Try again.");
  }
}
