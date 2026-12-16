import { ArrowRight, ImagePlus, Inbox } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BizCard, BizHeader, Skeleton, StatCard } from "@/components/business/BizUi";
import { DailyChart, type Day } from "@/components/business/DailyChart";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { requireCompany } from "@/lib/auth";
import { companyProducts, REFERENCE_SLOTS, since } from "@/lib/business";
import { COMPANY_STATUS_CLASS, COMPANY_STATUS_LABEL, type CompanyStatus } from "@/lib/data/reports";
import { formatDate, lagosDay, lastDays } from "@/lib/format";
import { adminClient } from "@/lib/supabase/server";

/* Figma: B-D01 · Overview (38:9) */

export const metadata: Metadata = { title: "Overview · TrueCheck for Business" };

export default function OverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-4">
          <Skeleton className="h-16" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <Skeleton />
        </div>
      }
    >
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const { company } = await requireCompany("/business");
  const verified = company.status === "verified";
  const products = await companyProducts(company.id);
  const admin = adminClient();
  const ids = products.map((p) => p.id);

  const [{ data: checks }, { data: reports }] = await Promise.all([
    ids.length
      ? admin.from("checks").select("created_at, outcome").in("product_id", ids).gte("created_at", since(31)).limit(50000)
      : Promise.resolve({ data: [] as { created_at: string; outcome: string }[] }),
    verified
      ? admin.from("reports").select("id, reference, product_name, state, company_status, created_at").eq("company_id", company.id).eq("status", "approved").order("created_at", { ascending: false }).limit(500)
      : Promise.resolve({ data: [] as { id: string; reference: string | null; product_name: string; state: string | null; company_status: CompanyStatus; created_at: string }[] }),
  ]);

  const days = lastDays(30);
  const byDay = new Map(days.map((d) => [d, { all: 0, sus: 0 }]));
  for (const c of checks ?? []) {
    const v = byDay.get(lagosDay(c.created_at));
    if (!v) continue;
    v.all++;
    if (c.outcome === "suspicious" || c.outcome === "confirmed_counterfeit") v.sus++;
  }
  const series: Day[] = days.map((d) => {
    const v = byDay.get(d)!;
    return { date: d, label: formatDate(d, { year: false }), value: v.all, note: v.sus ? `${v.sus} suspicious` : undefined };
  });
  const total = series.reduce((n, d) => n + d.value, 0);
  const suspicious = [...byDay.values()].reduce((n, d) => n + d.sus, 0);
  const open = (reports ?? []).filter((r) => r.company_status === "new" || r.company_status === "investigating");
  const fresh = (reports ?? []).filter((r) => r.company_status === "new").length;
  const complete = products.filter((p) => p.references.length === REFERENCE_SLOTS.length).length;
  const needPhotos = products.filter((p) => p.references.length < REFERENCE_SLOTS.length).slice(0, 5);
  const states = new Map<string, number>();
  for (const r of reports ?? []) if (r.state) states.set(r.state, (states.get(r.state) ?? 0) + 1);
  const topStates = [...states.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topMax = topStates[0]?.[1] ?? 0;

  return (
    <>
      <BizHeader title="Overview" actions={<ButtonLink href="/business/products/new">Add a product</ButtonLink>}>
        {company.name} · last 30 days
      </BizHeader>
      <div className="flex flex-col gap-4">
        {company.status === "unverified" && (
          <Notice tone="info" title="Verify your company" action={<ButtonLink href="/business/verification">Start verification</ButtonLink>}>
            Until you&apos;re verified, consumer checks don&apos;t use your reference photos, and you can&apos;t see reports or confirm counterfeits.
          </Notice>
        )}
        {company.status === "pending" && (
          <Notice tone="info" title="Verification in review">
            We&apos;re checking your documents, usually within 2 working days. You can add products and photos meanwhile.
          </Notice>
        )}
        {company.status === "rejected" && (
          <Notice tone="warning" title="Verification declined" action={<ButtonLink href="/business/verification" variant="secondary">See why</ButtonLink>}>
            Fix the issue and send your documents again.
          </Notice>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Consumer checks" value={total.toLocaleString("en-NG")} note={ids.length ? `Across ${products.length} product${products.length === 1 ? "" : "s"}` : "Add products to see checks"} />
          <StatCard
            label="Flagged suspicious"
            value={suspicious.toLocaleString("en-NG")}
            note={total ? `${((suspicious / total) * 100).toFixed(1)}% of checks` : "No checks yet"}
            tone={suspicious ? "warn" : "neutral"}
          />
          <StatCard
            label="Open reports"
            value={verified ? open.length.toLocaleString("en-NG") : "—"}
            note={verified ? (fresh ? `${fresh} new` : "Nothing new") : "After verification"}
            tone={fresh ? "warn" : "neutral"}
          />
          <StatCard
            label="Ready for checks"
            value={`${complete} of ${products.length}`}
            note={products.length ? "Products with all 4 reference photos" : "No products yet"}
            tone={products.length && complete === products.length ? "good" : "neutral"}
          />
        </div>

        <BizCard title="Checks per day" action={ids.length ? <span className="text-xs leading-4 text-text-secondary">Hover a day for details</span> : undefined}>
          {ids.length ? (
            <DailyChart days={series} unit={["check", "checks"]} caption={`Consumer checks of ${company.name}'s products per day, last 30 days`} />
          ) : (
            <p className="text-sm leading-5 text-text-secondary">
              Consumer checks of your products appear here.{" "}
              <Link href="/business/products/new" className="font-semibold text-text-brand hover:underline">
                Add a product
              </Link>
            </p>
          )}
        </BizCard>

        <div className="grid gap-4 xl:grid-cols-2">
          <BizCard
            title="Latest reports"
            action={
              verified ? (
                <Link href="/business/reports" className="inline-flex items-center gap-1 text-sm leading-5 font-semibold text-text-brand hover:underline">
                  All reports <ArrowRight size={14} aria-hidden />
                </Link>
              ) : undefined
            }
          >
            {!verified ? (
              <p className="text-sm leading-5 text-text-secondary">Reports about your products are shared with you once your company is verified.</p>
            ) : open.length === 0 ? (
              <p className="flex items-center gap-2 text-sm leading-5 text-text-secondary">
                <Inbox size={16} aria-hidden /> No open reports. Approved consumer reports about your products land here.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-border-default">
                {open.slice(0, 5).map((r) => (
                  <li key={r.id}>
                    <Link href={`/business/reports/${r.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:opacity-80">
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm leading-5 font-semibold text-text-primary">{r.product_name}</span>
                        <span className="text-xs leading-4 text-text-secondary">
                          <span className="font-mono">{r.reference}</span> · {r.state ?? "State not given"} · {formatDate(r.created_at)}
                        </span>
                      </span>
                      <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs leading-4 font-medium ${COMPANY_STATUS_CLASS[r.company_status as CompanyStatus]}`}>
                        {COMPANY_STATUS_LABEL[r.company_status as CompanyStatus]}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </BizCard>

          <div className="flex flex-col gap-4">
            {verified && topStates.length > 0 && (
              <BizCard title="Reports by state">
                <ul className="flex flex-col gap-2.5">
                  {topStates.map(([state, n]) => (
                    <li key={state} className="grid grid-cols-[96px_1fr_32px] items-center gap-3 text-sm leading-5">
                      <span className="truncate text-text-secondary">{state}</span>
                      <span className="h-3 rounded-r-[4px] bg-brand-primary" style={{ width: `${(n / topMax) * 100}%` }} aria-hidden />
                      <span className="text-right tabular-nums">{n}</span>
                    </li>
                  ))}
                </ul>
              </BizCard>
            )}
            <BizCard
              title="Products needing photos"
              action={
                <Link href="/business/products" className="inline-flex items-center gap-1 text-sm leading-5 font-semibold text-text-brand hover:underline">
                  All products <ArrowRight size={14} aria-hidden />
                </Link>
              }
            >
              {products.length === 0 ? (
                <p className="text-sm leading-5 text-text-secondary">
                  Start by adding the products NAFDAC lists under your company.{" "}
                  <Link href="/business/products/new" className="font-semibold text-text-brand hover:underline">
                    Add a product
                  </Link>
                </p>
              ) : needPhotos.length === 0 ? (
                <p className="text-sm leading-5 text-text-secondary">Every product has all 4 reference photos.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border-default">
                  {needPhotos.map((p) => (
                    <li key={p.id}>
                      <Link href={`/business/products/${p.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:opacity-80">
                        <span className="min-w-0 truncate text-sm leading-5 font-semibold text-text-primary">{p.name}</span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs leading-4 text-text-secondary">
                          <ImagePlus size={14} aria-hidden /> {p.references.length} of {REFERENCE_SLOTS.length}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </BizCard>
          </div>
        </div>
      </div>
    </>
  );
}
