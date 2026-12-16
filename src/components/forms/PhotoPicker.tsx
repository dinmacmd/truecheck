"use client";

import { Camera, ImagePlus, Loader2, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { loadImage, renderJpeg } from "@/lib/photo/quality";

export interface PickedPhoto {
  id: string;
  /** Downscaled JPEG (max 1280 px), ready to upload. */
  dataUrl: string;
  label?: string;
}

/** Turns a downscaled data URL into a File for FormData. */
export function photoFile(p: PickedPhoto, name: string): File {
  const bin = atob(p.dataUrl.slice(p.dataUrl.indexOf(",") + 1));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], `${name}.jpg`, { type: "image/jpeg" });
}

/**
 * Take or choose photos. Each one is downscaled on the phone before upload, which keeps uploads small on
 * slow connections and strips the location data cameras add to photos.
 */
export function PhotoPicker({
  photos,
  onChange,
  max,
  label,
  hint,
}: {
  photos: PickedPhoto[];
  onChange: (next: PickedPhoto[]) => void;
  max: number;
  label: string;
  hint?: string;
}) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hintId = useId();

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    const room = max - photos.length;
    const picked: PickedPhoto[] = [];
    for (const f of Array.from(files).slice(0, room)) {
      try {
        const img = await loadImage(f);
        picked.push({ id: crypto.randomUUID(), dataUrl: renderJpeg(img) });
      } catch {
        setError("One of those files isn't a photo we can read. Try a JPG or PNG.");
      }
    }
    if (files.length > room) setError(`You can add up to ${max} photos.`);
    onChange([...photos, ...picked]);
    setBusy(false);
    if (camera.current) camera.current.value = "";
    if (gallery.current) gallery.current.value = "";
  }

  const full = photos.length >= max;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <p className="text-sm leading-5 font-medium text-text-primary">{label}</p>
        {hint && (
          <p id={hintId} className="text-xs leading-4 text-text-secondary">
            {hint}
          </p>
        )}
      </div>
      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.id} className="relative overflow-hidden rounded-xl bg-bg-subtle">
              {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
              <img src={p.dataUrl} alt={p.label ?? `Photo ${i + 1}`} className="aspect-square w-full object-cover" />
              {p.label && <span className="absolute bottom-1 left-1 rounded-full bg-bg-inverse/80 px-2 py-0.5 text-[10px] leading-3 font-medium text-white">{p.label}</span>}
              <button
                type="button"
                onClick={() => onChange(photos.filter((x) => x.id !== p.id))}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute top-1 right-1 grid size-7 place-items-center rounded-full bg-bg-inverse/80 text-white hover:bg-bg-inverse"
              >
                <X size={14} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={full || busy}
          onClick={() => camera.current?.click()}
          aria-describedby={hint ? hintId : undefined}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-primary px-4 text-sm leading-5 font-semibold text-white disabled:opacity-50"
        >
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Camera size={16} aria-hidden />}
          Take a photo
        </button>
        <button
          type="button"
          disabled={full || busy}
          onClick={() => gallery.current?.click()}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-border-default bg-bg-surface px-4 text-sm leading-5 font-semibold text-text-primary disabled:opacity-50"
        >
          <ImagePlus size={16} aria-hidden />
          Choose photos
        </button>
        <span className="self-center text-xs leading-4 text-text-secondary">
          {photos.length} of {max}
        </span>
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => add(e.target.files)} />
      <input ref={gallery} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => add(e.target.files)} />
      {error && (
        <p role="alert" className="text-xs leading-4 text-danger-fg">
          {error}
        </p>
      )}
    </div>
  );
}
