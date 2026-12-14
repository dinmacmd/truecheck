"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Eyebrow, Page } from "@/components/layout/AppShell";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { ProcessStep, type StepState } from "@/components/ui/ProcessStep";
import { draftStore } from "@/lib/check-flow/store";
import { SLOTS } from "@/lib/check-flow/slots";
import { dataUrlToBase64, loadImage, renderJpeg } from "@/lib/photo/quality";

const STEPS = [
  { title: "Preparing your photos", body: "Cropping and shrinking them for upload." },
  { title: "Comparing with genuine packaging", body: "Logo and print, batch code, seal and barcode." },
  { title: "Looking up the batch", body: "Known batches, authority alerts and approved reports (sample data)." },
  { title: "Deciding the outcome", body: "Fixed rules, not the AI, turn the evidence into a result." },
];

type Status = { kind: "running"; step: number } | { kind: "error"; message: string; retryable: boolean };

export default function AnalysingPage() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ kind: "running", step: 0 });
  const started = useRef(false);

  const run = useCallback(async () => {
    const draft = draftStore.get();
    if (!draft.photos.front) {
      router.replace("/check/photos");
      return;
    }
    setStatus({ kind: "running", step: 0 });
    try {
      const photos = await Promise.all(
        SLOTS.filter((s) => draft.photos[s.id]).map(async (s) => {
          const p = draft.photos[s.id]!;
          const blob = await (await fetch(p.dataUrl)).blob();
          const img = await loadImage(blob);
          return { slot: s.id, mediaType: "image/jpeg" as const, data: dataUrlToBase64(renderJpeg(img, p.zoom)) };
        }),
      );
      setStatus({ kind: "running", step: 1 });
      // Steps 2 and 3 happen server-side; advance the indicator while we wait.
      const tick = setTimeout(() => setStatus((s) => (s.kind === "running" ? { kind: "running", step: 2 } : s)), 9000);

      const res = await fetch("/api/checks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: draft.productId,
          batchCode: draft.batchCode.trim() || null,
          clientQualityWarning: SLOTS.some((s) => draft.photos[s.id]?.acceptedAnyway),
          photos,
        }),
      });
      clearTimeout(tick);
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setStatus({
          kind: "error",
          message: json?.error?.message ?? "Something went wrong.",
          retryable: res.status >= 500 || res.status === 429,
        });
        return;
      }
      setStatus({ kind: "running", step: 3 });
      router.replace(`/result/${json.id}`);
    } catch {
      setStatus({ kind: "error", message: "You seem to be offline. Check your connection and try again.", retryable: true });
    }
  }, [router]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run();
  }, [run]);

  const stepState = (i: number): StepState =>
    status.kind === "error" ? (i === 0 ? "done" : "pending") : i < status.step ? "done" : i === status.step ? "active" : "pending";

  return (
    <Page narrow>
      <div className="mx-auto max-w-xl pt-6">
        <Eyebrow>Step 3 of 3 · Analysing</Eyebrow>
        <h1 className="mt-3 text-3xl md:text-4xl">{status.kind === "error" ? "We couldn't finish this check" : "Checking your product…"}</h1>
        {status.kind === "running" && (
          <p className="mt-2 text-text-secondary" aria-live="polite">
            This usually takes 15–40 seconds. Keep this page open.
          </p>
        )}

        <ol className="mt-8 space-y-5 rounded-card bg-bg-surface p-6 shadow-soft" aria-live="polite">
          {STEPS.map((s, i) => (
            <ProcessStep key={s.title} index={i + 1} title={s.title} state={stepState(i)}>
              {s.body}
            </ProcessStep>
          ))}
        </ol>

        {status.kind === "error" && (
          <div className="mt-6 space-y-4">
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
        )}
      </div>
    </Page>
  );
}
