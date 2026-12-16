import {
  ArrowRight,
  Baby,
  BadgeCheck,
  Building2,
  Check,
  Cpu,
  Droplets,
  FileSearch,
  Flag,
  Leaf,
  MapPin,
  Package,
  Pill,
  ScanLine,
  ShieldPlus,
  Shirt,
  Smartphone,
  Sparkles,
  Sprout,
  Users,
  Wheat,
} from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import type { ReactNode } from "react";
import { CountUp, FeatureTabs, RotatingPhrase } from "@/components/site/Motion";
import {
  AnnouncementBar,
  CheckSearchBar,
  SectionTitle,
  SiteEyebrow,
  SiteHeader,
  SiteSection,
} from "@/components/site/Site";
import {
  AgriScanCardVisual,
  BusinessCardVisual,
  BusinessFeatureVisual,
  HeroVisual,
  MedSightCardVisual,
  VerifyCardVisual,
  VerifyFeatureVisual,
} from "@/components/site/Visuals";
import { buttonClasses } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getRepo } from "@/lib/data/repo";
import type { Outcome } from "@/lib/domain/outcome";

export const metadata: Metadata = {
  title: "TrueCheck: the trust check for what you buy, take and grow",
  description:
    "Photograph a product, medicine or crop. TrueCheck compares it with the maker's packaging, NAFDAC records and moderated reports, then shows you the evidence in plain words.",
};

/** How many registrations the NAFDAC number check can match against (from the imported snapshot). */
async function registryCount(): Promise<number | null> {
  "use cache";
  cacheLife("hours");
  try {
    return (await getRepo().getSnapshot())?.recordCount ?? null;
  } catch {
    return null;
  }
}

const MARQUEE: { label: string; icon: ReactNode }[] = [
  { label: "Skincare", icon: <Sparkles size={18} /> },
  { label: "Antimalarials", icon: <Pill size={18} /> },
  { label: "Infant formula", icon: <Baby size={18} /> },
  { label: "Phone chargers", icon: <Smartphone size={18} /> },
  { label: "Fertiliser", icon: <Sprout size={18} /> },
  { label: "Fashion", icon: <Shirt size={18} /> },
  { label: "Cooking oil", icon: <Droplets size={18} /> },
  { label: "Antibiotics", icon: <ShieldPlus size={18} /> },
  { label: "Electronics", icon: <Cpu size={18} /> },
  { label: "Seed and grain", icon: <Wheat size={18} /> },
];

const OUTCOMES: { outcome: Outcome; text: string; next: string }[] = [
  { outcome: "verified", text: "Trusted evidence supports the product's identity.", next: "Keep your receipt." },
  { outcome: "suspicious", text: "Material differences or credible reports need attention.", next: "Don't use it yet. Report it." },
  { outcome: "unverified", text: "Not enough reliable information to confirm it.", next: "This doesn't mean it's fake." },
  { outcome: "inconclusive", text: "The evidence is unclear or conflicting.", next: "More photos usually help." },
];

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: "Does TrueCheck prove a product is genuine?",
    a: "No tool can prove that from photos alone. TrueCheck shows how strong the evidence is, including what's missing, and only a manufacturer or NAFDAC can confirm a counterfeit.",
  },
  {
    q: "What if my product has no barcode?",
    a: "You don't need one. The check compares photos of the pack itself. A barcode, when there is one, is one extra sign, and a valid one only shows that the number exists.",
  },
  {
    q: "Is MedSight a replacement for my pharmacist?",
    a: "No. MedSight checks the NAFDAC registration, the expiry date and NAFDAC's public alerts. Whether a medicine is right for you, and how much to take, is a question for a pharmacist or doctor.",
  },
  {
    q: "Will a seller find out I reported them?",
    a: "No. A moderator checks every report before it counts. Businesses see what was reported and roughly where, never who sent it, and public alerts never name you.",
  },
  {
    q: "How much data does a check use?",
    a: "Photos are shrunk on your phone before they're sent, to at most 1,280 pixels on the longest side. A check with four photos usually sends about 1 to 2 MB.",
  },
];

