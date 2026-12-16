"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { NIGERIAN_STATES } from "@/lib/data/nafdac-alerts";

const FILTERS = [
  ["all", "All"],
  ["recalls", "Recalls"],
  ["fakes", "Fakes"],
  ["warnings", "Other warnings"],
] as const;

/** Kind chips (links) and a state picker. Filters live in the URL so results can be shared. */
export function AlertFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const active = params.get("filter") ?? "all";
  const state = params.get("state") ?? "";

  const hrefWith = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    const q = next.toString();
    return q ? `${pathname}?${q}` : pathname;
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {FILTERS.map(([id, label]) => (
        <Link
          key={id}
          href={hrefWith({ filter: id === "all" ? null : id })}
          aria-current={active === id ? "true" : undefined}
          className={`inline-flex h-10 items-center rounded-full px-4 text-sm leading-5 font-medium ${
            active === id ? "bg-bg-inverse text-white" : "bg-bg-subtle text-text-primary hover:bg-border-default"
          }`}
        >
          {label}
        </Link>
      ))}
      <label className="sr-only" htmlFor="alert-state">
        State
      </label>
      <select
        id="alert-state"
        value={state}
        onChange={(e) => router.push(hrefWith({ state: e.target.value || null }))}
        className="h-10 rounded-full border-0 bg-bg-subtle px-4 text-sm leading-5 font-medium text-text-primary"
      >
        <option value="">All states</option>
        {NIGERIAN_STATES.map((s) => (
          <option key={s} value={s}>
            {s === "FCT" ? "FCT Abuja" : s}
          </option>
        ))}
      </select>
    </div>
  );
}
