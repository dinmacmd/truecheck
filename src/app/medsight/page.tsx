import { CalendarClock, ChevronRight, FileCheck2, Pill, Search, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AlertKindBadge } from "@/components/alerts/AlertCard";
import { Page } from "@/components/layout/AppShell";
import { Notice } from "@/components/ui/Notice";
import { formatAlertDate, listAlerts } from "@/lib/data/alerts";
import { isOnlyNrn, parseNrnInput, snapshotLabel } from "@/lib/data/greenbook";
import { getRepo } from "@/lib/data/repo";
import { PackScanner } from "./PackScanner";

/* Figma: C-D16 · MedSight home (67:2162), C-M22, C-M23 */

export const metadata: Metadata = { title: "MedSight · TrueCheck" };

export default function MedSightPage({ searchParams }: PageProps<"/medsight">) {
  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <div className="flex flex-col gap-2">
          <p className="label-mono flex items-center gap-2 text-brand-secondary">
            <Pill size={14} aria-hidden /> MedSight
          </p>
          <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary md:text-[44px] md:leading-[52px] md:tracking-[-2.6px]">Check a medicine before you take it</h1>
          <p className="text-base leading-6 text-text-secondary">See if it&apos;s registered with NAFDAC, still in date, and not named in a recall or alert.</p>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex flex-col gap-5">
            <section aria-labelledby="type" className="flex flex-col gap-4 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-6">
              <h2 id="type" className="text-lg leading-6 font-semibold text-text-primary">
                Type the name or NAFDAC number
              </h2>
              <form action="/medsight" className="flex gap-2">
                <label htmlFor="q" className="sr-only">
                  Medicine name or NAFDAC number
                </label>
                <div className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-xl border border-border-strong bg-bg-surface px-3.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand-secondary">
                  <Search size={16} aria-hidden className="text-text-tertiary" />
                  <Suspense fallback={<input id="q" name="q" placeholder="e.g. Paracetamol or A4-1234" className="min-w-0 flex-1 bg-transparent text-base outline-none" />}>
                    <QueryInput searchParams={searchParams} />
                  </Suspense>
                </div>
                <button type="submit" className="h-12 rounded-full bg-brand-primary px-5 text-sm leading-5 font-semibold text-white">
                  Look up
                </button>
              </form>
              <Suspense fallback={null}>
                <Results searchParams={searchParams} />
              </Suspense>
            </section>

            <section aria-labelledby="scan" className="flex flex-col gap-4 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-6">
              <h2 id="scan" className="text-lg leading-6 font-semibold text-text-primary">
                Or take a photo of the pack
              </h2>
              <PackScanner />
            </section>
          </div>

          <aside className="flex flex-col gap-4">
            <section aria-labelledby="checks" className="flex flex-col gap-3 rounded-3xl bg-gradient-to-br from-[#e6f5e9] to-[#d4f2db] p-5">
              <h2 id="checks" className="text-base leading-6 font-semibold text-text-primary">
                What MedSight checks
              </h2>
              <ul className="flex flex-col gap-3 text-sm leading-5 text-text-primary">
                <li className="flex gap-2.5">
                  <FileCheck2 size={18} aria-hidden className="shrink-0 text-brand-secondary" /> The NAFDAC number, against the NAFDAC Greenbook
                </li>
                <li className="flex gap-2.5">
                  <CalendarClock size={18} aria-hidden className="shrink-0 text-brand-secondary" /> The expiry date: flagged if it has passed, or runs out within three months
                </li>
                <li className="flex gap-2.5">
                  <ShieldAlert size={18} aria-hidden className="shrink-0 text-brand-secondary" /> NAFDAC recalls and alerts that name the medicine or batch
                </li>
              </ul>
              <p className="text-xs leading-4 text-text-secondary">
                A registered number can be copied onto a fake pack. To compare the packaging too, run a{" "}
                <Link href="/check" className="font-semibold underline">
                  photo check
                </Link>
                .
              </p>
            </section>
            <Suspense fallback={<div className="h-64 rounded-3xl bg-bg-subtle" />}>
              <LatestAlerts />
            </Suspense>
          </aside>
        </div>
      </div>
    </Page>
  );
}

