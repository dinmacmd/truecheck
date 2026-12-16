"use client";

import { ImageUp, Loader2, Plus } from "lucide-react";
import { startTransition, useActionState, useRef } from "react";
import { FormMessage, TextAreaField } from "@/components/ui/Fields";
import { InputField } from "@/components/ui/InputField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { loadImage, renderJpeg } from "@/lib/photo/quality";
import { claimProduct, updateProductDetails, uploadReference, type ProductState } from "./actions";

export function ClaimButton({ productId }: { productId: string }) {
  const [state, action] = useActionState<ProductState, FormData>(claimProduct, null);
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="product_id" value={productId} />
      <SubmitButton size="md" variant="secondary" icon={<Plus size={16} aria-hidden />} pendingLabel="Adding…">
        Add
      </SubmitButton>
      {state && !state.ok && <p className="max-w-xs text-right text-xs leading-4 text-danger-fg">{state.message}</p>}
    </form>
  );
}

export function DetailsForm({ productId, barcode, notes }: { productId: string; barcode: string; notes: string }) {
  const [state, action] = useActionState<ProductState, FormData>(updateProductDetails, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="product_id" value={productId} />
      <InputField label="Barcode (GTIN)" name="barcode" defaultValue={barcode} inputMode="numeric" maxLength={20} error={state?.errors?.barcode} hint="All the digits under the barcode. Lets shoppers find this product by scanning." className="[&_input]:font-mono" />
      <TextAreaField
        label="Packaging notes"
        name="packaging_notes"
        defaultValue={notes}
        maxLength={600}
        rows={3}
        hint="Details that help tell a genuine pack apart, e.g. “Batch code is laser-etched, never printed in ink.” Shown to the photo comparison."
      />
      <div className="flex flex-wrap items-center justify-end gap-3">
        <FormMessage state={state?.message ? state : null} />
        <SubmitButton size="md" pendingLabel="Saving…">
          Save details
        </SubmitButton>
      </div>
    </form>
  );
}

/** One side of the pack. The photo is downscaled on this device, then uploaded straight away. */
export function ReferenceUpload({ productId, slot, label, hasPhoto }: { productId: string; slot: string; label: string; hasPhoto: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [state, action, pending] = useActionState<ProductState, FormData>(uploadReference, null);
  async function picked(file: File | undefined) {
    if (!file) return;
    const img = await loadImage(file);
    const dataUrl = renderJpeg(img, undefined, 1600, 0.88);
    const bin = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const fd = new FormData();
    fd.set("product_id", productId);
    fd.set("slot", slot);
    fd.set("photo", new File([bytes], `${slot}.jpg`, { type: "image/jpeg" }));
    startTransition(() => action(fd));
    if (input.current) input.current.value = "";
  }
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => input.current?.click()}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-default bg-bg-surface px-3 text-sm leading-5 font-semibold text-text-primary hover:bg-bg-subtle disabled:opacity-60"
      >
        {pending ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <ImageUp size={14} aria-hidden />}
        {pending ? "Uploading…" : hasPhoto ? "Replace" : "Add photo"}
        <span className="sr-only"> for {label}</span>
      </button>
      <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => picked(e.target.files?.[0])} />
      {state && !state.ok && <p className="text-xs leading-4 text-danger-fg">{state.message}</p>}
    </div>
  );
}
