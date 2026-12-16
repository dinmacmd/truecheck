"use client";

import { ArrowLeft, ArrowRight, Check, Images } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useState, useSyncExternalStore } from "react";
import { PhotoPicker, photoFile, type PickedPhoto } from "@/components/forms/PhotoPicker";
import { ProductPicker, type PickedProduct } from "@/components/forms/ProductPicker";
import { buttonClasses } from "@/components/ui/Button";
import { FormMessage, SelectField, TextAreaField } from "@/components/ui/Fields";
import { InputField } from "@/components/ui/InputField";
import { draftStore } from "@/lib/check-flow/store";
import { NIGERIAN_STATES } from "@/lib/data/nafdac-alerts";
import { REPORT_KINDS, type ReportKind } from "@/lib/data/reports";
import { createReport, type ReportState } from "../actions";

const STEPS = ["What happened", "Photos", "Where you bought it", "Review and send"] as const;
const STEP_OF: Record<string, number> = {
  product: 0,
  kinds: 0,
  description: 0,
  hurt: 0,
  photos: 1,
  store_name: 2,
  store_area: 2,
  state: 2,
  bought_on: 2,
  batch_code: 2,
  nafdac_number: 2,
};
const SLOT_LABEL: Record<string, string> = { front: "Front", batch_code: "Batch code", seal: "Seal", barcode: "Barcode" };

function useCheckPhotos(checkId: string | null): PickedPhoto[] {
  const draft = useSyncExternalStore(draftStore.subscribe, draftStore.get, () => null);
  // Only the photos sent for this very check, which are still in this browser tab.
  if (!checkId || !draft || draft.lastCheckId !== checkId) return [];
  return Object.entries(draft.photos).flatMap(([slot, p]) => (p ? [{ id: `check-${slot}`, dataUrl: p.dataUrl, label: SLOT_LABEL[slot] ?? slot }] : []));
}

