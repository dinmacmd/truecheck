"use client";

import { Search, X } from "lucide-react";
import { useEffect, useId, useState } from "react";

export interface PickedProduct {
  id: string;
  name: string;
  brand: string;
  nrn: string;
}

/** Search the NAFDAC Greenbook snapshot by name or NAFDAC number. */
export function ProductPicker({ value, onChange, label = "Product" }: { value: PickedProduct | null; onChange: (p: PickedProduct | null) => void; label?: string }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PickedProduct[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const id = useId();

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setState("loading");
      try {
        const res = await fetch(`/api/products/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error();
        setResults((await res.json()).products ?? []);
        setState("idle");
      } catch {
        if (!ctrl.signal.aborted) setState("error");
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  if (value) {
    return (
      <div className="flex flex-col gap-1.5">
        <p className="text-sm leading-5 font-medium text-text-primary">{label}</p>
        <div className="flex items-center gap-3 rounded-xl border border-border-strong bg-bg-surface px-3.5 py-2.5">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm leading-5 font-semibold text-text-primary">{value.name}</span>
            <span className="truncate text-xs leading-4 text-text-secondary">
              {value.brand} · NAFDAC {value.nrn}
            </span>
          </span>
          <button type="button" onClick={() => onChange(null)} aria-label="Choose a different product" className="grid size-8 place-items-center rounded-full hover:bg-bg-subtle">
            <X size={16} aria-hidden />
          </button>
        </div>
      </div>
    );
  }

  const term = q.trim();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm leading-5 font-medium text-text-primary">
        {label}
      </label>
      <div className="flex h-12 items-center gap-2 rounded-xl border border-border-strong bg-bg-surface px-3.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand-secondary">
        <Search size={16} aria-hidden className="text-text-tertiary" />
        <input
          id={id}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Name or NAFDAC number"
          autoComplete="off"
          aria-describedby={`${id}-help`}
          className="min-w-0 flex-1 bg-transparent text-base leading-6 outline-none placeholder:text-text-tertiary"
        />
      </div>
      <p id={`${id}-help`} className="text-xs leading-4 text-text-secondary" aria-live="polite">
        {term.length < 2
          ? "Searches products registered with NAFDAC."
          : state === "loading"
            ? "Searching…"
            : state === "error"
              ? "Search isn't working just now."
              : results.length
                ? `${results.length} found`
                : "Nothing registered matches. You can still type the name below."}
      </p>
      {term.length >= 2 && results.length > 0 && (
        <ul className="flex max-h-64 flex-col overflow-auto rounded-xl border border-border-default bg-bg-surface">
          {results.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onChange(p)} className="flex w-full flex-col px-3.5 py-2.5 text-left hover:bg-bg-subtle">
                <span className="text-sm leading-5 font-medium text-text-primary">{p.name}</span>
                <span className="text-xs leading-4 text-text-secondary">
                  {p.brand} · NAFDAC {p.nrn}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
