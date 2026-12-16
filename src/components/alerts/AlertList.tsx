import Link from "next/link";
import { Notice } from "@/components/ui/Notice";
import { NIGERIAN_STATES } from "@/lib/data/nafdac-alerts";
import { checkHrefFor, isAlertFilter, listAlerts } from "@/lib/data/alerts";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { AlertCard } from "./AlertCard";

type Search = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

/** Reads the filters from the URL, then lists matching alerts with Newer/Older links. */
export async function AlertList({ searchParams, basePath }: { searchParams: Promise<Search>; basePath: string }) {
  const sp = await searchParams;
  const filterParam = one(sp.filter);
  const filter = isAlertFilter(filterParam) ? filterParam : "all";
  const stateParam = one(sp.state);
  const state = stateParam && (NIGERIAN_STATES as readonly string[]).includes(stateParam) ? stateParam : null;
  const page = Math.max(1, Math.min(200, Number(one(sp.page)) || 1));
  const pageSize = 12;

  if (!isSupabaseConfigured()) {
    return <Notice tone="neutral" title="Alerts aren't connected">This copy of TrueCheck has no database, so there are no alerts to show.</Notice>;
  }

  const { alerts, total } = await listAlerts({ filter, state, page, pageSize });
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const link = (p: number) => {
    const q = new URLSearchParams();
    if (filter !== "all") q.set("filter", filter);
    if (state) q.set("state", state);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  if (!alerts.length) {
    return (
      <Notice tone="neutral" title="No alerts match">
        {state ? `Nothing for ${state === "FCT" ? "FCT Abuja" : state} with this filter. Many NAFDAC notices don't name a state, so try All states.` : "Try another filter."}
      </Notice>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-5 text-text-secondary" aria-live="polite">
        {total.toLocaleString("en-NG")} alert{total === 1 ? "" : "s"}
        {pages > 1 && ` · page ${page} of ${pages}`}
      </p>
      {alerts.map((a) => (
        <AlertCard key={a.id} alert={a} checkHref={checkHrefFor(a)} />
      ))}
      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between pt-2">
          {page > 1 ? (
            <Link href={link(page - 1)} className="rounded-full bg-bg-surface px-4 py-2 text-sm leading-5 font-semibold text-text-primary shadow-elevation-1">
              ← Newer
            </Link>
          ) : (
            <span />
          )}
          {page < pages && (
            <Link href={link(page + 1)} className="rounded-full bg-bg-surface px-4 py-2 text-sm leading-5 font-semibold text-text-primary shadow-elevation-1">
              Older →
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}

export function AlertListSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading alerts">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-44 animate-pulse rounded-[24px] bg-bg-surface/70" />
      ))}
    </div>
  );
}
