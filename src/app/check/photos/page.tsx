"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Page, PageTitle } from "@/components/layout/AppShell";
import { CameraPrimer } from "@/components/check/CameraPrimer";
import { FlowSteps } from "@/components/check/FlowSteps";
import { buttonClasses } from "@/components/ui/Button";
import { CaptureSlot } from "@/components/ui/CaptureSlot";
import { FigmaIcon, type FigmaIconName } from "@/components/ui/FigmaIcon";
import { draftStore, useDraft } from "@/lib/check-flow/store";
import { SLOTS } from "@/lib/check-flow/slots";
import type { CaptureSlotId } from "@/lib/data/types";

/* Figma: C-D03 · Guided photos — Desktop (61:366) */

const TIPS: { icon: FigmaIconName; text: string }[] = [
  { icon: "sun", text: "Daylight, no direct glare" },
  { icon: "focus", text: "Fill the frame with one side" },
  { icon: "eye", text: "Text sharp enough to read" },
];

export default function GuidedPhotosPage() {
  const router = useRouter();
  const draft = useDraft();
  const [primer, setPrimer] = useState<"closed" | "primer" | "blocked">("closed");
  const [skipped, setSkipped] = useState<Set<CaptureSlotId>>(new Set());
  const pendingOpen = useRef<(() => void) | null>(null);

  const taken = SLOTS.filter((s) => draft.photos[s.id]).length;
  const hasFront = !!draft.photos.front;
  const unresolved = SLOTS.some((s) => {
    const p = draft.photos[s.id];
    return p && !p.quality.ok && !p.acceptedAnyway;
  });
  const ready = hasFront && !unresolved;
  const backHref = draft.productId ? `/check?product=${draft.productId}` : "/check";

  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <PageTitle back={{ href: backHref, label: "Start a check" }} title="Add photos of each side">
            More angles give a stronger result. Skip any view you can&rsquo;t capture.
          </PageTitle>
          {/* Figma shows "Save draft"; the draft already saves itself on this device as you go. */}
          <p className="flex h-10 items-center px-4 text-sm leading-5 font-semibold text-text-brand">Saved on this device</p>
        </div>

        <FlowSteps current={2} />

        <div className="flex flex-col items-start gap-5 lg:flex-row">
          <section aria-labelledby="photos-title" className="flex w-full min-w-0 flex-1 flex-col gap-[18px] rounded-[24px] bg-bg-surface p-5 shadow-elevation-1 md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="photos-title" className="text-lg leading-[26px] tracking-[-0.3px] text-text-primary" aria-live="polite">
                {taken} of {SLOTS.length} added
              </h2>
              <StatusPill ready={ready} unresolved={unresolved} />
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {SLOTS.map((s) => (
                <CaptureSlot
                  key={s.id}
                  title={s.short}
                  hint={s.hint}
                  required={s.required}
                  photo={draft.photos[s.id]}
                  skipped={skipped.has(s.id)}
                  onSkip={(on) =>
                    setSkipped((prev) => {
                      const next = new Set(prev);
                      if (on) next.add(s.id);
                      else next.delete(s.id);
                      return next;
                    })
                  }
                  onChange={(p) => draftStore.setPhoto(s.id, p)}
                  beforeOpen={(proceed) => {
                    if (draftStore.get().cameraPrimerSeen) return true;
                    pendingOpen.current = proceed;
                    setPrimer("primer");
                    return false;
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPrimer("blocked")}
              className="self-start text-sm text-text-secondary underline underline-offset-4 hover:text-text-primary"
            >
              Camera not opening?
            </button>
          </section>

          <aside className="flex w-full flex-col gap-5 lg:w-[340px]">
            <section aria-labelledby="tips-title" className="flex flex-col gap-2.5 rounded-[24px] bg-bg-surface p-5 shadow-elevation-1">
              <h2 id="tips-title" className="text-base leading-6 tracking-[-0.16px] text-text-primary">
                Photos that compare well
              </h2>
              <ul className="flex flex-col gap-2.5">
                {TIPS.map((t) => (
                  <li key={t.text} className="flex items-center gap-3.5 py-1">
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-bg-subtle">
                      <FigmaIcon name={t.icon} size={15} />
                    </span>
                    <span className="text-sm leading-5 text-text-primary">{t.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>

        <div className="sticky bottom-0 -mx-5 flex justify-end gap-3 bg-bg-canvas/90 px-5 py-4 backdrop-blur md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
          <Link href={backHref} className={buttonClasses({ variant: "secondary", size: "lg" })}>
            Back
          </Link>
          <button
            type="button"
            disabled={!ready}
            onClick={() => router.push("/check/review")}
            className={buttonClasses({ variant: "primary", size: "lg" })}
          >
            <FigmaIcon name="arrow-right-20-white" size={20} />
            {hasFront ? "Continue to review" : "Add the front photo to continue"}
          </button>
        </div>
      </div>

      <CameraPrimer
        mode={primer}
        onContinue={() => {
          draftStore.update({ cameraPrimerSeen: true });
          setPrimer("closed");
          pendingOpen.current?.();
          pendingOpen.current = null;
        }}
        onClose={() => setPrimer("closed")}
      />
    </Page>
  );
}

function StatusPill({ ready, unresolved }: { ready: boolean; unresolved: boolean }) {
  if (ready) {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-verified-bg px-2.5 py-1 text-xs leading-4 font-medium text-verified">
        <FigmaIcon name="dot-verified" size={6} />
        Ready to continue
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-suspicious-bg px-2.5 py-1 text-xs leading-4 font-medium text-suspicious">
      <FigmaIcon name="dot-suspicious" size={6} />
      {unresolved ? "A photo needs a decision" : "Front photo needed"}
    </span>
  );
}
