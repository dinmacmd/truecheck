"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { BackLink, Eyebrow, Page } from "@/components/layout/AppShell";
import { CameraPrimer } from "@/components/check/CameraPrimer";
import { Button } from "@/components/ui/Button";
import { CaptureSlot } from "@/components/ui/CaptureSlot";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { draftStore, useDraft } from "@/lib/check-flow/store";
import { SLOTS } from "@/lib/check-flow/slots";

export default function GuidedPhotosPage() {
  const router = useRouter();
  const draft = useDraft();
  const [primer, setPrimer] = useState<"closed" | "primer" | "blocked">("closed");
  const pendingOpen = useRef<(() => void) | null>(null);

  const taken = SLOTS.filter((s) => draft.photos[s.id]).length;
  const hasFront = !!draft.photos.front;
  const unresolved = SLOTS.some((s) => {
    const p = draft.photos[s.id];
    return p && !p.quality.ok && !p.acceptedAnyway;
  });

  return (
    <Page>
      <BackLink href={draft.productId ? `/check?product=${draft.productId}` : "/check"} />
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Step 1 of 3 · Guided photos</Eyebrow>
          <h1 className="mt-3 text-3xl md:text-4xl">Take four photos of the pack</h1>
          <p className="mt-2 max-w-xl text-text-secondary">
            The front is required. The more you add, the more signs we can check.
          </p>
        </div>
        <p className="label-mono text-text-tertiary" aria-live="polite">
          {taken} of 4 taken
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SLOTS.map((s, i) => (
          <CaptureSlot
            key={s.id}
            index={i + 1}
            title={s.title}
            hint={s.hint}
            required={s.required}
            photo={draft.photos[s.id]}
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

      <div className="mt-6 space-y-3">
        <button
          type="button"
          onClick={() => setPrimer("blocked")}
          className="text-sm text-text-secondary underline underline-offset-4 hover:text-text-primary"
        >
          Camera not opening?
        </button>
        {unresolved && <Notice tone="warning" title="One photo needs a decision">Retake it, or choose “Use anyway”. Unclear photos usually lead to an Inconclusive result.</Notice>}
      </div>

      <div className="sticky bottom-0 -mx-5 mt-8 bg-bg-canvas/90 px-5 py-4 backdrop-blur md:static md:mx-0 md:bg-transparent md:px-0 md:backdrop-blur-none">
        <Button
          size="lg"
          full
          className="md:w-auto"
          disabled={!hasFront || unresolved}
          onClick={() => router.push("/check/review")}
          icon={<Icon name="arrowRight" size={20} />}
        >
          {hasFront ? "Review photos" : "Take the front photo to continue"}
        </Button>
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
