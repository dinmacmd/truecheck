"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { FigmaIcon, type FigmaIconName } from "@/components/ui/FigmaIcon";
import { draftStore } from "@/lib/check-flow/store";
import type { Product } from "@/lib/data/types";

/* Figma: C-D02 · Start a check — category & method (59:295) */

type Category = "skincare" | "medicine" | "food" | "electronics" | "fashion" | "crop" | "agro" | "other";
type Method = "photos" | "barcode" | "search" | "receipt";

const CATEGORIES: { id: Category; label: string; icon: FigmaIconName; note?: string; disabled?: boolean }[] = [
  { id: "skincare", label: "Skincare & cosmetics", icon: "logo-mark" },
  // Medicines are also checked against the NAFDAC register (Greenbook snapshot), from the number on the pack.
  // Medicines go to MedSight: the NAFDAC register, expiry and recall check.
  { id: "medicine", label: "Medicine", icon: "pill-18", note: "Opens MedSight" },
  { id: "food", label: "Food & drinks", icon: "package" },
  { id: "electronics", label: "Electronics", icon: "smartphone" },
  { id: "fashion", label: "Fashion & accessories", icon: "layers" },
  // A packaging check doesn't apply to crops: this opens AgriScan instead.
  { id: "crop", label: "Crop or plant", icon: "sprout-18", note: "Opens AgriScan" },
  { id: "agro", label: "Fertiliser or agro-input", icon: "package" },
  { id: "other", label: "Something else", icon: "help-circle" },
];

const METHODS: { id: Method; label: string; note: string; icon: FigmaIconName; cta: string; recommended?: boolean; disabled?: boolean }[] = [
  { id: "photos", label: "Take or upload photos", note: "Best results. No barcode needed.", icon: "camera-18", cta: "Continue to photos", recommended: true },
  { id: "barcode", label: "Scan a barcode or QR", note: "Quick lookup, then 2 photos", icon: "barcode-18", cta: "Continue to scan" },
  { id: "search", label: "Search by name", note: "When it isn’t with you", icon: "search-18-dark", cta: "Continue to search" },
  { id: "receipt", label: "Add a receipt", note: "Optional. Helps reports.", icon: "file-text-18", cta: "", disabled: true }, // Phase 2
];

/** Greenbook product class → the tile to preselect. */
const fromRegistryCategory = (c: string): Category =>
  /drug|vaccine|herbal/i.test(c) ? "medicine" : "other";

