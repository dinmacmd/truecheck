import { Code2, FileImage, Inbox, MapPin, ShieldCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckList, ExampleTag, FeatureCard, SectionTitle, SiteEyebrow, SiteHeader, SiteSection } from "@/components/site/Site";
import { buttonClasses } from "@/components/ui/Button";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "TrueCheck for Business · Brand protection in Nigeria",
  description: "Share your reference packaging once. Get moderated reports with place and batch, see where fakes appear, and confirm counterfeits.",
};

const FEATURES = [
  { icon: <FileImage size={20} />, title: "Reference packaging", text: "Claim your NAFDAC registrations and upload photos of the genuine pack once. Every consumer check is compared against them." },
  { icon: <Inbox size={20} />, title: "Reports inbox", text: "Every moderated report about your products, with photos, place and batch, newest first." },
  { icon: <MapPin size={20} />, title: "Where fakes appear", text: "See the states where suspicious checks and reports cluster, week by week." },
  { icon: <ShieldCheck size={20} />, title: "Confirm or clear", text: "Your decision updates the consumer's result and publishes an alert for confirmed batches." },
  { icon: <Code2 size={20} />, title: "API and webhooks", text: "Read reports and alerts from your own systems, and get a signed webhook when something happens." },
  { icon: <Users size={20} />, title: "Your team", text: "Invite brand, legal and quality colleagues as admins or members." },
];


export default function ForBusinessPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-bg-inverse text-white">
          <div aria-hidden className="pointer-events-none absolute -top-40 -left-40 size-[520px] rounded-full bg-brand-secondary/25 blur-3xl" />
          <div className="relative mx-auto grid w-full max-w-[1280px] items-center gap-12 px-5 py-20 md:px-10 lg:grid-cols-[1fr_1.15fr] lg:py-28">
            <div className="flex flex-col gap-6">
              <SiteEyebrow inverse>TrueCheck for Business</SiteEyebrow>
              <h1 className="text-[40px] leading-[44px] tracking-[-2px] md:text-[60px] md:leading-[64px] md:tracking-[-3px]">See the fakes before your customers do</h1>
              <p className="max-w-xl text-base leading-7 text-white/75 md:text-lg">
                Share your reference packaging once. Get every moderated report, location and batch, and confirm counterfeits from one dashboard.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/business/sign-up" className={buttonClasses({ variant: "accent", size: "lg" })}>
                  Create a business account
                </Link>
                <Link href="/about#contact" className={`${buttonClasses({ variant: "secondary", size: "lg" })} !border-transparent`}>
                  Talk to us
                </Link>
              </div>
              <p className="text-sm leading-5 text-white/60">
                Already have an account?{" "}
                <Link href="/sign-in?next=/business" className="font-semibold text-brand-accent hover:underline">
                  Sign in to the dashboard
                </Link>
              </p>
            </div>
            <DashboardPreview />
          </div>
        </section>

        <SiteSection>
          <SectionTitle eyebrow="What you get" title="One place for brand protection" />
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <FeatureCard key={f.title} icon={f.icon} title={f.title}>
                {f.text}
              </FeatureCard>
            ))}
          </div>
        </SiteSection>

        <SiteSection tone="subtle" id="pricing">
          <SectionTitle center eyebrow="Pricing" title="Simple plans in naira" intro="Payments aren't switched on yet, so every account starts on Starter at no cost. Growth pricing is planned, not charged." />
          <div className="mt-12 grid items-center gap-5 lg:grid-cols-3">
            {PLANS.map((p) => (
              <div
                key={p.name}
                className={`flex flex-col gap-5 rounded-[28px] p-7 ${p.featured ? "bg-bg-inverse text-white shadow-elevation-3 lg:py-10" : "bg-bg-surface shadow-elevation-1"}`}
              >
                <div className="flex items-center justify-between">
                  <h3 className={`text-lg leading-6 ${p.featured ? "text-white" : "text-text-primary"}`}>{p.name}</h3>
                  {p.featured && <span className="rounded-full bg-brand-accent px-2.5 py-1 text-xs leading-4 font-semibold text-text-brand">Most popular</span>}
                </div>
                <p className="flex items-baseline gap-2">
                  <span className={`font-display text-[40px] leading-[44px] tracking-[-2px] ${p.featured ? "text-white" : "text-text-primary"}`}>{p.price}</span>
                  {p.per && <span className={`text-sm leading-5 ${p.featured ? "text-white/60" : "text-text-secondary"}`}>{p.per}</span>}
                </p>
                <p className={`text-sm leading-5 ${p.featured ? "text-white/75" : "text-text-secondary"}`}>{p.blurb}</p>
                <CheckList items={p.items} inverse={p.featured} />
                <Link href={p.cta.href} className={`${buttonClasses({ variant: p.featured ? "accent" : "secondary", size: "lg", full: true })} mt-2`}>
                  {p.cta.label}
                </Link>
              </div>
            ))}
          </div>
        </SiteSection>
      </main>
    </>
  );
}

function DashboardPreview() {
  const stats = [
    ["Consumer checks", "12,480"],
    ["Suspicious results", "214"],
    ["Open reports", "37"],
    ["Products protected", "8 of 11"],
  ];
  return (
    <div className="flex overflow-hidden rounded-[24px] bg-bg-canvas text-text-primary shadow-elevation-3">
      <div aria-hidden className="hidden w-40 shrink-0 flex-col gap-2 bg-bg-inverse p-4 text-xs text-white/70 sm:flex">
        <span className="mb-2 font-display text-sm text-white">TrueCheck</span>
        {["Overview", "Products", "Reports", "Analytics", "Team", "API", "Billing", "Settings"].map((l, i) => (
          <span key={l} className={`rounded-lg px-2 py-1.5 ${i === 0 ? "bg-brand-accent font-semibold text-text-brand" : ""}`}>
            {l}
          </span>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm leading-5 font-semibold">Last 30 days</span>
          <ExampleTag>Sample data</ExampleTag>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {stats.map(([k, v]) => (
            <div key={k} className="flex flex-col gap-1 rounded-xl bg-bg-surface p-3">
              <span className="text-[11px] leading-3 text-text-secondary">{k}</span>
              <span className="font-display text-xl leading-6">{v}</span>
            </div>
          ))}
        </div>
        <div aria-hidden className="flex h-24 items-end gap-1 rounded-xl bg-bg-surface p-3">
          {[30, 42, 38, 50, 46, 58, 52, 66, 61, 72, 70, 84].map((h, i) => (
            <span key={i} className="flex-1 rounded-t bg-suspicious/70" style={{ height: `${h}%` }} />
          ))}
        </div>
        {["Seal differs from reference · Lagos", "Batch print position differs · Kano"].map((r) => (
          <div key={r} className="flex items-center justify-between rounded-xl bg-bg-surface px-3 py-2 text-xs leading-4">
            <span className="truncate">{r}</span>
            <span className="rounded-full bg-danger-bg px-2 py-0.5 text-[10px] font-semibold text-danger-fg">Review</span>
          </div>
        ))}
      </div>
    </div>
  );
}
