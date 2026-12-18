"use client";

import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import type { CapturedPhoto } from "@/lib/check-flow/store";
import { originalPhotos } from "@/lib/check-flow/originals";
import { loadImage, measureQuality, renderJpeg } from "@/lib/photo/quality";
import { FigmaIcon } from "./FigmaIcon";

/* Figma: photo tiles on C-D03 · Guided photos (61:445 photo, 61:487 flagged, 61:529 drop zone, 61:544 skipped) */

interface Props {
  title: string;
  hint: string;
  required?: boolean;
  photo: CapturedPhoto | undefined;
  skipped?: boolean;
  onSkip?: (skipped: boolean) => void;
  onChange: (photo: CapturedPhoto | null) => void;
  /**
   * Called before the camera opens (used for the camera primer). Return false to hold;
   * call proceed() later, from a user gesture, to open the picker.
   */
  beforeOpen?: (proceed: () => void) => boolean;
}

export function CaptureSlot({ title, hint, required, photo, skipped = false, onSkip, onChange, beforeOpen }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const headingId = useId();

  const open = () => {
    const proceed = () => inputRef.current?.click();
    if (beforeOpen && !beforeOpen(proceed)) return;
    proceed();
  };

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const heic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
    if (!file.type.startsWith("image/") && !heic) {
      setError("That file isn't a photo.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // The browser applies the EXIF rotation when it decodes the photo, so everything below is upright.
      const img = await loadImage(file);
      const quality = measureQuality(img);
      // Keep the full-resolution original in memory: the NAFDAC number and barcode are read from it.
      const id = originalPhotos.add(file);
      onChange({ id, dataUrl: renderJpeg(img), quality, acceptedAnyway: false, zoom: 1 });
      onSkip?.(false);
    } catch {
      setError(
        heic
          ? "This browser can't open HEIC photos (the iPhone format). Take the photo here instead, or use Safari on the iPhone, which converts it."
          : "We couldn't read that photo. Try taking it again.",
      );
    } finally {
      setBusy(false);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  }

  const flagged = !!photo && !photo.quality.ok && !photo.acceptedAnyway;
  const problem = photo && !photo.quality.ok ? (photo.quality.isDark ? "Too dark" : "Looks blurry") : null;

  let action: ReactNode = null;
  if (photo) action = <TileAction icon="retake" label="Retake" onClick={open} />;
  else if (skipped) action = <TileAction icon="plus-16" label="Add" onClick={() => { onSkip?.(false); open(); }} />;
  else if (!required) action = <TileAction label="Skip" onClick={() => onSkip?.(true)} />;
  else action = <span className="px-3 text-xs leading-4 text-text-tertiary">Required</span>;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      {photo ? (
        <div className="relative h-[170px] overflow-hidden rounded-[14px] bg-bg-inverse">
          {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
          <img src={photo.dataUrl} alt={`Your photo: ${title}`} className="size-full object-cover" />
          <span
            className={`absolute top-2 left-2 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-4 font-medium ${
              problem ? "bg-suspicious-bg text-suspicious" : "bg-verified-bg text-verified"
            }`}
          >
            <FigmaIcon name={problem ? "dot-suspicious" : "dot-verified"} size={6} />
            {problem ? (photo.acceptedAnyway ? `${problem} · kept` : problem) : "Sharp and well lit"}
          </span>
        </div>
      ) : skipped ? (
        <div className="flex h-[170px] flex-col items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-dashed border-border-strong bg-bg-subtle">
          <FigmaIcon name="minus-22" size={22} />
          <p className="text-sm leading-5 font-semibold text-text-secondary">Skipped</p>
          <p className="text-xs leading-4 text-text-secondary">You can add it later</p>
        </div>
      ) : (
        <button
          type="button"
          onClick={open}
          disabled={busy}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex h-[170px] flex-col items-center justify-center gap-1.5 rounded-[14px] border-2 border-dashed border-brand-secondary px-4 text-center transition ${
            dragging ? "bg-brand-accent/40" : "bg-brand-tint hover:bg-brand-tint/70"
          }`}
        >
          <FigmaIcon name="upload-22" size={22} />
          <span className="text-sm leading-5 font-semibold text-text-brand">{busy ? "Checking photo…" : "Drop a photo or browse"}</span>
          <span className="text-xs leading-4 text-text-secondary">{hint}</span>
        </button>
      )}

      <div className="flex min-h-8 items-center justify-between gap-2">
        <h3 id={headingId} className="font-sans text-sm leading-5 font-semibold tracking-normal text-text-primary">
          {title}
        </h3>
        {action}
      </div>

      {flagged && (
        <p role="alert" className="text-xs leading-4 text-suspicious">
          {photo.quality.isDark
            ? "Move somewhere brighter or turn on a light, then retake it, or "
            : "Hold the phone steady and tap to focus on the text, then retake it, or "}
          <button type="button" onClick={() => onChange({ ...photo, acceptedAnyway: true })} className="font-medium underline underline-offset-2">
            keep this photo anyway
          </button>
          .
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs leading-4 text-danger-fg">
          {error}
        </p>
      )}

      {/* No `capture`: phones offer "Take photo" or "Photo library"; desktops get a file picker. */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          void handleFile(file);
        }}
      />
    </section>
  );
}

/** Figma: Button, Tertiary, Size S (8:163). */
function TileAction({ icon, label, onClick }: { icon?: "retake" | "plus-16"; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex h-8 items-center gap-2 rounded-full px-3 text-sm leading-5 font-medium text-text-brand hover:bg-bg-subtle">
      {icon && <FigmaIcon name={icon} size={16} />}
      {label}
    </button>
  );
}
