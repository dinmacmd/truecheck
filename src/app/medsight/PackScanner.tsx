"use client";

import { ScanText } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { PhotoPicker, photoFile, type PickedPhoto } from "@/components/forms/PhotoPicker";
import { buttonClasses } from "@/components/ui/Button";
import { FormMessage } from "@/components/ui/Fields";
import { readPack, type PackState } from "./actions";

export function PackScanner() {
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [state, action, pending] = useActionState<PackState, FormData>(readPack, null);
  return (
    <div className="flex flex-col gap-4">
      <PhotoPicker
        photos={photos}
        onChange={setPhotos}
        max={3}
        label="Photo of the pack"
        hint="Get the NAFDAC number, batch and expiry date in shot. Two photos are fine if they're on different sides."
      />
      <FormMessage state={state} />
      <button
        type="button"
        disabled={!photos.length || pending}
        aria-busy={pending || undefined}
        onClick={() => {
          const fd = new FormData();
          photos.forEach((p, i) => fd.append("photos", photoFile(p, `pack-${i + 1}`)));
          startTransition(() => action(fd));
        }}
        className={`${buttonClasses({ size: "lg" })} self-start`}
      >
        <ScanText size={16} aria-hidden />
        {pending ? "Reading the pack…" : "Read the pack"}
      </button>
      <p className="text-xs leading-4 text-text-secondary">We only read the printed text, then discard the photos. You&apos;ll check what we read before we look anything up.</p>
    </div>
  );
}
