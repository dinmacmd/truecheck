import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { getRepo } from "@/lib/data/repo";
import type { CaptureSlotId } from "@/lib/data/types";
import { CHECK_COPY, RESULT_COPY } from "@/lib/domain/copy";
import { EVIDENCE_CHECKS, type EvidenceCheck, type EvidenceResult } from "@/lib/domain/outcome";
import ResultPage from "../../page";

/* Figma: C-D14 · Evidence detail drawer (66:1469, drawer 66:1566). The result page stays visible, dimmed, behind the drawer. */

// Reads request data (database), so it renders per request.
export const instant = false;

const SLOT_FOR_CHECK: Record<EvidenceCheck, CaptureSlotId> = {
  logo_print: "front",
  batch_code: "batch_code",
  seal: "seal",
  barcode: "barcode",
};

const PILL: Record<EvidenceResult, { fg: string; bg: string; dot: string }> = {
  match: { fg: "text-verified", bg: "bg-verified-bg", dot: "bg-verified" },
  mismatch: { fg: "text-suspicious", bg: "bg-suspicious-bg", dot: "bg-suspicious" },
  conflict: { fg: "text-inconclusive", bg: "bg-inconclusive-bg", dot: "bg-inconclusive" },
  unavailable: { fg: "text-unverified", bg: "bg-unverified-bg", dot: "bg-unverified" },
};

/** "What this could mean": possible explanations, never a verdict. */
function meanings(result: EvidenceResult, brand: string): string[] {
  switch (result) {
    case "match":
      return [
        "This part of the pack looks like the genuine one",
        "Good copies can still match on single details, so we weigh every sign together",
      ];
    case "mismatch":
      return [
        "Copied packaging, which is common with fakes",
        `A packaging change ${brand} hasn't shared with us yet`,
        "Damage, glare or blur in the photo",
      ];
    case "conflict":
      return [
        "Some parts match the reference and others don't",
        "A different size or older version of the same product",
        "Glare or an angle that hides part of the detail",
      ];
    case "unavailable":
      return [
        "This side wasn't photographed, or the photo wasn't readable",
        "We don't have a reference for this detail yet",
      ];
  }
}

export default async function EvidenceDetailPage({ params }: PageProps<"/result/[id]/evidence/[check]">) {
  const { id, check: checkParam } = await params;
  if (!(EVIDENCE_CHECKS as readonly string[]).includes(checkParam)) notFound();
  const which = checkParam as EvidenceCheck;

  const repo = getRepo();
  const check = await repo.getCheck(id);
  if (!check) notFound();
  const index = check.evidence.findIndex((e) => e.check === which);
  if (index < 0) notFound();
  const item = check.evidence[index];
  const product = check.productId ? await repo.getProduct(check.productId) : null;
  const reference = product?.referenceImages.find((r) => r.slot === SLOT_FOR_CHECK[which]);
  const brand = product?.brand ?? "the manufacturer";
  const prev = check.evidence[index - 1];
  const next = check.evidence[index + 1];
  const resultHref = `/result/${check.id}`;
  const pill = PILL[item.result];
  const title = CHECK_COPY[which].label;

  return (
    <>
      <ResultPage params={Promise.resolve({ id })} searchParams={Promise.resolve({})} />

      <div className="fixed inset-0 z-50 flex justify-end">
        <Link href={resultHref} aria-label="Close and go back to the result" className="flex-1 bg-[#0b2620]/40" scroll={false} />
        <section
          role="dialog"
          aria-labelledby="evidence-title"
          className="flex h-full w-full max-w-[560px] flex-col gap-[18px] overflow-y-auto bg-bg-surface p-6 shadow-elevation-3 md:p-8"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col items-start gap-1.5">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-4 font-medium ${pill.bg} ${pill.fg}`}>
                <span className={`size-1.5 rounded-full ${pill.dot}`} aria-hidden />
                {RESULT_COPY[item.result]}
              </span>
              <h1 id="evidence-title" className="text-2xl leading-[30px] tracking-[-0.7px]">
                {title}
              </h1>
            </div>
            <Link href={resultHref} aria-label="Close" className="grid size-10 place-items-center rounded-full hover:bg-bg-canvas" scroll={false}>
              <FigmaIcon name="x-22" size={22} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <figure className="flex flex-col gap-2">
              <div className="grid h-[240px] place-items-center rounded-2xl bg-bg-subtle p-5 text-center text-sm text-text-tertiary">
                Your photos aren&apos;t kept after the check, for your privacy.
              </div>
              <figcaption className="text-sm leading-5 font-semibold text-text-secondary">Your photo</figcaption>
            </figure>
            <figure className="flex flex-col gap-2">
              <div className="relative h-[240px] overflow-hidden rounded-2xl bg-bg-subtle">
                {reference ? (
                  <Image
                    src={reference.src}
                    alt={`Genuine ${CHECK_COPY[which].slotHint.toLowerCase()} of ${product?.name}`}
                    fill
                    sizes="260px"
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <p className="grid size-full place-items-center p-5 text-center text-sm text-text-tertiary">No reference photo on file</p>
                )}
              </div>
              <figcaption className="text-sm leading-5 font-semibold text-text-secondary">
                Reference{product ? ` · ${product.brand}` : ""}
              </figcaption>
            </figure>
          </div>

          <p className="text-base leading-6 text-text-primary">{item.detail}</p>

          <div className="flex flex-col gap-2.5 rounded-[18px] bg-bg-subtle p-5">
            <h2 className="text-base leading-6 tracking-[-0.16px]">What this could mean</h2>
            <ul className="flex flex-col gap-2.5">
              {meanings(item.result, brand).map((m) => (
                <li key={m} className="flex items-center gap-2.5 text-sm leading-5 text-text-primary">
                  <span className="size-2 shrink-0 rounded-full border-[1.5px] border-text-secondary" aria-hidden />
                  {m}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs leading-4 text-text-tertiary">
            Described by an AI model ({check.model}) comparing your photos with the reference. It can misread things, so it never decides the
            result on its own.
            {product?.isDemo && " · sample data"}
          </p>

          <div className="mt-auto flex flex-wrap justify-end gap-2.5 pt-4">
            {prev && (
              <Link href={`${resultHref}/evidence/${prev.check}`} className={buttonClasses({ variant: "secondary" })} scroll={false}>
                <FigmaIcon name="chevron-left-18" size={18} />
                Previous
              </Link>
            )}
            {next ? (
              <Link href={`${resultHref}/evidence/${next.check}`} className={buttonClasses()} scroll={false}>
                <FigmaIcon name="chevron-right-18-white" size={18} />
                Next: {CHECK_COPY[next.check].label}
              </Link>
            ) : (
              <Link href={resultHref} className={buttonClasses()} scroll={false}>
                Back to result
              </Link>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
