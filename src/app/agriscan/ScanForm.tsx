"use client";

import { ScanSearch } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { PhotoPicker, photoFile, type PickedPhoto } from "@/components/forms/PhotoPicker";
import { buttonClasses } from "@/components/ui/Button";
import { FormMessage } from "@/components/ui/Fields";
import { CROPS, type Crop } from "@/lib/domain/agriscan";
import { submitScan, type ScanState } from "./actions";

export function ScanForm({ signedIn }: { signedIn: boolean }) {
  const [crop, setCrop] = useState<Crop | null>(null);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [state, action, pending] = useActionState<ScanState, FormData>(submitScan, null);
  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 flex flex-col">
          <span className="text-lg leading-6 font-semibold text-text-primary">Which crop is it?</span>
          <span className="text-sm leading-5 text-text-secondary">AgriScan works best on these six crops for now.</span>
        </legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {CROPS.map((c) => (
            <label key={c} className="flex cursor-pointer items-center justify-center rounded-2xl border-2 border-border-default bg-bg-surface px-3 py-3 text-sm leading-5 font-semibold text-text-primary has-checked:border-brand-primary has-checked:bg-brand-tint has-focus-visible:outline-3 has-focus-visible:outline-brand-secondary">
              <input type="radio" name="crop" value={c} checked={crop === c} onChange={() => setCrop(c)} className="sr-only" />
              {c}
            </label>
          ))}
        </div>
        {state?.errors?.crop && <p className="text-xs leading-4 text-danger-fg">{state.errors.crop}</p>}
      </fieldset>

      <PhotoPicker
        photos={photos}
        onChange={setPhotos}
        max={3}
        label="Photos of the sick leaf"
        hint="One leaf filling most of the photo, in daylight out of direct sun. Add the underside and the whole plant if you can."
      />
      {state?.errors?.photos && <p className="text-xs leading-4 text-danger-fg">{state.errors.photos}</p>}
      <FormMessage state={state?.message ? state : null} />

      <div className="flex flex-col gap-2">
        <button
          type="button"
          disabled={pending}
          aria-busy={pending || undefined}
          onClick={() => {
            const fd = new FormData();
            if (crop) fd.set("crop", crop);
            photos.forEach((p, i) => fd.append("photos", photoFile(p, `leaf-${i + 1}`)));
            startTransition(() => action(fd));
          }}
          className={`${buttonClasses({ size: "lg" })} self-start`}
        >
          <ScanSearch size={16} aria-hidden />
          {pending ? "Looking at the leaf… (up to a minute)" : "Look at my crop"}
        </button>
        <p className="text-xs leading-4 text-text-secondary">
          {signedIn
            ? "Your photos are kept privately with the result, so you can send them to an expert. Delete them any time by deleting your account."
            : "You're not signed in, so we don't keep your photos: only the result is saved, at a private link."}
        </p>
      </div>
    </div>
  );
}
