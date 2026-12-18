"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlowSteps } from "@/components/check/FlowSteps";
import { Button, ButtonLink } from "@/components/ui/Button";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { ProcessStep, type StepState } from "@/components/ui/ProcessStep";
import { originalPhotos } from "@/lib/check-flow/originals";
import { draftStore, useDraft, type CapturedPhoto, type CheckDraft } from "@/lib/check-flow/store";
import { SLOTS } from "@/lib/check-flow/slots";
import { readProductBarcode } from "@/lib/photo/barcode";
import { dataUrlToBase64, loadImage, photoCrop, renderTurned, turnedCropSize, type CropRect } from "@/lib/photo/quality";
import { claudeFitSize, DETAIL_SLOTS, OTHER_MAX_EDGE, QUALITY_STEPS, UPLOAD_BUDGET_B64 } from "@/lib/photo/sizing";

/* Figma: C-D08 · Analysing — Desktop (64:938) */

/**
 * Stages, driven by real events only (Figma Process Step rule: never mark Done before it completes):
 * 0 photos prepared on this device · 1 product known from the draft · 2–4 all happen in one server request,
 * so "Comparing packaging" stays active until it answers, then the server stages complete together.
 */
type Status = { kind: "running"; stage: 0 | 2 | 5 } | { kind: "error"; message: string; retryable: boolean };

