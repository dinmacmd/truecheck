import Form from "next/form";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { Page } from "@/components/layout/AppShell";
import { FigmaIcon, type FigmaIconName } from "@/components/ui/FigmaIcon";
import { ProcessStep } from "@/components/ui/ProcessStep";
import { SampleLabel, StatusBadge } from "@/components/ui/StatusBadge";
import type { Outcome } from "@/lib/domain/outcome";

/* Figma: C-D01 · Home — Desktop (59:12) */

const CHIP = "flex items-center gap-2 rounded-full bg-white/70 px-3.5 py-2.5 text-sm leading-5 font-semibold text-text-primary";

const METHODS: { label: string; icon: FigmaIconName; href: string | null }[] = [
  { label: "Take photos", icon: "camera", href: "/check" },
  { label: "Scan a code", icon: "barcode", href: "/scan" },
  { label: "Upload photos", icon: "upload", href: "/check" },
  { label: "Add receipt", icon: "file-text", href: null }, // Receipts are Phase 2
];

const MODULES: { title: string; body: string; icon: FigmaIconName; gradient: string; href: string | null }[] = [
  { title: "Verify a product", body: "Skincare, food, electronics and more", icon: "shield-check", gradient: "rgb(237 247 189)", href: "/check" },
  { title: "MedSight", body: "Registration, expiry and recalls", icon: "pill-22", gradient: "rgb(212 242 219)", href: null },
  { title: "AgriScan", body: "Crop disease and agro-inputs", icon: "sprout", gradient: "rgb(224 237 204)", href: null },
];

// Sample rows, labelled "Sample data" on screen. Check history needs accounts (Phase 2).
const RECENT: { name: string; meta: string; icon: FigmaIconName; status: Outcome | "queued" }[] = [
  { name: "Lumière Glow Serum 30 ml", meta: "Verify · Today 09:12", icon: "package", status: "suspicious" },
  { name: "Artemether-lumefantrine 80/480 tablets", meta: "MedSight · Today 08:40", icon: "pill-18", status: "verified" },
  { name: "Unlabelled face cream", meta: "Verify · Waiting for connection", icon: "package", status: "queued" },
  { name: "Oud Royale perfume", meta: "Verify · 10 Dec", icon: "package", status: "unverified" },
];

const LAGOS = "Africa/Lagos";

async function Greeting() {
  await connection();
  const now = new Date();
  const part = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: LAGOS }).format(now);
  const date = `${part({ weekday: "long" })}, ${part({ day: "numeric" })} ${part({ month: "long" })}`;
  const hour = Number(part({ hour: "numeric", hourCycle: "h23" }));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return <GreetingView date={date} greeting={greeting} />;
}

function GreetingView({ date, greeting }: { date: string; greeting: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="label-mono text-text-secondary">{date}</p>
      <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary md:text-[44px] md:leading-[56px] md:tracking-[-2.6px]">{greeting}</h1>
    </div>
  );
}

export default function Home() {
  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <Suspense fallback={<GreetingView date={" "} greeting={" "} />}>
          <Greeting />
        </Suspense>

        <Hero />

        <div className="grid gap-5 md:grid-cols-3">
          {MODULES.map((m) => (
            <ModuleCard key={m.title} {...m} />
          ))}
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          <RecentChecks />
          <div className="flex flex-col gap-5">
            <YourReport />
            <SafetyAlerts />
          </div>
        </div>
      </div>
    </Page>
  );
}

