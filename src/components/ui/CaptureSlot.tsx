"use client";

import { useId, useRef, useState } from "react";
import type { CapturedPhoto } from "@/lib/check-flow/store";
import { loadImage, measureQuality, renderJpeg } from "@/lib/photo/quality";
import { Button } from "./Button";
import { Icon } from "./Icon";

interface Props {
  index: number;
  title: string;
  hint: string;
  required?: boolean;
  photo: CapturedPhoto | undefined;
  onChange: (photo: CapturedPhoto | null) => void;
  /**
   * Called before the camera opens (used for the camera primer). Return false to hold;
   * call proceed() later, from a user gesture, to open the picker.
   */
  beforeOpen?: (proceed: () => void) => boolean;
}

export function CaptureSlot({ index, title, hint, required, photo, onChange, beforeOpen }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const headingId = useId();

  const open = (which: "camera" | "gallery") => {
    const proceed = () => (which === "camera" ? cameraRef : galleryRef).current?.click();
    if (beforeOpen && !beforeOpen(proceed)) return;
    proceed();
  };

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("That file isn't a photo.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const img = await loadImage(file);
      const quality = measureQuality(img);
      onChange({ dataUrl: renderJpeg(img), quality, acceptedAnyway: false, zoom: 1 });
    } catch {
      setError("We couldn't read that photo. Try taking it again.");
    } finally {
      setBusy(false);
    }
  }

  const flagged = photo && !photo.quality.ok && !photo.acceptedAnyway;

  return (
    <section aria-labelledby={headingId} className="flex flex-col rounded-card bg-bg-surface p-4 shadow-soft">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h3 id={headingId} className="text-base">
          <span className="label-mono mr-2 text-text-tertiary">{String(index).padStart(2, "0")}</span>
          {title}
        </h3>
        <span className="label-mono text-text-tertiary">{required ? "Required" : "Optional"}</span>
      </div>
      <p className="mt-1 px-1 text-sm text-text-secondary">{hint}</p>

      <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-card-sm bg-bg-subtle">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- local data URL preview
          <img src={photo.dataUrl} alt={`Your photo: ${title}`} className={`size-full object-cover ${flagged ? "opacity-60 blur-[1px]" : ""}`} />
        ) : (
          <button
            type="button"
            onClick={() => open("camera")}
            disabled={busy}
            className="grid size-full place-items-center text-text-tertiary transition hover:bg-brand-tint hover:text-brand-primary"
          >
            <span className="flex flex-col items-center gap-2">
              <Icon name="camera" size={32} />
              <span className="text-sm font-medium">{busy ? "Checking photo…" : "Take photo"}</span>
            </span>
          </button>
        )}
        {photo && photo.quality.ok && (
          <span className="label-mono absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-verified-bg px-2.5 py-1 text-verified">
            <Icon name="check" size={12} strokeWidth={2.6} /> Clear
          </span>
        )}
      </div>

      {flagged && (
        <div role="alert" className="mt-3 rounded-card-sm bg-suspicious-bg p-3 text-sm text-suspicious">
          <p className="font-medium">{photo.quality.isDark ? "This photo is too dark" : "This photo looks blurry"}</p>
          <p className="mt-0.5 opacity-90">
            {photo.quality.isDark
              ? "Move somewhere brighter or turn on a light, then retake it."
              : "Hold the phone steady, tap the screen to focus on the text, then retake it."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="md" variant="primary" onClick={() => open("camera")} icon={<Icon name="refresh" size={16} />}>
              Retake
            </Button>
            <Button size="md" variant="ghost" onClick={() => onChange({ ...photo, acceptedAnyway: true })}>
              Use anyway
            </Button>
          </div>
        </div>
      )}

      {photo && !flagged && (
        <div className="mt-3 flex gap-2">
          <Button variant="secondary" onClick={() => open("camera")} icon={<Icon name="refresh" size={16} />}>
            Retake
          </Button>
          <Button variant="ghost" onClick={() => onChange(null)}>
            Remove
          </Button>
        </div>
      )}
      {!photo && (
        <button type="button" onClick={() => open("gallery")} className="mt-3 self-start px-1 text-sm text-text-secondary underline underline-offset-4 hover:text-text-primary">
          Choose from gallery instead
        </button>
      )}
      {error && <p role="alert" className="mt-2 px-1 text-sm text-danger">{error}</p>}

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} onChange={handleFile} aria-hidden="true" />
      <input ref={galleryRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={handleFile} aria-hidden="true" />
    </section>
  );
}
