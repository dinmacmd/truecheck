"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { BackLink, Eyebrow, Page } from "@/components/layout/AppShell";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { InputField } from "@/components/ui/InputField";
import { Notice } from "@/components/ui/Notice";
import { draftStore, useDraft } from "@/lib/check-flow/store";
import { SLOTS } from "@/lib/check-flow/slots";

const BATCH_PATTERN = /^[A-Za-z0-9\-/ .]*$/;

export default function ReviewPage() {
  const router = useRouter();
  const draft = useDraft();
  const photos = SLOTS.filter((s) => draft.photos[s.id]);
  const batchError = BATCH_PATTERN.test(draft.batchCode) ? undefined : "Use only letters, numbers, dashes and slashes.";
  const anyAccepted = photos.some((s) => draft.photos[s.id]!.acceptedAnyway);

  // Hydrated from sessionStorage: if there's nothing to review, go back to the photos step.
  useEffect(() => {
    if (!draftStore.get().photos.front) router.replace("/check/photos");
  }, [router]);

  return (
    <Page>
      <BackLink href="/check/photos">Back to photos</BackLink>
      <div className="mt-4">
        <Eyebrow>Step 2 of 3 · Review and crop</Eyebrow>
        <h1 className="mt-3 text-3xl md:text-4xl">Is the text on the pack readable?</h1>
        <p className="mt-2 max-w-xl text-text-secondary">Zoom in so the pack fills the frame. We only send the cropped area.</p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <ul className="grid gap-4 sm:grid-cols-2">
          {photos.map((s) => {
            const p = draft.photos[s.id]!;
            return (
              <li key={s.id} className="rounded-card bg-bg-surface p-4 shadow-soft">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-base">{s.title}</h2>
                  {p.acceptedAnyway ? (
                    <span className="label-mono text-suspicious">Unclear</span>
                  ) : (
                    <span className="label-mono text-verified">Clear</span>
                  )}
                </div>
                <div className="relative mt-3 aspect-square overflow-hidden rounded-card-sm bg-bg-subtle">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
                  <img
                    src={p.dataUrl}
                    alt={`Your photo: ${s.title}`}
                    className="size-full object-cover transition-transform"
                    style={{ transform: `scale(${p.zoom})` }}
                  />
                </div>
                <label className="mt-3 flex items-center gap-3 px-1 text-sm text-text-secondary">
                  <span className="label-mono w-12">Crop</span>
                  <input
                    type="range"
                    min={1}
                    max={2.5}
                    step={0.1}
                    value={p.zoom}
                    onChange={(e) => draftStore.setPhoto(s.id, { ...p, zoom: Number(e.target.value) })}
                    className="flex-1 accent-brand-secondary"
                    aria-label={`Zoom ${s.title}`}
                  />
                  <span className="w-10 text-right font-mono text-xs">{p.zoom.toFixed(1)}×</span>
                </label>
              </li>
            );
          })}
          {photos.length < 4 && (
            <li>
              <Link
                href="/check/photos"
                className="grid h-full min-h-40 place-items-center rounded-card border-2 border-dashed border-text-tertiary/30 p-4 text-center text-sm text-text-secondary hover:border-brand-secondary hover:text-brand-secondary"
              >
                <span>
                  <Icon name="camera" size={24} className="mx-auto" />
                  <span className="mt-2 block">Add {4 - photos.length} more photo{photos.length === 3 ? "" : "s"} for a stronger check</span>
                </span>
              </Link>
            </li>
          )}
        </ul>

        <aside className="space-y-4">
          <div className="rounded-card bg-bg-surface p-5 shadow-soft">
            <p className="label-mono text-text-tertiary">Product</p>
            <p className="mt-1 font-display text-lg font-medium tracking-tight">{draft.productLabel ?? "Not picked"}</p>
            {!draft.productId && (
              <p className="mt-1 text-sm text-text-secondary">
                Without a product we have nothing to compare with, so the result will likely be Unverified.{" "}
                <Link href="/search" className="text-brand-secondary underline underline-offset-4">Find it</Link>
              </p>
            )}
          </div>

          <InputField
            label="Batch code (optional)"
            placeholder="e.g. KP24-0912"
            value={draft.batchCode}
            maxLength={40}
            autoCapitalize="characters"
            onChange={(e) => draftStore.update({ batchCode: e.target.value })}
            hint="Type it if it's hard to read in the photo. We'll check it against known batches."
            error={batchError}
          />

          {anyAccepted && (
            <Notice tone="warning" title="Some photos are unclear">
              We&apos;ll still run the check, but the result will be Inconclusive. Retaking them gives a real answer.
            </Notice>
          )}

          <Button size="lg" full disabled={!!batchError || photos.length === 0} onClick={() => router.push("/check/analysing")} icon={<Icon name="shield" size={20} />}>
            Check this product
          </Button>
          <ButtonLink href="/check/photos" variant="ghost" full>
            Retake photos
          </ButtonLink>
        </aside>
      </div>
    </Page>
  );
}