function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden rounded-[28px] p-6 md:h-[300px] md:p-10"
      style={{ backgroundImage: "linear-gradient(188.2deg, rgb(198 242 78) 13.4%, rgb(229 247 168) 53.66%, rgb(245 247 230) 86.6%)" }}
    >
      <div className="relative z-10 flex flex-col gap-[18px]">
        <p className="label-mono flex items-center gap-2 text-text-brand">
          <span aria-hidden="true" className="mx-[1.5px] size-[7px] rotate-45 bg-brand-secondary" />
          New check
        </p>
        <h2 id="hero-title" className="text-[28px] leading-9 tracking-[-1.4px] text-text-primary md:text-[40px] md:leading-[56px] md:tracking-[-2.6px]">
          What are you checking today?
        </h2>
        <Form
          action="/search"
          role="search"
          className="flex w-full max-w-[600px] items-center gap-2 rounded-full bg-bg-surface py-1.5 pr-1.5 pl-[18px] shadow-elevation-2 focus-within:outline-3 focus-within:outline-brand-secondary"
        >
          <FigmaIcon name="search-18" size={18} />
          <label htmlFor="home-q" className="sr-only">Product name, barcode or NAFDAC number</label>
          <input
            id="home-q"
            name="q"
            type="search"
            required
            minLength={2}
            maxLength={80}
            placeholder="Product name, barcode or NAFDAC no."
            className="min-w-0 flex-1 bg-transparent text-base leading-6 text-text-primary placeholder:text-text-tertiary focus:outline-none"
          />
          <button
            type="submit"
            className="flex h-12 shrink-0 items-center justify-center rounded-full bg-brand-primary px-5 text-sm leading-5 font-semibold text-white shadow-glow-forest hover:bg-bg-inverse-2"
          >
            Check now
          </button>
        </Form>
        <ul className="flex flex-wrap gap-2">
          {METHODS.map((m) => (
            <li key={m.label}>
              {m.href ? (
                <Link href={m.href} className={`${CHIP} hover:bg-white`}>
                  <FigmaIcon name={m.icon} size={16} />
                  {m.label}
                </Link>
              ) : (
                <span aria-disabled="true" title="Coming soon" className={`${CHIP} cursor-default opacity-60`}>
                  <FigmaIcon name={m.icon} size={16} />
                  {m.label}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      <HeroIllustration />
    </section>
  );
}

/** Figma 59:106 (tilted product photo) + 59:113 (caption pill). Decorative. */
function HeroIllustration() {
  return (
    <div aria-hidden="true" className="absolute top-[30px] right-[121px] hidden h-[253px] w-[216px] lg:block">
      <div className="absolute top-[6.7px] left-[8.1px] h-[240px] w-[200px] rotate-4 overflow-hidden rounded-[20px] bg-bg-inverse shadow-elevation-3">
        <div className="absolute top-[25.26px] left-[82.32px] h-[32.84px] w-[35.37px] rounded-[5.05px] bg-brand-accent" />
        <div className="absolute top-[58.11px] left-[87.37px] h-[12.63px] w-[25.26px] bg-border-strong" />
        <div className="absolute top-[70.74px] left-[59.58px] h-[138.95px] w-[80.84px] rounded-[17.68px] bg-bg-canvas" />
        <div className="absolute top-[113.68px] left-[72.21px] h-[50.53px] w-[55.58px] rounded-[3.79px] bg-brand-tint" />
        <div className="absolute top-[126.32px] left-[81.05px] h-[5.05px] w-[37.9px] bg-brand-primary" />
        <div className="absolute top-[138.95px] left-[86.11px] h-[3.79px] w-[27.79px] bg-text-tertiary" />
      </div>
      <p className="absolute top-[206px] left-[137px] flex items-center gap-1.5 rounded-full bg-bg-surface px-2.5 py-1.5 text-xs leading-4 font-medium whitespace-nowrap text-text-primary shadow-elevation-2">
        <FigmaIcon name="check-12" size={12} />
        Photos alone are enough
      </p>
    </div>
  );
}

function ModuleCard({ title, body, icon, gradient, href }: (typeof MODULES)[number]) {
  const inner = (
    <>
      <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-bg-surface">
        <FigmaIcon name={icon} size={22} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-display text-lg leading-[26px] font-medium tracking-[-0.3px] text-text-primary">{title}</span>
        <span className="text-sm leading-5 text-text-secondary">{body}</span>
      </span>
      <FigmaIcon name="arrow-right" size={18} />
    </>
  );
  const cls = "flex items-center gap-4 rounded-[20px] p-5";
  const style = { backgroundImage: `linear-gradient(212deg, ${gradient} 10.99%, rgb(245 247 230) 89.01%)` };
  return href ? (
    <Link href={href} className={`${cls} transition hover:shadow-elevation-1`} style={style}>
      {inner}
    </Link>
  ) : (
    <div aria-disabled="true" title="Coming soon" className={cls} style={style}>
      {inner}
    </div>
  );
}

function Card({ children, className = "", label }: { children: ReactNode; className?: string; label: string }) {
  return (
    <section aria-label={label} className={`flex flex-col rounded-[24px] bg-bg-surface p-6 shadow-elevation-1 ${className}`}>
      {children}
    </section>
  );
}

function ListRow({ icon, iconBg = "bg-bg-subtle", bg = "bg-bg-canvas", title, meta, trailing }: { icon: FigmaIconName; iconBg?: string; bg?: string; title: string; meta: string; trailing?: ReactNode }) {
  return (
    <li className={`flex items-center gap-3.5 rounded-2xl px-4 py-3.5 ${bg}`}>
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${iconBg}`}>
        <FigmaIcon name={icon} size={18} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm leading-5 font-semibold text-text-primary">{title}</p>
        <p className="text-xs leading-4 text-text-secondary">{meta}</p>
      </div>
      {trailing}
      <FigmaIcon name="chevron-right" size={16} />
    </li>
  );
}

function RecentChecks() {
  return (
    <Card label="Recent checks" className="gap-2">
      <div className="flex items-center justify-between pb-1.5">
        <div className="flex items-center gap-2.5">
          <h2 className="text-2xl leading-[30px] tracking-[-0.7px] text-text-primary">Recent checks</h2>
          <SampleLabel />
        </div>
        <span aria-disabled="true" title="Coming soon" className="flex h-8 cursor-default items-center rounded-full px-3 text-sm leading-5 font-medium text-text-brand">
          See all
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {RECENT.map((r) => (
          <ListRow
            key={r.name}
            icon={r.icon}
            title={r.name}
            meta={r.meta}
            trailing={
              r.status === "queued" ? (
                <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-bg-subtle px-2.5 py-1 text-xs leading-4 font-medium text-text-secondary">
                  <FigmaIcon name="dot-queued" size={6} />
                  Queued
                </span>
              ) : (
                <StatusBadge outcome={r.status} />
              )
            }
          />
        ))}
      </ul>
    </Card>
  );
}

function YourReport() {
  return (
    <Card label="Your report" className="gap-1">
      <div className="flex items-center justify-between gap-2 pb-2">
        <h2 className="text-lg leading-[26px] tracking-[-0.3px] text-text-primary">Your report</h2>
        <div className="flex items-center gap-2">
          <SampleLabel />
          <p className="font-mono text-[13px] leading-[18px] font-medium text-text-tertiary">TC-R-20417</p>
        </div>
      </div>
      <ul>
        <ProcessStep state="done" title="Received">Today, 09:20</ProcessStep>
        <ProcessStep state="active" title="Under review">An analyst is comparing your photos</ProcessStep>
        <ProcessStep state="pending" title="Outcome shared">We&rsquo;ll notify you</ProcessStep>
      </ul>
    </Card>
  );
}

function SafetyAlerts() {
  return (
    <Card label="Safety alerts near you" className="gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-lg leading-[26px] tracking-[-0.3px] text-text-primary">Safety alerts near you</h2>
        <SampleLabel />
      </div>
      <ul className="flex flex-col gap-2">
        <ListRow bg="bg-danger-bg" iconBg="bg-bg-surface" icon="alert-triangle" title="Recall: cough syrup batch CS-0921" meta="Manufacturer recall · 2 days ago" />
        <ListRow iconBg="bg-suspicious-bg" icon="shield-alert" title="Fake perfume reports rising" meta="Moderated · Lagos markets · 5 days ago" />
      </ul>
    </Card>
  );
}