async function QueryInput({ searchParams }: { searchParams: PageProps<"/medsight">["searchParams"] }) {
  const q = (await searchParams).q;
  return (
    <input
      id="q"
      name="q"
      defaultValue={typeof q === "string" ? q : ""}
      placeholder="e.g. Paracetamol or A4-1234"
      autoComplete="off"
      className="min-w-0 flex-1 bg-transparent text-base leading-6 text-text-primary outline-none placeholder:text-text-tertiary"
    />
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/medsight">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = typeof raw === "string" ? raw.trim().slice(0, 80) : "";
  if (!q) return null;
  // Look up only for a real visit, never in a background prerender, where Next.js cuts database calls off.
  await connection();
  // A NAFDAC number, typed or pasted with its label, goes straight to the details step.
  const nrn = parseNrnInput(q);
  if (nrn && isOnlyNrn(q)) redirect(`/medsight/confirm?nrn=${encodeURIComponent(nrn)}`);
  const repo = getRepo();
  let products;
  try {
    products = await repo.searchProducts(q, { limit: 12 });
  } catch {
    return (
      <Notice tone="warning" title="We couldn't reach the registration records">
        Try again in a minute, or look the number up on NAFDAC&apos;s own Greenbook website.
      </Notice>
    );
  }
  const snapshot = await repo.getSnapshot();
  if (!products.length) {
    return (
      <Notice tone="neutral" title={`Nothing registered matches “${q}”`}>
        Check the spelling, or type the NAFDAC number printed on the pack (it looks like A4-1234 or 04-5678). Not being found doesn&apos;t prove a medicine is
        fake, but be careful.
      </Notice>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col divide-y divide-border-default rounded-2xl border border-border-default">
        {products.map((p) => (
          <li key={p.id}>
            <Link href={`/medsight/confirm?product=${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-bg-subtle">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm leading-5 font-semibold text-text-primary">{p.name}</span>
                <span className="truncate text-xs leading-4 text-text-secondary">
                  {p.brand} · NAFDAC {p.registration.nrn}
                </span>
              </span>
              <ChevronRight size={16} aria-hidden className="text-text-tertiary" />
            </Link>
          </li>
        ))}
      </ul>
      {snapshot && <p className="text-xs leading-4 text-text-tertiary">Source: {snapshotLabel(snapshot)}</p>}
    </div>
  );
}

async function LatestAlerts() {
  const { alerts } = await listAlerts({ filter: "recalls", pageSize: 3 });
  return (
    <section aria-labelledby="latest" className="flex flex-col gap-3 rounded-3xl bg-bg-surface p-5 shadow-elevation-1">
      <div className="flex items-center justify-between gap-2">
        <h2 id="latest" className="text-base leading-6 font-semibold text-text-primary">
          Latest recalls
        </h2>
        <Link href="/alerts?filter=recalls" className="text-sm leading-5 font-semibold text-text-brand hover:underline">
          See all
        </Link>
      </div>
      {alerts.length ? (
        <ul className="flex flex-col gap-2">
          {alerts.map((a) => (
            <li key={a.id}>
              <Link href={`/alerts/${a.id}`} className="flex flex-col gap-1 rounded-2xl bg-bg-subtle p-3 hover:bg-brand-tint">
                <AlertKindBadge kind={a.kind} />
                <span className="line-clamp-2 text-sm leading-5 font-medium text-text-primary">{a.title}</span>
                <span className="text-xs leading-4 text-text-secondary">{formatAlertDate(a.publishedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm leading-5 text-text-secondary">No recalls to show.</p>
      )}
    </section>
  );
}
