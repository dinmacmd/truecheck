import Image from "next/image";
import { notFound } from "next/navigation";
import { BackLink, Eyebrow, Page } from "@/components/layout/AppShell";
import { EvidenceRow } from "@/components/ui/EvidenceRow";
import { Notice } from "@/components/ui/Notice";
import { SampleLabel } from "@/components/ui/StatusBadge";
import { getRepo } from "@/lib/data/repo";
import type { CaptureSlotId } from "@/lib/data/types";
import { CHECK_COPY } from "@/lib/domain/copy";
import { EVIDENCE_CHECKS, type EvidenceCheck, type EvidenceResult } from "@/lib/domain/outcome";

// Reads request data (search params / database), so it renders per request.
export const instant = false;

const SLOT_FOR_CHECK: Record<EvidenceCheck, CaptureSlotId> = {
  logo_print: "front",
  batch_code: "batch_code",
  seal: "seal",
  barcode: "barcode",
};

const WHAT_WE_LOOK_FOR: Record<EvidenceCheck, string> = {
  logo_print: "Spelling of the brand, fonts, colours, and how sharp and straight the print is. Fakes often get small things wrong: an accent, a letter spacing, a slightly different green.",
  batch_code: "Whether the batch code is printed the same way and in the same place as on genuine packs, and whether the batch is one the manufacturer actually made.",
  seal: "The tamper seal, shrink-wrap, sticker or blister foil. A missing, loose or different seal is a common sign of refilled or repackaged goods.",
  barcode: "Whether there is a barcode and whether its digits match the product's registered barcode.",
};

const MEANING: Record<EvidenceResult, string> = {
  match: "This sign is consistent with the genuine packaging.",
  mismatch: "This sign is clearly different from the genuine packaging. That's a reason for caution, not proof of a fake.",
  conflict: "Some parts of this sign match and others don't, so we can't say either way.",
  unavailable: "We couldn't check this sign: it wasn't photographed, wasn't readable, or we have no reference for it.",
};

export default async function EvidenceDetailPage({ params }: PageProps<"/result/[id]/evidence/[check]">) {
  const { id, check: checkParam } = await params;
  if (!(EVIDENCE_CHECKS as readonly string[]).includes(checkParam)) notFound();
  const which = checkParam as EvidenceCheck;

  const repo = getRepo();
  const check = await repo.getCheck(id);
  if (!check) notFound();
  const item = check.evidence.find((e) => e.check === which);
  if (!item) notFound();
  const product = check.productId ? await repo.getProduct(check.productId) : null;
  const reference = product?.referenceImages.find((r) => r.slot === SLOT_FOR_CHECK[which]);

  return (
    <Page narrow>
      <BackLink href={`/result/${check.id}`}>Back to result</BackLink>
      <div className="mt-4">
        <Eyebrow>Evidence detail</Eyebrow>
        <h1 className="mt-3 text-3xl md:text-4xl">{CHECK_COPY[which].label}</h1>
      </div>

      <div className="mt-6">
        <EvidenceRow item={item} />
      </div>
      <p className="mt-4 leading-relaxed text-text-secondary">{MEANING[item.result]}</p>

      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        <figure className="rounded-card bg-bg-surface p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2 px-1">
            <figcaption className="label-mono text-text-tertiary">Genuine reference</figcaption>
            {product?.isDemo && <SampleLabel>Demo data</SampleLabel>}
          </div>
          <div className="relative mt-3 aspect-square overflow-hidden rounded-card-sm bg-bg-subtle">
            {reference ? (
              <Image src={reference.src} alt={`Genuine ${CHECK_COPY[which].slotHint.toLowerCase()} of ${product?.name}`} fill sizes="(min-width: 640px) 24rem, 100vw" className="object-cover" unoptimized />
            ) : (
              <p className="grid size-full place-items-center p-6 text-center text-sm text-text-tertiary">No reference photo on file</p>
            )}
          </div>
        </figure>
        <figure className="rounded-card bg-bg-surface p-4 shadow-soft">
          <figcaption className="label-mono px-1 text-text-tertiary">Your photo</figcaption>
          <div className="mt-3 grid aspect-square place-items-center rounded-card-sm bg-bg-subtle p-6 text-center text-sm text-text-tertiary">
            Your photos aren&apos;t stored after the check, for your privacy.
          </div>
        </figure>
      </section>

      <section className="mt-8">
        <h2 className="text-xl">What we look for</h2>
        <p className="mt-2 leading-relaxed text-text-secondary">{WHAT_WE_LOOK_FOR[which]}</p>
      </section>

      <div className="mt-8">
        <Notice title="Read by AI, not proof">
          This description comes from an AI model ({check.model}) comparing photos. It can misread things, which is why it never decides the result on its own.
        </Notice>
      </div>
    </Page>
  );
}