export function StartCheckForm({ product, children }: { product: Pick<Product, "id" | "name" | "brand" | "category"> | null; children?: ReactNode }) {
  const router = useRouter();
  const [category, setCategory] = useState<Category>(product ? fromRegistryCategory(product.category) : "skincare");
  const [method, setMethod] = useState<Method>("photos");
  const current = METHODS.find((m) => m.id === method)!;
  const crop = category === "crop";
  const medicine = category === "medicine";

  function onContinue() {
    if (crop) {
      router.push("/agriscan");
    } else if (medicine) {
      router.push(product ? `/medsight?q=${encodeURIComponent(product.name)}` : "/medsight");
    } else if (method === "photos") {
      draftStore.reset(product?.id ?? null, product?.name ?? null);
      router.push("/check/photos");
    } else if (method === "barcode") {
      router.push("/scan");
    } else if (method === "search") {
      router.push("/search");
    }
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        onContinue();
      }}
    >
      {children}

      <section className="flex flex-col gap-[18px] rounded-[24px] bg-bg-surface p-5 shadow-elevation-1 md:p-7">
        <h2 id="category-label" className="text-2xl leading-[30px] tracking-[-0.7px] text-text-primary">What are you checking?</h2>
        <div role="radiogroup" aria-labelledby="category-label" className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(4,265px)]">
          {CATEGORIES.map((c) => (
            <Tile
              key={c.id}
              name="category"
              value={c.id}
              icon={c.icon}
              label={c.label}
              note={c.note}
              disabled={c.disabled}
              checked={category === c.id}
              onChange={() => setCategory(c.id)}
              badge={category === c.id ? <SelectedCheck /> : null}
            />
          ))}
        </div>
      </section>

      {crop ? (
        <section className="flex flex-col gap-2 rounded-[24px] bg-bg-surface p-5 shadow-elevation-1 md:p-7">
          <h2 className="text-2xl leading-[30px] tracking-[-0.7px] text-text-primary">AgriScan</h2>
          <p className="text-sm leading-5 text-text-secondary">
            Take photos of the affected leaves. AgriScan suggests what might be wrong and what to do next. It&apos;s a guide, not a diagnosis.
          </p>
        </section>
      ) : medicine ? (
        <section className="flex flex-col gap-2 rounded-[24px] bg-bg-surface p-5 shadow-elevation-1 md:p-7">
          <h2 className="text-2xl leading-[30px] tracking-[-0.7px] text-text-primary">MedSight</h2>
          <p className="text-sm leading-5 text-text-secondary">
            Type the name or NAFDAC number, or scan the pack. MedSight checks the NAFDAC register, the expiry date and recall alerts.
          </p>
        </section>
      ) : (
      <section className="flex flex-col gap-3 rounded-[24px] bg-bg-surface p-5 shadow-elevation-1 md:p-7">
        <h2 id="method-label" className="text-2xl leading-[30px] tracking-[-0.7px] text-text-primary">How do you want to check it?</h2>
        <div role="radiogroup" aria-labelledby="method-label" className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {METHODS.map((m) => (
            <Tile
              key={m.id}
              name="method"
              value={m.id}
              icon={m.icon}
              label={m.label}
              note={m.disabled ? "Coming soon" : m.note}
              disabled={m.disabled}
              checked={method === m.id}
              onChange={() => setMethod(m.id)}
              badge={
                m.recommended ? (
                  <span className="rounded-full bg-brand-accent px-2.5 py-1 text-xs leading-4 font-medium text-text-brand">Recommended</span>
                ) : null
              }
            />
          ))}
        </div>
      </section>
      )}

      <div className="flex justify-end gap-3">
        <Link href="/app" className={buttonClasses({ variant: "secondary", size: "lg" })}>
          Cancel
        </Link>
        <button type="submit" className={buttonClasses({ variant: "primary", size: "lg" })}>
          <FigmaIcon name="arrow-right-20-white" size={20} />
          {crop ? "Continue to AgriScan" : medicine ? "Continue to MedSight" : current.cta}
        </button>
      </div>
    </form>
  );
}

function SelectedCheck() {
  return (
    <span className="grid size-[22px] place-items-center rounded-full bg-brand-secondary">
      <FigmaIcon name="check-10" size={10} />
    </span>
  );
}

function Tile({
  name,
  value,
  icon,
  label,
  note,
  checked,
  disabled,
  onChange,
  badge,
}: {
  name: string;
  value: string;
  icon: FigmaIconName;
  label: string;
  note?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  badge?: ReactNode;
}) {
  return (
    <label
      className={`relative flex flex-col items-start gap-2.5 rounded-[18px] border-2 p-4 md:p-[18px] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-secondary ${
        checked ? "border-brand-secondary bg-brand-tint" : "border-transparent bg-bg-canvas"
      } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-border-strong"}`}
    >
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={onChange} className="sr-only" />
      <span className="flex w-full items-center justify-between">
        <span className={`grid size-10 place-items-center rounded-xl ${checked ? "bg-brand-primary text-brand-accent" : "bg-bg-surface text-text-brand"}`}>
          <FigmaIcon name={icon} size={18} tint />
        </span>
        {badge}
      </span>
      <span className="text-sm leading-5 font-semibold text-text-primary">{label}</span>
      {note && <span className="text-xs leading-4 text-text-secondary">{note}</span>}
    </label>
  );
}