export function ReportForm({
  initialProduct,
  checkId,
  initialBatch,
  defaultState,
}: {
  initialProduct: PickedProduct | null;
  checkId: string | null;
  initialBatch: string;
  defaultState: string;
}) {
  const [state, action, pending] = useActionState<ReportState, FormData>(createReport, null);
  const [step, setStep] = useState(0);
  const [product, setProduct] = useState<PickedProduct | null>(initialProduct);
  const [unlisted, setUnlisted] = useState(false);
  const [productName, setProductName] = useState("");
  const [kinds, setKinds] = useState<ReportKind[]>([]);
  const [description, setDescription] = useState("");
  const [hurt, setHurt] = useState<"yes" | "no" | "unsure">("no");
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [where, setWhere] = useState({ store_name: "", store_area: "", state: defaultState, bought_on: "", batch_code: initialBatch, nafdac_number: "" });
  const [local, setLocal] = useState<Record<string, string>>({});
  const checkPhotos = useCheckPhotos(checkId);
  const unusedCheckPhotos = checkPhotos.filter((p) => !photos.some((x) => x.id === p.id));

  // Server errors win over local ones; jump back to the first step that has one.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    const keys = Object.keys(state?.errors ?? {});
    if (keys.length) setStep(Math.min(...keys.map((k) => STEP_OF[k] ?? 3)));
  }
  const errors = { ...local, ...(state?.errors ?? {}) };

  function validate(s: number): boolean {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (!product && !(unlisted && productName.trim())) e.product = unlisted ? "Type the product's name as printed on the pack" : "Choose the product, or say you can't find it";
      if (!kinds.length) e.kinds = "Choose at least one";
      if (description.trim().length < 10) e.description = "Tell us a little more (10 characters or more)";
    }
    setLocal(e);
    return Object.keys(e).length === 0;
  }

  function go(to: number) {
    if (to > step && !validate(step)) return;
    setStep(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submit() {
    if (!validate(0)) return setStep(0);
    const fd = new FormData();
    kinds.forEach((k) => fd.append("kinds", k));
    fd.set("description", description);
    fd.set("hurt", hurt);
    if (product) fd.set("product_id", product.id);
    else fd.set("product_name", productName);
    if (checkId) fd.set("check_id", checkId);
    for (const [k, v] of Object.entries(where)) fd.set(k, v);
    photos.forEach((p, i) => fd.append("photos", photoFile(p, `photo-${i + 1}`)));
    startTransition(() => action(fd));
  }

  const setW = (k: keyof typeof where) => (e: { target: { value: string } }) => setWhere((w) => ({ ...w, [k]: e.target.value }));
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
      <ol className="flex gap-2 overflow-x-auto lg:flex-col" aria-label="Steps">
        {STEPS.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined} className="flex shrink-0 items-center gap-2.5 text-sm leading-5">
            <span
              className={`grid size-7 place-items-center rounded-full text-xs font-semibold ${
                i < step ? "bg-verified text-white" : i === step ? "bg-brand-primary text-white" : "bg-bg-subtle text-text-secondary"
              }`}
            >
              {i < step ? <Check size={14} aria-hidden /> : i + 1}
            </span>
            <span className={i === step ? "font-semibold text-text-primary" : "text-text-secondary max-lg:sr-only"}>{label}</span>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-5 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-7">
        <p className="label-mono text-text-secondary">
          Step {step + 1} of 4 · {STEPS[step]}
        </p>
        {state && !state.ok && state.message && <FormMessage state={state} />}

        {step === 0 && (
          <>
            {unlisted ? (
              <div className="flex flex-col gap-2">
                <InputField
                  label="Product name"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  maxLength={160}
                  hint="As printed on the pack, with the size, e.g. “Glow serum 30 ml”"
                  error={errors.product}
                />
                <button type="button" onClick={() => setUnlisted(false)} className="self-start text-sm leading-5 font-semibold text-text-brand hover:underline">
                  Search registered products instead
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <ProductPicker value={product} onChange={setProduct} label="What are you reporting?" />
                {errors.product && <p className="text-xs leading-4 text-danger-fg">{errors.product}</p>}
                {!product && (
                  <button type="button" onClick={() => setUnlisted(true)} className="self-start text-sm leading-5 font-semibold text-text-brand hover:underline">
                    I can&apos;t find it: it may not be registered
                  </button>
                )}
              </div>
            )}

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm leading-5 font-medium text-text-primary">What made you suspicious? Choose all that apply.</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(Object.keys(REPORT_KINDS) as ReportKind[]).map((k) => (
                  <label key={k} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border-default p-3.5 has-checked:border-brand-primary has-checked:bg-brand-tint">
                    <input
                      type="checkbox"
                      checked={kinds.includes(k)}
                      onChange={(e) => setKinds((ks) => (e.target.checked ? [...ks, k] : ks.filter((x) => x !== k)))}
                      className="mt-0.5 size-4 accent-brand-primary"
                    />
                    <span className="flex flex-col">
                      <span className="text-sm leading-5 font-semibold text-text-primary">{REPORT_KINDS[k].label}</span>
                      <span className="text-xs leading-4 text-text-secondary">{REPORT_KINDS[k].hint}</span>
                    </span>
                  </label>
                ))}
              </div>
              {errors.kinds && <p className="text-xs leading-4 text-danger-fg">{errors.kinds}</p>}
            </fieldset>

            <TextAreaField
              label="What did you notice?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1800}
              hint="For example: “The writing on the box is thicker than on the one I bought before.”"
              error={errors.description}
            />

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm leading-5 font-medium text-text-primary">Did anyone get hurt or unwell?</legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["no", "No"],
                    ["yes", "Yes"],
                    ["unsure", "Not sure"],
                  ] as const
                ).map(([v, l]) => (
                  <label key={v} className="flex cursor-pointer items-center gap-2 rounded-full border border-border-default px-4 py-2 text-sm leading-5 has-checked:border-brand-primary has-checked:bg-brand-tint">
                    <input type="radio" name="hurt" checked={hurt === v} onChange={() => setHurt(v)} className="accent-brand-primary" />
                    {l}
                  </label>
                ))}
              </div>
              {hurt === "yes" && (
                <p className="rounded-xl bg-danger-bg px-3.5 py-2.5 text-sm leading-5 text-danger-fg">
                  If someone is unwell now, stop using the product and see a doctor or pharmacist. NAFDAC also takes reports of side effects directly.
                </p>
              )}
            </fieldset>
          </>
        )}

        {step === 1 && (
          <>
            <h2 className="text-2xl leading-8 tracking-[-0.8px] text-text-primary">Add photos</h2>
            <p className="text-sm leading-5 text-text-secondary">
              Photos help the moderator most: the front of the pack, the batch code, the seal, and the receipt or stall if you have them. They&apos;re kept
              privately and never shown in public alerts.
            </p>
            {unusedCheckPhotos.length > 0 && (
              <button
                type="button"
                onClick={() => setPhotos((p) => [...p, ...unusedCheckPhotos].slice(0, 6))}
                className="flex items-center gap-3 rounded-2xl border border-dashed border-brand-secondary bg-brand-tint px-4 py-3 text-left text-sm leading-5 text-text-primary"
              >
                <Images size={20} aria-hidden className="shrink-0 text-text-brand" />
                <span>
                  <span className="font-semibold">Add the {unusedCheckPhotos.length} photos from your check.</span> They&apos;re still on this phone.
                </span>
              </button>
            )}
            <PhotoPicker photos={photos} onChange={setPhotos} max={6} label="Photos (optional)" hint="Up to 6. You can send a report without photos, but it's harder to confirm." />
            {errors.photos && <p className="text-xs leading-4 text-danger-fg">{errors.photos}</p>}
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="text-2xl leading-8 tracking-[-0.8px] text-text-primary">Where did you buy it?</h2>
            <p className="text-sm leading-5 text-text-secondary">This helps moderators spot patterns. Store names and areas are never shown publicly.</p>
            <div className="grid gap-4 md:grid-cols-2">
              <InputField label="Shop or seller (optional)" value={where.store_name} onChange={setW("store_name")} maxLength={120} error={errors.store_name} />
              <InputField label="Market, street or area (optional)" value={where.store_area} onChange={setW("store_area")} maxLength={120} error={errors.store_area} />
              <SelectField label="State (optional)" value={where.state} onChange={setW("state")} error={errors.state}>
                <option value="">Not sure</option>
                {NIGERIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s === "FCT" ? "FCT Abuja" : s}
                  </option>
                ))}
              </SelectField>
              <InputField label="When you bought it (optional)" type="date" max={today} value={where.bought_on} onChange={setW("bought_on")} error={errors.bought_on} />
              <InputField
                label="Batch or lot code (optional)"
                value={where.batch_code}
                onChange={setW("batch_code")}
                maxLength={40}
                hint="Printed near the expiry date"
                error={errors.batch_code}
                className="[&_input]:font-mono"
              />
              {!product && (
                <InputField label="NAFDAC number on the pack (optional)" value={where.nafdac_number} onChange={setW("nafdac_number")} maxLength={30} error={errors.nafdac_number} />
              )}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="text-2xl leading-8 tracking-[-0.8px] text-text-primary">Check and send your report</h2>
            <dl className="flex flex-col divide-y divide-border-default rounded-2xl border border-border-default">
              {(
                [
                  ["Product", product ? `${product.name} · NAFDAC ${product.nrn}` : `${productName} (not found in the register)`, 0],
                  ["What happened", `${kinds.map((k) => REPORT_KINDS[k].label).join(", ")}. “${description.trim().slice(0, 140)}${description.trim().length > 140 ? "…" : ""}”`, 0],
                  ["Anyone hurt", hurt === "yes" ? "Yes" : hurt === "no" ? "No" : "Not sure", 0],
                  ["Photos", photos.length ? `${photos.length} photo${photos.length === 1 ? "" : "s"}` : "None", 1],
                  ["Where", [where.store_name, where.store_area, where.state, where.bought_on].filter(Boolean).join(" · ") || "Not given", 2],
                  ["Batch", where.batch_code || "Not given", 2],
                ] as const
              ).map(([k, v, s]) => (
                <div key={k} className="flex items-start gap-3 px-4 py-3">
                  <dt className="w-28 shrink-0 text-sm leading-5 text-text-secondary">{k}</dt>
                  <dd className="min-w-0 flex-1 text-sm leading-5 break-words text-text-primary">{v}</dd>
                  <button type="button" onClick={() => setStep(s)} className="text-sm leading-5 font-semibold text-text-brand hover:underline">
                    Edit<span className="sr-only"> {k}</span>
                  </button>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-2 rounded-2xl bg-bg-subtle p-4 text-sm leading-5 text-text-primary">
              <p className="font-semibold">What happens next</p>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-text-secondary">
                <li>A moderator reads your report, usually within 3 working days.</li>
                <li>If it&apos;s approved and the manufacturer uses TrueCheck, they see it, without your name or contact details.</li>
                <li>When 3 approved reports name the same batch, we publish an alert. Your details are never in it.</li>
              </ul>
            </div>
          </>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-5">
          {step > 0 ? (
            <button type="button" onClick={() => go(step - 1)} className={buttonClasses({ variant: "ghost" })}>
              <ArrowLeft size={16} aria-hidden /> Back
            </button>
          ) : (
            <Link href={checkId ? `/result/${checkId}` : "/reports"} className={buttonClasses({ variant: "ghost" })}>
              Cancel
            </Link>
          )}
          {step < 3 ? (
            <button type="button" onClick={() => go(step + 1)} className={buttonClasses({ size: "lg" })}>
              Continue <ArrowRight size={16} aria-hidden />
            </button>
          ) : (
            <button type="button" onClick={submit} disabled={pending} aria-busy={pending || undefined} className={buttonClasses({ size: "lg" })}>
              {pending ? "Sending…" : "Send report"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
