import { CalendarClock, Hash, Package, Pill, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ExampleTag, FeatureCard, SectionTitle, SiteEyebrow, SiteHeader, SiteSection } from "@/components/site/Site";
import { buttonClasses } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata: Metadata = {
  title: "MedSight · Check a medicine before you take it · TrueCheck",
  description: "See whether a medicine is registered with NAFDAC, still in date, and not named in a NAFDAC alert.",
};

export default function MedSightProductPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto grid w-full max-w-[1280px] items-center gap-12 px-5 pt-12 pb-20 md:px-10 lg:grid-cols-[1fr_1fr] lg:pt-20">
          <div className="flex flex-col gap-6">
            <SiteEyebrow>MedSight</SiteEyebrow>
            <h1 className="text-[44px] leading-[48px] tracking-[-2.2px] text-text-primary md:text-[64px] md:leading-[68px] md:tracking-[-3.2px]">
              Check a medicine before you take it
            </h1>
            <p className="max-w-xl text-base leading-7 text-text-secondary md:text-lg">
              See whether it&apos;s registered with NAFDAC, still in date, and not named in a NAFDAC alert. Photograph the pack or type the NAFDAC number.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/medsight" className={buttonClasses({ size: "lg" })}>
                <Pill size={18} aria-hidden /> Check a medicine
              </Link>
              <Link href="/how-it-works" className={buttonClasses({ variant: "secondary", size: "lg" })}>
                How it works
              </Link>
            </div>
          </div>
          <div className="grid gap-4 rounded-[32px] bg-gradient-to-br from-[#e9f3df] to-[#dbeee2] p-6 sm:grid-cols-2 md:p-8">
            <div className="flex flex-col gap-3 rounded-[24px] bg-bg-canvas p-4 shadow-elevation-2">
              <p className="text-sm leading-5 font-semibold text-text-primary">Check these details</p>
              {[
                ["Medicine name", "Paracetamol 500 mg tablets"],
                ["NAFDAC number", "A4-XXXX"],
                ["Batch number", "Read from the pack"],
                ["Expiry date", "03 / 2027"],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-col gap-1">
                  <span className="text-xs leading-4 text-text-secondary">{k}</span>
                  <span className="rounded-xl border border-border-strong bg-bg-surface px-3 py-2 text-sm leading-5 text-text-primary">{v}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-3 rounded-[24px] bg-bg-canvas p-4 shadow-elevation-2">
              <div className="flex items-center justify-between">
                <p className="text-sm leading-5 font-semibold text-text-primary">Result</p>
                <ExampleTag />
              </div>
              <div className="flex flex-col gap-2 rounded-2xl bg-verified-bg p-3.5">
                <StatusBadge outcome="verified" />
                <p className="font-display text-lg leading-6 tracking-[-0.4px] text-text-primary">Registered and in date</p>
                <p className="text-xs leading-4 text-text-secondary">No NAFDAC alert names this number.</p>
              </div>
              {["NAFDAC number registered", "Expires 03/2027", "No alerts for this number"].map((t) => (
                <p key={t} className="flex items-center justify-between rounded-xl bg-bg-surface px-3 py-2.5 text-xs leading-4 text-text-primary">
                  {t} <span className="font-semibold text-verified">Match</span>
                </p>
              ))}
              <p className="rounded-xl bg-bg-subtle p-2.5 text-[11px] leading-4 text-text-secondary">Not medical advice. Follow the leaflet or ask a pharmacist how much to take.</p>
            </div>
          </div>
        </section>

        <SiteSection tone="subtle">
          <SectionTitle eyebrow="What it checks" title="Four things, in one check" />
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <FeatureCard icon={<Hash size={20} />} title="Registration">
              The NAFDAC number is looked up in our snapshot of the NAFDAC Greenbook, and must belong to this product and maker.
            </FeatureCard>
            <FeatureCard icon={<CalendarClock size={20} />} title="Expiry">
              Read from the pack or typed in. Flagged if it has passed, or runs out within three months.
            </FeatureCard>
            <FeatureCard icon={<ShieldAlert size={20} />} title="NAFDAC alerts">
              Recalls and fake-medicine alerts that name this NAFDAC number or batch.
            </FeatureCard>
            <FeatureCard icon={<Package size={20} />} title="The pack itself">
              Add photos and the print is compared with the maker&apos;s reference, when the maker has shared one.
            </FeatureCard>
          </div>
        </SiteSection>

        <SiteSection>
          <SectionTitle eyebrow="Limits" title="What MedSight won't do" />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              ["It isn't medical advice", "It can't tell you whether a medicine is right for you or how much to take."],
              ["It can't test the contents", "A real-looking pack can still hold the wrong medicine. Watch for unusual effects and tell a pharmacist."],
              ["Records have dates", "The register and alerts are snapshots. Each result says how old they are, and we say so when something can't be checked."],
            ].map(([t, b]) => (
              <div key={t} className="flex flex-col gap-3 rounded-[24px] bg-bg-subtle p-6">
                <h3 className="text-lg leading-6 text-text-primary">{t}</h3>
                <p className="text-sm leading-6 text-text-secondary md:text-base">{b}</p>
              </div>
            ))}
          </div>
        </SiteSection>
      </main>
    </>
  );
}
