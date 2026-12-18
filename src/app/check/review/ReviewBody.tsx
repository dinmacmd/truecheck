"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageTitle } from "@/components/layout/PageParts";
import { CloseupPicker } from "@/components/check/CloseupPicker";
import { CropEditor } from "@/components/check/CropEditor";
import { FlowSteps } from "@/components/check/FlowSteps";
import { buttonClasses } from "@/components/ui/Button";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { InputField } from "@/components/ui/InputField";
import { draftStore, useDraft, type CapturedPhoto } from "@/lib/check-flow/store";
import { SLOTS } from "@/lib/check-flow/slots";
import { photoCrop, rotateDataUrl } from "@/lib/photo/quality";
import type { CaptureSlotId } from "@/lib/data/types";

/* Figma: C-D05 · Review & crop — Desktop (61:873) */

const BATCH_PATTERN = /^[A-Za-z0-9\-/ .]*$/;
const SMALL_BUTTON =
  "flex h-8 items-center gap-2 rounded-full border border-border-default bg-bg-surface px-3 text-sm leading-5 font-medium text-text-primary shadow-button-secondary hover:bg-bg-subtle disabled:opacity-50";

function qualityNote(p: CapturedPhoto) {
  if (p.quality.ok) return "Sharp, well lit";
  const what = p.quality.isDark ? "Too dark" : "Looks blurry";
  return `${what}. May make the result Inconclusive`;
}

export function ReviewBody() {
  const router = useRouter();
  const draft = useDraft();
  const photos = SLOTS.filter((s) => draft.photos[s.id]);
  const [selectedId, setSelectedId] = useState<CaptureSlotId>("front");
  const [rotating, setRotating] = useState(false);
  const selected = photos.find((s) => s.id === selectedId) ?? photos[0];
  const photo = selected ? draft.photos[selected.id] : undefined;
  const batchError = BATCH_PATTERN.test(draft.batchCode) ? undefined : "Use only letters, numbers, dashes and slashes.";

  // Hydrated from sessionStorage: if there's nothing to review, go back to the photos step.
  useEffect(() => {
    if (!draftStore.get().photos.front) router.replace("/check/photos");
  }, [router]);

  async function rotate() {
    if (!selected || !photo) return;
    setRotating(true);
    try {
      const dataUrl = await rotateDataUrl(photo.dataUrl);
      draftStore.setPhoto(selected.id, { ...photo, dataUrl, crop: undefined, zoom: 1, turns: ((photo.turns ?? 0) + 1) % 4 });
      // A close-up drawn on this photo no longer lines up once it's turned.
      if (draftStore.get().closeup?.slot === selected.id) draftStore.update({ closeup: null });
    } finally {
      setRotating(false);
    }
  }

  return (
    <>
      <div className="flex flex-col gap-6 pt-6">
        <PageTitle back={{ href: "/check/photos", label: "Photos" }} title="Review your photos">
          Crop each photo to the product and fix anything blurry before we analyse.
        </PageTitle>
        <FlowSteps current={3} />

        <div className="flex flex-col items-start gap-5 lg:flex-row">
          <section aria-labelledby="crop-title" className="flex w-full min-w-0 flex-1 flex-col gap-4 rounded-[24px] bg-bg-surface p-5 shadow-elevation-1 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="crop-title" className="text-lg leading-[26px] tracking-[-0.3px] text-text-primary">
                {selected ? `${selected.short} · crop` : "Crop"}
              </h2>
              <div className="flex gap-1.5">
                <button type="button" className={SMALL_BUTTON} onClick={rotate} disabled={!photo || rotating}>
                  <FigmaIcon name="rotate" size={16} />
                  Rotate
                </button>
                <button
                  type="button"
                  className={SMALL_BUTTON}
                  disabled={!photo}
                  onClick={() => selected && photo && draftStore.setPhoto(selected.id, { ...photo, crop: undefined, zoom: 1 })}
                >
                  <FigmaIcon name="crop" size={16} />
                  Reset crop
                </button>
              </div>
            </div>

            {selected && photo ? (
              <CropEditor
                key={selected.id}
                src={photo.dataUrl}
                alt={`Your photo: ${selected.title}`}
                crop={photoCrop(photo)}
                onCommit={(crop) => draftStore.setPhoto(selected.id, { ...photo, crop })}
              />
            ) : (
              <div className="h-[320px] rounded-[18px] bg-bg-subtle md:h-[440px]" />
            )}

            <div role="group" aria-label="Choose a photo to crop" className="flex flex-wrap gap-2.5">
              {photos.map((s) => {
                const p = draft.photos[s.id]!;
                const active = s.id === selected?.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    aria-label={s.title}
                    onClick={() => setSelectedId(s.id)}
                    className={`size-24 overflow-hidden rounded-xl bg-bg-inverse ${active ? "border-3 border-brand-secondary" : "hover:opacity-90"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
                    <img src={p.dataUrl} alt="" className="size-full object-cover" />
                  </button>
                );
              })}
            </div>
          </section>

          <aside className="flex w-full flex-col gap-4 lg:w-[340px]">
            <CloseupPicker />
            <section aria-labelledby="quality-title" className="flex flex-col gap-2 rounded-[24px] bg-bg-surface p-5 shadow-elevation-1">
              <h2 id="quality-title" className="text-base leading-6 tracking-[-0.16px] text-text-primary">
                Photo check
              </h2>
              <ul>
                {photos.map((s) => {
                  const p = draft.photos[s.id]!;
                  return (
                    <li key={s.id} className="flex items-center gap-3.5 py-2">
                      <span className={`grid size-8 shrink-0 place-items-center rounded-xl ${p.quality.ok ? "bg-verified-bg" : "bg-suspicious-bg"}`}>
                        <FigmaIcon name={p.quality.ok ? "check-circle-15" : "alert-triangle-15"} size={15} />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="text-sm leading-5 font-semibold text-text-primary">{s.short}</p>
                        <p className="text-xs leading-4 text-text-secondary">{qualityNote(p)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="flex flex-col gap-3 rounded-[24px] bg-bg-surface p-5 shadow-elevation-1">
              <InputField
                label="Batch code (optional)"
                placeholder="Only if the photo is hard to read"
                value={draft.batchCode}
                maxLength={40}
                autoCapitalize="characters"
                onChange={(e) => draftStore.update({ batchCode: e.target.value })}
                hint="We read the batch code, NAFDAC number and barcode from your photos, so you don't need to type them."
                error={batchError}
              />
              {!draft.productId && (
                <p className="text-xs leading-4 text-suspicious">
                  No product picked. We&apos;ll look up the NAFDAC number printed on the pack, but without reference packaging the result will likely be Unverified.{" "}
                  <Link href="/search" className="font-medium underline underline-offset-2">
                    Find it
                  </Link>
                </p>
              )}
            </section>

            <p className="text-xs leading-4 text-text-secondary">Quality checks run on your device before anything is uploaded.</p>
          </aside>
        </div>

        <div className="sticky bottom-0 -mx-5 flex justify-end gap-3 bg-bg-canvas/90 px-5 py-4 backdrop-blur md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
          <Link href="/check/photos" className={buttonClasses({ variant: "secondary", size: "lg" })}>
            Back to photos
          </Link>
          <button
            type="button"
            disabled={!!batchError || photos.length === 0}
            onClick={() => router.push("/check/analysing")}
            className={buttonClasses({ variant: "primary", size: "lg" })}
          >
            <FigmaIcon name="scan-20-white" size={20} />
            Start analysis
          </button>
        </div>
      </div>
    </>
  );
}
