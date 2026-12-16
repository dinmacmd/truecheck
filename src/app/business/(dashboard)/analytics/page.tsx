import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BizCard, BizHeader, Skeleton, StatCard } from "@/components/business/BizUi";
import { DailyChart, type Day } from "@/components/business/DailyChart";
import { requireCompany } from "@/lib/auth";
import { companyProducts, since } from "@/lib/business";
import { REPORT_KINDS, type ReportKind } from "@/lib/data/reports";
import { OUTCOME_COPY } from "@/lib/domain/copy";
import type { Outcome } from "@/lib/domain/outcome";
import { formatDate, lagosDay, lastDays } from "@/lib/format";
import { adminClient } from "@/lib/supabase/server";

/* Figma: B-D07 · Analytics (39:520) */

export const metadata: Metadata = { title: "Analytics · TrueCheck for Business" };

const OUTCOMES: { outcome: Outcome; bar: string }[] = [
  { outcome: "verified", bar: "bg-verified" },
  { outcome: "suspicious", bar: "bg-suspicious" },
  { outcome: "confirmed_counterfeit", bar: "bg-danger" },
  { outcome: "unverified", bar: "bg-unverified" },
  { outcome: "inconclusive", bar: "bg-inconclusive" },
];

export default function AnalyticsPage() {
  return (
    <>
      <BizHeader title="Analytics">Consumer checks and reports about your products over the last 90 days.</BizHeader>
      <Suspense fallback={<Skeleton />}>
        <Analytics />
      </Suspense>
    </>
  );
}

async function Analytics() {
  const { company } = await requireCompany("/business/analytics", { verified: true });
  const products = await companyProducts(company.id);
  const ids = products.map((p) => p.id);
  const admin = adminClient();
  const [{ data: checks }, { data: reports }] = await Promise.all([
    ids.length ? admin.from("checks").select("product_id, outcome, created_at").in("product_id", ids).gte("created_at", since(91)).limit(100000) : Promise.resolve({ data: [] }),
    admin.from("reports").select("kind, state, created_at").eq("company_id", company.id).eq("status", "approved").gte("created_at", since(91)).limit(10000),
  ]);
  const all = (checks ?? []) as { product_id: string; outcome: Outcome; created_at: string }[];

  // Weekly columns: 13 weeks ending today.
  const days = lastDays(91);
  const weekOf = new Map(days.map((d, i) => [d, Math.floor(i / 7)]));
  const weeks: Day[] = Array.from({ length: 13 }, (_, w) => ({ date: days[w * 7], label: `w/c ${formatDate(days[w * 7], { year: false })}`, value: 0 }));
  const weekSus = new Array(13).fill(0);
  for (const c of all) {
    const w = weekOf.get(lagosDay(c.created_at));
    if (w === undefined) continue;
    weeks[w].value++;
    if (c.outcome === "suspicious" || c.outcome === "confirmed_counterfeit") weekSus[w]++;
  }
  weeks.forEach((w, i) => (w.note = weekSus[i] ? `${weekSus[i]} suspicious` : undefined));

  const outcomeCount = new Map<Outcome, number>();
  for (const c of all) outcomeCount.set(c.outcome, (outcomeCount.get(c.outcome) ?? 0) + 1);
  const perProduct = new Map<string, number>();
  for (const c of all) perProduct.set(c.product_id, (perProduct.get(c.product_id) ?? 0) + 1);
  const topProducts = products
    .map((p) => ({ ...p, n: perProduct.get(p.id) ?? 0 }))
    .filter((p) => p.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 8);
  const kindCount = new Map<string, number>();
  const stateCount = new Map<string, number>();
  for (const r of reports ?? []) {
    kindCount.set(r.kind, (kindCount.get(r.kind) ?? 0) + 1);
    if (r.state) stateCount.set(r.state, (stateCount.get(r.state) ?? 0) + 1);
  }
  const total = all.length;
  const sus = (outcomeCount.get("suspicious") ?? 0) + (outcomeCount.get("confirmed_counterfeit") ?? 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Checks (90 days)" value={total.toLocaleString("en-NG")} />
        <StatCard label="Suspicious or confirmed fake" value={total ? `${((sus / total) * 100).toFixed(1)}%` : "—"} note={`${sus.toLocaleString("en-NG")} checks`} tone={sus ? "warn" : "neutral"} />
        <StatCard label="Approved reports (90 days)" value={(reports ?? []).length.toLocaleString("en-NG")} />
      </div>

      <BizCard title="Checks per week">
        {total ? <DailyChart days={weeks} unit={["check", "checks"]} caption="Consumer checks of your products per week, last 13 weeks" /> : <p className="text-sm leading-5 text-text-secondary">No consumer checks of your products in the last 90 days.</p>}
      </BizCard>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <BizCard title="Results of checks">
          {total ? (
            <Bars rows={OUTCOMES.map((o) => ({ label: OUTCOME_COPY[o.outcome].label, n: outcomeCount.get(o.outcome) ?? 0, bar: o.bar }))} total={total} />
          ) : (
            <p className="text-sm leading-5 text-text-secondary">No checks yet.</p>
          )}
          <p className="text-xs leading-4 text-text-tertiary">Results are photo comparisons by AI against your reference photos, not proof.</p>
        </BizCard>
        <BizCard title="Most-checked products">
          {topProducts.length ? (
            <ul className="flex flex-col divide-y divide-border-default">
              {topProducts.map((p) => (
                <li key={p.id}>
                  <Link href={`/business/products/${p.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:opacity-80">
                    <span className="min-w-0 truncate text-sm leading-5 font-semibold text-text-primary">{p.name}</span>
                    <span className="shrink-0 text-sm leading-5 text-text-secondary tabular-nums">{p.n.toLocaleString("en-NG")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm leading-5 text-text-secondary">No checks yet.</p>
          )}
        </BizCard>
        <BizCard title="Reports by type">
          {kindCount.size ? (
            <Bars rows={[...kindCount.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ label: REPORT_KINDS[k as ReportKind]?.label ?? k, n, bar: "bg-brand-primary" }))} />
          ) : (
            <p className="text-sm leading-5 text-text-secondary">No approved reports in the last 90 days.</p>
          )}
        </BizCard>
        <BizCard title="Reports by state">
          {stateCount.size ? (
            <Bars rows={[...stateCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([s, n]) => ({ label: s, n, bar: "bg-brand-primary" }))} />
          ) : (
            <p className="text-sm leading-5 text-text-secondary">No approved reports with a state in the last 90 days.</p>
          )}
        </BizCard>
      </div>
    </div>
  );
}

/** Horizontal bars, labelled with their counts; the longest bar fills the track. */
function Bars({ rows, total }: { rows: { label: string; n: number; bar: string }[]; total?: number }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <table className="w-full text-sm leading-5">
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <th scope="row" className="w-40 py-1.5 pr-3 text-left font-normal text-text-secondary">
              {r.label}
            </th>
            <td className="py-1.5">
              <span aria-hidden className={`block h-3 min-w-0.5 rounded-r-[4px] ${r.bar}`} style={{ width: r.n ? `${(r.n / max) * 100}%` : 0 }} />
            </td>
            <td className="w-24 py-1.5 pl-3 text-right tabular-nums">
              {r.n.toLocaleString("en-NG")}
              {total ? <span className="text-text-tertiary"> · {Math.round((r.n / total) * 100)}%</span> : null}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
