import Form from "next/form";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { Page } from "@/components/layout/AppShell";
import { FigmaIcon, type FigmaIconName } from "@/components/ui/FigmaIcon";
import { formatIsoDate, snapshotLabel } from "@/lib/data/greenbook";
import { getRepo } from "@/lib/data/repo";
import { StatusPill, type ReportListRow } from "@/app/reports/ReportsList";
import { getProfile, getSessionUser, type Interest } from "@/lib/auth";
import { alertSourceLabel, formatAlertDate, listAlerts } from "@/lib/data/alerts";
import { userClient } from "@/lib/supabase/server";

/* Figma: C-D01 · Home — Desktop (59:12) */

const CHIP = "flex items-center gap-2 rounded-full bg-white/70 px-3.5 py-2.5 text-sm leading-5 font-semibold text-text-primary";

const METHODS: { label: string; icon: FigmaIconName; href: string }[] = [
  { label: "Take photos", icon: "camera", href: "/check" },
  { label: "Scan a code", icon: "barcode", href: "/scan" },
  { label: "Upload photos", icon: "upload", href: "/check" },
  { label: "Search by name", icon: "search-16", href: "/search" },
];

const MODULES: { id: Interest; title: string; body: string; icon: FigmaIconName; gradient: string; href: string }[] = [
  { id: "products", title: "Verify a product", body: "Skincare, food, electronics and more", icon: "shield-check", gradient: "rgb(237 247 189)", href: "/check" },
  { id: "medicines", title: "MedSight", body: "Registration, expiry and recalls", icon: "pill-22", gradient: "rgb(212 242 219)", href: "/medsight" },
  { id: "crops", title: "AgriScan", body: "Crop problems and what to do", icon: "sprout", gradient: "rgb(224 237 204)", href: "/agriscan" },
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

        <Suspense fallback={<Modules order={[]} />}>
          <PersonalModules />
        </Suspense>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          <Suspense fallback={<RecentlyRegisteredShell />}>
            <RecentlyRegistered />
          </Suspense>
          <div className="flex flex-col gap-5">
            <Suspense fallback={<Card label="Your reports" className="h-48 animate-pulse">{null}</Card>}>
              <YourReport />
            </Suspense>
            <Suspense fallback={<Card label="Safety alerts" className="h-56 animate-pulse">{null}</Card>}>
              <SafetyAlerts />
            </Suspense>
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
            placeholder="Medicine name or NAFDAC number"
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
              <Link href={m.href} className={`${CHIP} hover:bg-white`}>
                <FigmaIcon name={m.icon} size={16} />
                {m.label}
              </Link>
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

/** Modules in the order chosen at onboarding ("What will you check most?"), then the rest. */
async function PersonalModules() {
  const profile = await getProfile();
  return <Modules order={profile?.interests ?? []} />;
}

function Modules({ order }: { order: Interest[] }) {
  const sorted = [...MODULES].sort((a, b) => {
    const ia = order.indexOf(a.id);
    const ib = order.indexOf(b.id);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {sorted.map((m) => (
        <ModuleCard key={m.id} {...m} />
      ))}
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
  return (
    <Link href={href} className={`${cls} transition hover:shadow-elevation-1`} style={style}>
      {inner}
    </Link>
  );
}

function Card({ children, className = "", label }: { children: ReactNode; className?: string; label: string }) {
  return (
    <section aria-label={label} className={`flex flex-col rounded-[24px] bg-bg-surface p-6 shadow-elevation-1 ${className}`}>
      {children}
    </section>
  );
}

/** Real data: the newest approvals in the NAFDAC Greenbook snapshot. (Check history needs accounts, Phase 2.) */
async function RecentlyRegistered() {
  const repo = getRepo();
  const [snapshot, products] = await Promise.all([
    repo.getSnapshot().catch(() => null),
    repo.listRecentProducts({ limit: 4 }).catch(() => []),
  ]);
  return (
    <RecentlyRegisteredShell source={snapshot ? snapshotLabel(snapshot) : null}>
      {products.length === 0 ? (
        <p className="rounded-2xl bg-bg-canvas px-4 py-3.5 text-sm leading-5 text-text-secondary">
          The NAFDAC register hasn&apos;t been imported on this server yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {products.map((p) => (
            <li key={p.id}>
              <Link href={`/check?product=${p.id}`} className="flex items-center gap-3.5 rounded-2xl bg-bg-canvas px-4 py-3.5 hover:bg-bg-subtle">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-bg-subtle">
                  <FigmaIcon name={/drug|vaccine|herbal/i.test(p.category) ? "pill-18" : "package"} size={18} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm leading-5 font-semibold text-text-primary">{p.name}</span>
                  <span className="text-xs leading-4 text-text-secondary">
                    {p.brand}
                    {p.registration.approvalDate ? ` · approved ${formatIsoDate(p.registration.approvalDate)}` : ""}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-bg-surface px-2.5 py-1 font-mono text-xs leading-4 font-medium text-text-primary">
                  {p.registration.nrn}
                </span>
                <FigmaIcon name="chevron-right" size={16} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </RecentlyRegisteredShell>
  );
}

function RecentlyRegisteredShell({ source = null, children }: { source?: string | null; children?: ReactNode }) {
  return (
    <Card label="Recently registered with NAFDAC" className="gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5">
        <h2 className="text-2xl leading-[30px] tracking-[-0.7px] text-text-primary">Recently registered</h2>
        <Link href="/search" className="flex h-8 items-center rounded-full px-3 text-sm leading-5 font-medium text-text-brand hover:bg-bg-subtle">
          Search the register
        </Link>
      </div>
      {children ?? <div className="h-[296px] animate-pulse rounded-2xl bg-bg-canvas" aria-hidden />}
      {source && <p className="pt-1 text-xs leading-4 text-text-tertiary">Source: {source}</p>}
    </Card>
  );
}

/** The signed-in person's latest report, or a way to send one. */
async function YourReport() {
  const user = await getSessionUser();
  const latest = user
    ? ((
        await (await userClient())
          .from("reports")
          .select("id, reference, product_name, created_at, status, company_status, company_id")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)
      ).data?.[0] as ReportListRow | undefined)
    : undefined;
  return (
    <Card label="Your reports" className="gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg leading-[26px] tracking-[-0.3px] text-text-primary">Your reports</h2>
        {latest && (
          <Link href="/reports" className="text-sm leading-5 font-medium text-text-brand hover:underline">
            See all
          </Link>
        )}
      </div>
      {latest ? (
        <Link href={`/reports/${latest.id}`} className="flex items-center gap-3 rounded-2xl bg-bg-canvas px-4 py-3.5 hover:bg-bg-subtle">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-sm leading-5 font-semibold text-text-primary">{latest.product_name}</span>
            <span className="font-mono text-xs leading-4 text-text-secondary">{latest.reference}</span>
          </span>
          <StatusPill row={latest} />
        </Link>
      ) : (
        <p className="text-sm leading-5 text-text-secondary">
          {user ? "If something doesn't look right, report it. A moderator reads every report." : "Sign in to report a product and follow what happens to it."}
        </p>
      )}
      <Link href="/reports/new" className="flex h-10 w-fit items-center gap-2 rounded-full border border-border-default bg-bg-surface px-4 text-sm leading-5 font-semibold text-text-primary hover:bg-bg-subtle">
        <FigmaIcon name="flag" size={16} />
        Report a product
      </Link>
    </Card>
  );
}

/** Real alerts: for the person's state when they've chosen one and there are some, otherwise the newest. */
async function SafetyAlerts() {
  const profile = await getProfile();
  const state = profile?.state ?? null;
  const local = state ? (await listAlerts({ state, pageSize: 3 })).alerts : [];
  const alerts = local.length ? local : (await listAlerts({ pageSize: 3 })).alerts;
  const title = local.length && state ? `Alerts in ${state === "FCT" ? "FCT Abuja" : state}` : "Latest safety alerts";
  return (
    <Card label={title} className="gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-lg leading-[26px] tracking-[-0.3px] text-text-primary">{title}</h2>
        <Link href={local.length && state ? `/alerts?state=${encodeURIComponent(state)}` : "/alerts"} className="text-sm leading-5 font-medium text-text-brand hover:underline">
          See all
        </Link>
      </div>
      {alerts.length ? (
        <ul className="flex flex-col gap-2">
          {alerts.map((a) => (
            <li key={a.id}>
              <Link href={`/alerts/${a.id}`} className={`flex items-center gap-3.5 rounded-2xl px-4 py-3.5 hover:brightness-[0.98] ${a.severity === "danger" ? "bg-danger-bg" : "bg-bg-canvas"}`}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-bg-surface">
                  <FigmaIcon name={a.severity === "danger" ? "alert-triangle" : "shield-alert"} size={18} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="line-clamp-2 text-sm leading-5 font-semibold text-text-primary">{a.title}</span>
                  <span className="text-xs leading-4 text-text-secondary">
                    {alertSourceLabel(a)} · {formatAlertDate(a.publishedAt)}
                  </span>
                </span>
                <FigmaIcon name="chevron-right" size={16} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm leading-5 text-text-secondary">No alerts to show.</p>
      )}
      {!state && profile && (
        <Link href="/account" className="text-xs leading-4 font-medium text-text-brand hover:underline">
          Add your state to see alerts near you
        </Link>
      )}
    </Card>
  );
}