export function AnalysingBody() {
  const router = useRouter();
  const draft = useDraft();
  const [status, setStatus] = useState<Status>({ kind: "running", stage: 0 });
  const [preview, setPreview] = useState<string | null>(null);
  const started = useRef(false);
  const abort = useRef<AbortController | null>(null);
  // Effects run mount → cleanup → mount in dev (StrictMode), so track mounting instead of aborting on cleanup.
  const mounted = useRef(false);

  const run = useCallback(async () => {
    const d = draftStore.get();
    if (!d.photos.front) {
      router.replace("/check/photos");
      return;
    }
    const controller = new AbortController();
    abort.current = controller;
    setStatus({ kind: "running", stage: 0 });
    try {
      const photos = await preparePhotos(d);
      const front = photos.find((p) => p.slot === "front");
      if (front) setPreview(`data:image/jpeg;base64,${front.data}`);
      // Read the barcode on the device, from the full-resolution photos (barcode photo first), checked with the
      // GS1 check digit. It is sent as data; if none is found, the server falls back to digits Claude reads.
      let barcode: string | null = null;
      for (const s of [...SLOTS].sort((a, b) => Number(b.id === "barcode") - Number(a.id === "barcode"))) {
        const p = d.photos[s.id];
        if (!p || barcode) continue;
        barcode = await readProductBarcode(await sourceBlob(p));
      }
      setStatus({ kind: "running", stage: 2 });

      const res = await fetch("/api/checks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          productId: d.productId,
          batchCode: d.batchCode.trim() || null,
          clientQualityWarning: SLOTS.some((s) => d.photos[s.id]?.acceptedAnyway),
          barcode: barcode && /^\d{8,14}$/.test(barcode) ? barcode : null,
          photos,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setStatus({
          kind: "error",
          message: json?.error?.message ?? "Something went wrong.",
          retryable: res.status >= 500 || res.status === 429,
        });
        return;
      }
      setStatus({ kind: "running", stage: 5 });
      // Remember which check these photos belong to, so a report about it can offer them.
      draftStore.update({ lastCheckId: json.id });
      if (mounted.current) router.replace(`/result/${json.id}`);
    } catch {
      if (controller.signal.aborted) return; // Cancelled by the user.
      setStatus({ kind: "error", message: "You seem to be offline. Check your connection and try again.", retryable: true });
    }
  }, [router]);

  useEffect(() => {
    mounted.current = true;
    if (!started.current) {
      started.current = true;
      void run();
    }
    return () => {
      mounted.current = false;
    };
  }, [run]);

  function cancel() {
    abort.current?.abort();
    router.push("/check/review");
  }

  const stage = status.kind === "running" ? status.stage : 1;
  const failed = status.kind === "error";
  const state = (i: number): StepState => {
    if (i <= 1) return i === 0 && stage === 0 && !failed ? "active" : "done";
    if (failed) return "pending";
    return i < stage ? "done" : i === stage ? "active" : "pending";
  };

  const taken = SLOTS.filter((s) => draft.photos[s.id]);
  const unclear = taken.filter((s) => !draft.photos[s.id]!.quality.ok).length;
  const photosNote = taken.length
    ? `${taken.length - unclear} usable${unclear ? `, ${unclear} unclear` : ""}`
    : "Preparing your photos";

  const steps = [
    { title: stage === 0 && !failed ? "Checking photos" : "Photos checked", note: photosNote },
    { title: draft.productId ? "Product identified" : "No product picked", note: draft.productLabel ?? "We'll compare without a reference" },
    { title: "Comparing packaging", note: "Logo, print, seal and batch code" },
    { title: "Checking records", note: "NAFDAC register snapshot and barcode number" },
    { title: "Writing your result", note: "Fixed rules, not the AI, decide the outcome" },
  ];

  return (
    <>
      <div className="flex flex-col gap-6 pt-6">
        <FlowSteps current={4} />

        <div className="flex flex-col items-start gap-5 lg:flex-row">
          <section className="flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 self-stretch rounded-[28px] bg-linear-to-b from-bg-inverse-2 to-bg-inverse p-6 text-center md:p-8">
            <div className="relative h-[380px] w-[300px] max-w-full overflow-hidden rounded-[20px]">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element -- the cropped front photo being sent
                <img src={preview} alt="Your front photo" className="size-full object-contain" />
              ) : (
                <PlaceholderProduct />
              )}
              {!failed && (
                <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[170px] motion-safe:animate-scan">
                  <div className="h-full bg-linear-to-b from-brand-accent/0 to-brand-accent/18" />
                  <div className="h-[3px] bg-brand-accent shadow-[0_0_16px_0_#c6f24ee6]" />
                </div>
              )}
            </div>
            <h1 className="text-lg leading-[26px] tracking-[-0.3px] text-white" aria-live="polite">
              {failed ? "We couldn't finish this check" : "Comparing your photos with the reference"}
            </h1>
            {!failed && <p className="text-sm leading-5 text-white/70">Usually 15 to 40 seconds</p>}
          </section>

          <section aria-labelledby="happening" className="flex w-full flex-col gap-1.5 rounded-[24px] bg-bg-surface p-5 shadow-elevation-1 md:p-7 lg:w-[460px]">
            <h2 id="happening" className="text-lg leading-[26px] tracking-[-0.3px] text-text-primary">
              What&rsquo;s happening
            </h2>
            <ol aria-live="polite">
              {steps.map((s, i) => (
                <ProcessStep key={s.title} title={s.title} state={state(i)}>
                  {s.note}
                </ProcessStep>
              ))}
            </ol>

            {failed ? (
              <div className="flex flex-col gap-3 pt-3">
                <Notice tone="danger" title="Check not completed">
                  {status.message} No result was recorded, so nothing about this product has changed.
                </Notice>
                <div className="flex flex-wrap gap-2">
                  {status.retryable && (
                    <Button onClick={() => void run()} icon={<Icon name="refresh" size={18} />}>
                      Try again
                    </Button>
                  )}
                  <ButtonLink href="/check/review" variant="secondary">
                    Back to review
                  </ButtonLink>
                </div>
              </div>
            ) : (
              <>
                <p className="flex items-center gap-2.5 pt-3 text-xs leading-4 text-text-secondary">
                  <FigmaIcon name="info-16" size={16} />
                  Keep this page open until your result appears.
                </p>
                <button
                  type="button"
                  onClick={cancel}
                  className="flex h-10 w-full items-center justify-center rounded-full px-4 text-sm leading-5 font-semibold text-text-brand hover:bg-bg-subtle"
                >
                  Cancel check
                </button>
              </>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

/** The full-resolution original if this tab still has it, otherwise the stored copy (already turned). */
async function sourceBlob(p: CapturedPhoto): Promise<Blob> {
  return originalPhotos.get(p.id) ?? (await (await fetch(p.dataUrl)).blob());
}

type Upload = { slot: string; mediaType: "image/jpeg"; data: string };

/**
 * Photos as Claude will see them. From the original, rotation applied (EXIF by the browser, then the shopper's
 * turns), then cropped, then scaled down to Claude's own limit for the photos with small print (never up),
 * smaller for the rest. JPEG quality steps down only if the request would be too big for the server.
 */
async function preparePhotos(d: CheckDraft): Promise<Upload[]> {
  const jobs: { slot: string; p: CapturedPhoto; crop: CropRect }[] = SLOTS.filter((s) => d.photos[s.id]).map((s) => ({
    slot: s.id,
    p: d.photos[s.id]!,
    crop: photoCrop(d.photos[s.id]!),
  }));
  const c = d.closeup;
  const closeupOf = c ? d.photos[c.slot] : undefined;
  if (c && closeupOf && (c.photoId ?? null) === (closeupOf.id ?? null)) jobs.push({ slot: "label_closeup", p: closeupOf, crop: c.crop });

  // One at a time, to spare phone memory with 12 MP originals.
  const sources: { slot: string; img: HTMLImageElement; crop: CropRect; turns: number }[] = [];
  for (const j of jobs) {
    const fromOriginal = originalPhotos.get(j.p.id);
    const img = await loadImage(fromOriginal ?? (await (await fetch(j.p.dataUrl)).blob()));
    // The stored copy already includes the shopper's turns; the original doesn't.
    sources.push({ slot: j.slot, img, crop: j.crop, turns: fromOriginal ? (j.p.turns ?? 0) : 0 });
  }
  let out: Upload[] = [];
  for (const quality of QUALITY_STEPS) {
    out = sources.map((s) => {
      const px = turnedCropSize(s.img, s.crop, s.turns);
      const size = DETAIL_SLOTS.has(s.slot) ? claudeFitSize(px.w, px.h) : claudeFitSize(px.w, px.h, OTHER_MAX_EDGE);
      return { slot: s.slot, mediaType: "image/jpeg" as const, data: dataUrlToBase64(renderTurned(s.img, s.crop, s.turns, size, quality)) };
    });
    if (out.reduce((n, u) => n + u.data.length, 0) <= UPLOAD_BUDGET_B64) break;
  }
  return out;
}

/** Figma 64:1002: shown until your own photo is ready. */
function PlaceholderProduct() {
  return (
    <div aria-hidden="true" className="relative size-full">
      <div className="absolute top-[40px] left-[122px] h-[52px] w-[56px] rounded-lg bg-brand-accent" />
      <div className="absolute top-[92px] left-[130px] h-5 w-10 bg-border-strong" />
      <div className="absolute top-[112px] left-[86px] h-[220px] w-32 rounded-[28px] bg-bg-canvas" />
      <div className="absolute top-[180px] left-[106px] h-20 w-[88px] rounded-md bg-brand-tint" />
      <div className="absolute top-[200px] left-[120px] h-2 w-[60px] bg-brand-primary" />
      <div className="absolute top-[220px] left-[128px] h-1.5 w-11 bg-text-tertiary" />
    </div>
  );
}
