import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertFilters } from "@/components/alerts/AlertFilters";
import { AlertList, AlertListSkeleton } from "@/components/alerts/AlertList";
import { SiteHeader, SiteHero } from "@/components/site/Site";
import { buttonClasses } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Recalls and alerts in Nigeria · TrueCheck",
  description: "NAFDAC recalls and public alerts, counterfeit batches confirmed by manufacturers, and moderated community alerts.",
};

export default function RecallsAndAlertsPage({ searchParams }: PageProps<"/recalls-and-alerts">) {
  return (
    <>
      <SiteHeader />
      <main>
        <SiteHero eyebrow="Alerts" title="Recalls and fakes reported in Nigeria">
          NAFDAC&apos;s public alerts, batches a manufacturer has confirmed as counterfeit, and products with several moderated reports. Each alert says where it
          came from.
        </SiteHero>
        <div className="mx-auto grid w-full max-w-[1280px] items-start gap-8 px-5 pb-24 md:px-10 lg:grid-cols-[1fr_400px]">
          <div className="flex flex-col gap-6">
            <Suspense fallback={<div className="h-10" />}>
              <AlertFilters />
            </Suspense>
            <Suspense fallback={<AlertListSkeleton />}>
              <AlertList searchParams={searchParams} basePath="/recalls-and-alerts" />
            </Suspense>
          </div>
          <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
            <div className="flex flex-col gap-4 rounded-[24px] bg-bg-inverse p-6 text-white">
              <h2 className="text-xl leading-7">Get alerts for your state</h2>
              <p className="text-sm leading-6 text-white/75">Create a free account, choose your state, and new recalls and fakes appear in your notifications.</p>
              <Link href="/sign-up?next=/account/notifications" className={`${buttonClasses({ variant: "accent" })} w-fit`}>
                Create a free account
              </Link>
            </div>
            <div className="flex flex-col gap-4 rounded-[24px] bg-gradient-to-br from-[#edf6d6] to-[#e4f1c4] p-6">
              <h2 className="text-lg leading-6 text-text-primary">How an alert is published</h2>
              <ul className="flex flex-col gap-3 text-sm leading-5 text-text-primary">
                {[
                  "NAFDAC publishes a public alert, or",
                  "a manufacturer confirms a batch is counterfeit, or",
                  "a moderator approves 3 reports about the same batch",
                  "Then it appears here and in the app",
                ].map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <Check size={16} aria-hidden className="mt-0.5 shrink-0 text-brand-secondary" />
                    {t}
                  </li>
                ))}
              </ul>
              <p className="text-xs leading-4 text-text-secondary">NAFDAC alerts come from a dated snapshot of nafdac.gov.ng. Each one links to the full notice.</p>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