export default function LandingPage() {
  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main>
        {/* Hero (Figma 42:53) */}
        <section className="mx-auto grid w-full max-w-[1280px] grid-cols-1 items-center gap-12 px-5 pt-10 pb-16 md:px-10 lg:grid-cols-[1fr_1fr] lg:pt-16 lg:pb-24">
          <div className="flex min-w-0 flex-col gap-7">
            <Link
              href="/how-it-works"
              className="inline-flex w-fit max-w-full items-center gap-2 rounded-full bg-bg-surface py-1.5 pr-3 pl-1.5 text-sm leading-5 font-medium text-text-primary shadow-elevation-1 hover:shadow-elevation-2"
            >
              <span className="label-mono rounded-full bg-bg-inverse px-2 py-0.5 text-brand-accent">Guide</span>
              How a check works, step by step <ArrowRight size={14} aria-hidden />
            </Link>
            <h1 className="text-[38px] leading-[42px] tracking-[-1.8px] text-text-primary sm:text-[44px] sm:leading-[48px] sm:tracking-[-2.2px] md:text-[64px] md:leading-[68px] md:tracking-[-3.2px]">
              The trust check for{" "}
              <RotatingPhrase phrases={["skincare you buy", "medicines you take", "crops you grow", "food you serve"]} />
            </h1>
            <p className="max-w-[540px] text-base leading-7 text-text-secondary md:text-lg">
              Photograph any product, medicine or crop. TrueCheck compares it with the manufacturer&apos;s packaging, NAFDAC records and
              moderated reports, then shows you the evidence in plain words.
            </p>
            <CheckSearchBar />
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm leading-5 text-text-secondary">
              {["Free for everyone", "No barcode needed", "No account needed"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check size={15} aria-hidden className="text-brand-secondary" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <HeroVisual />
        </section>

        {/* Category marquee (Figma 42:210) */}
        <section aria-labelledby="marquee-title" className="flex flex-col gap-6 pb-16">
          <p id="marquee-title" className="mx-auto w-full max-w-[1280px] px-5 text-sm leading-5 text-text-secondary md:px-10">
            Built to check what people in Nigeria actually buy
          </p>
          <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            <ul className="flex w-max animate-marquee gap-12 pr-12 hover:[animation-play-state:paused]">
              {[...MARQUEE, ...MARQUEE].map((m, i) => (
                <li key={i} aria-hidden={i >= MARQUEE.length || undefined} className="flex items-center gap-2.5 text-lg leading-6 whitespace-nowrap text-text-primary">
                  <span className="text-text-secondary">{m.icon}</span>
                  {m.label}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Facts (Figma 43:135), all true of the product as it is */}
        <SiteSection tone="surface" className="!py-16">
          <SiteEyebrow>By design</SiteEyebrow>
          <dl className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <Fact value={<CountUp value={4} />} label="photos compared on every check, from the front to the seal" />
            <Fact value={<CountUp value={4} />} label="honest outcomes. Never a made-up percentage" />
            <RegistryFact />
            <Fact value={<CountUp value={0} />} label="sellers or reporters named in public alerts" />
          </dl>
        </SiteSection>

        {/* Products (Figma 43:152) */}
        <SiteSection>
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionTitle eyebrow="Products" title="One app for what you buy, take and grow" />
            <p className="max-w-md text-base leading-7 text-text-secondary">
              Three specialised checks share one capture flow, one evidence report and one honest way of talking about certainty.
            </p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            <ProductCard
              title="TrueCheck Verify"
              text="Authenticity checks for skincare, food, electronics and more, from photos alone."
              href="/how-it-works"
              className="bg-gradient-to-br from-brand-accent via-[#dff58f] to-[#eef8d2]"
              visual={<VerifyCardVisual />}
            />
            <ProductCard
              title="MedSight"
              text="Registration, expiry and NAFDAC alert checks for the medicines you buy."
              href="/products/medsight"
              className="bg-gradient-to-br from-[#e6f3df] via-[#e9f4e3] to-[#d8eedd]"
              visual={<MedSightCardVisual />}
            />
            <ProductCard
              title="AgriScan"
              text="Crop problem suggestions with clear uncertainty, and a way to ask an expert."
              href="/products/agriscan"
              className="bg-gradient-to-br from-[#e5f2c9] via-[#e8f0d4] to-[#eef1df]"
              visual={<AgriScanCardVisual />}
            />
            <ProductCard
              title="TrueCheck for Business"
              text="Register reference packaging, see where fakes appear and act on reports."
              href="/for-business"
              cta="See how it works"
              dark
              visual={<BusinessCardVisual />}
            />
          </div>
        </SiteSection>

        {/* Feature: Verify (Figma 43:339) */}
        <SiteSection>
          <FeatureTabs
            label="How TrueCheck Verify compares a product"
            visualFirst
            header={
              <SectionTitle
                eyebrow="TrueCheck Verify"
                title="Spot a fake before it reaches your skin"
                intro="Your photos are compared side by side with the manufacturer's reference packaging, then checked against NAFDAC records and moderated reports."
              />
            }
            tabs={[
              { title: "Guided capture", body: "Four views, each checked for blur and light on your phone before anything is sent.", icon: <ScanLine size={16} />, visual: <VerifyFeatureVisual step={0} /> },
              { title: "Reference comparison", body: "Seal, print, colour and typography compared with the maker's genuine packs.", icon: <Package size={16} />, visual: <VerifyFeatureVisual step={1} /> },
              { title: "Registry lookups", body: "The NAFDAC number on the pack is looked up in the Greenbook, and the barcode's check digit is tested.", icon: <FileSearch size={16} />, visual: <VerifyFeatureVisual step={2} /> },
              { title: "Moderated community signals", body: "Reports from other shoppers count only after a moderator has checked them.", icon: <Users size={16} />, visual: <VerifyFeatureVisual step={3} /> },
            ]}
          />
        </SiteSection>

        {/* Feature: Business (Figma 45:223) */}
        <SiteSection>
          <FeatureTabs
            label="What TrueCheck for Business does"
            inverseVisual
            header={
              <SectionTitle
                eyebrow="TrueCheck for Business"
                title="See where your products are being copied"
                intro="Every consumer check becomes a signal. Register reference packaging once, then follow fakes from first report to confirmed case."
              />
            }
            footer={
              <Link href="/for-business" className={`${buttonClasses({ size: "lg" })} w-fit`}>
                <ArrowRight size={18} aria-hidden /> Explore TrueCheck for Business
              </Link>
            }
            tabs={[
              { title: "Product registry", body: "Claim your NAFDAC registrations and add photos of the genuine packaging.", icon: <Building2 size={16} />, visual: <BusinessFeatureVisual step={0} /> },
              { title: "Hotspot monitoring", body: "See suspicious checks and reports by state as they come in.", icon: <MapPin size={16} />, visual: <BusinessFeatureVisual step={1} /> },
              { title: "Report investigations", body: "Review moderated reports, then confirm a counterfeit batch or clear it.", icon: <Flag size={16} />, visual: <BusinessFeatureVisual step={2} /> },
              { title: "Verification API", body: "Read reports and alerts from your own systems, and get webhooks when something happens.", icon: <BadgeCheck size={16} />, visual: <BusinessFeatureVisual step={3} /> },
            ]}
          />
        </SiteSection>

        {/* Honest outcomes (Figma 45:581) */}
        <section className="relative overflow-hidden bg-bg-inverse text-white">
          <div aria-hidden className="pointer-events-none absolute -right-40 -bottom-40 size-[520px] rounded-full bg-brand-secondary/30 blur-3xl" />
          <div className="relative mx-auto w-full max-w-[1280px] px-5 py-20 md:px-10 md:py-24">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <SectionTitle inverse eyebrow="Honest by design" title={<>Four outcomes.<br />Never a made-up percentage.</>} />
              <p className="max-w-md text-base leading-7 text-white/70">
                Outcomes come from fixed rules over the evidence, not a single AI score. A valid barcode proves a record exists, not that your item is genuine.
              </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {OUTCOMES.map((o) => (
                <div key={o.outcome} className="flex flex-col gap-4 rounded-[20px] bg-white/[0.06] p-5">
                  <StatusBadge outcome={o.outcome} />
                  <p className="text-sm leading-5 font-medium text-white">{o.text}</p>
                  <p className="text-sm leading-5 text-white/60">{o.next}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Trust & safety (Figma 45:633) */}
        <SiteSection>
          <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#e6f5b0] via-[#e2f2dd] to-[#d6f08a] px-6 py-10 md:px-12 md:py-14">
            <Leaf aria-hidden className="absolute -right-6 -bottom-10 size-64 rotate-12 text-white/50" />
            <div className="relative flex max-w-xl flex-col gap-4">
              <SiteEyebrow>Trust &amp; safety</SiteEyebrow>
              <h2 className="text-[32px] leading-9 tracking-[-1.4px] text-text-primary md:text-[44px] md:leading-[48px] md:tracking-[-2.2px]">
                Built to protect people, not to accuse them
              </h2>
              <p className="text-base leading-7 text-text-secondary">
                Reports are moderated before they count. Reporters stay anonymous. Health and farm results are guidance, not a diagnosis.
              </p>
              <Link href="/trust" className={`${buttonClasses({ variant: "secondary" })} w-fit`}>
                Read our principles <ArrowRight size={16} aria-hidden />
              </Link>
            </div>
          </div>
        </SiteSection>

        {/* FAQ (Figma 45:698) */}
        <SiteSection className="!pt-0">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
            <SectionTitle eyebrow="FAQ" title="Questions people ask" />
            <div className="flex flex-col gap-3">
              {FAQ.map((f, i) => (
                <details key={f.q} open={i === 0} className="group rounded-[18px] bg-bg-subtle open:bg-bg-surface open:shadow-elevation-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-base leading-6 text-text-primary [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-bg-surface text-lg leading-none text-text-primary group-open:bg-bg-inverse group-open:text-white">
                      <span className="group-open:hidden">+</span>
                      <span className="hidden group-open:inline">−</span>
                    </span>
                  </summary>
                  <p className="px-5 pb-5 text-sm leading-6 text-text-secondary">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </SiteSection>
      </main>
    </>
  );
}

function Fact({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex flex-col gap-3">
      <dt className="sr-only">{label}</dt>
      <dd className="order-first font-display text-[56px] leading-[60px] tracking-[-2.8px] text-text-primary md:text-[72px] md:leading-[76px]">{value}</dd>
      <dd className="max-w-60 text-sm leading-5 text-text-secondary" aria-hidden>
        {label}
      </dd>
    </div>
  );
}

async function RegistryFact() {
  const n = await registryCount();
  if (!n) return <Fact value="5" label="kinds of evidence: packaging, NAFDAC number, barcode, reports and alerts" />;
  return <Fact value={<CountUp value={n} />} label="NAFDAC registrations to check the number on a pack against" />;
}

function ProductCard({
  title,
  text,
  href,
  visual,
  className = "",
  dark = false,
  cta = "Learn more",
}: {
  title: string;
  text: string;
  href: string;
  visual: ReactNode;
  className?: string;
  dark?: boolean;
  cta?: string;
}) {
  return (
    <article
      className={`relative flex min-h-[460px] flex-col justify-between gap-8 overflow-hidden rounded-[28px] p-6 md:p-8 ${
        dark ? "bg-bg-inverse text-white" : className
      }`}
    >
      {dark && <div aria-hidden className="pointer-events-none absolute -top-24 -left-24 size-80 rounded-full bg-brand-secondary/30 blur-3xl" />}
      <div className="relative flex max-w-md flex-col gap-3">
        <h3 className={`text-[28px] leading-8 tracking-[-1px] ${dark ? "text-white" : "text-text-primary"}`}>{title}</h3>
        <p className={`text-base leading-6 ${dark ? "text-white/75" : "text-text-secondary"}`}>{text}</p>
        <Link href={href} className={`${buttonClasses({ variant: dark ? "accent" : "secondary" })} mt-2 w-fit`}>
          {cta} <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
      <div className="relative mx-auto w-full max-w-[440px]">{visual}</div>
    </article>
  );
}
