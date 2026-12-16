import {
  BarChart3,
  Check,
  Clock,
  FileText,
  Flag,
  History,
  LayoutGrid,
  Leaf,
  Link2,
  MapPin,
  Pill,
  ScanLine,
  ShieldCheck,
  Sprout,
  TriangleAlert,
} from "lucide-react";
import type { ReactNode } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ExampleTag } from "./Site";

/*
 * Illustrations of the product for the website. They show how the app presents evidence; every one is
 * marked "Example" so nobody mistakes it for a real result about a real product.
 */

function Row({ tone, title, sub, status }: { tone: "match" | "warn"; title: string; sub: string; status: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[14px] bg-bg-subtle px-3.5 py-3">
      <span className={`grid size-8 shrink-0 place-items-center rounded-[10px] ${tone === "match" ? "bg-verified-bg text-verified" : "bg-suspicious-bg text-suspicious"}`}>
        {tone === "match" ? <ShieldCheck size={16} aria-hidden /> : <TriangleAlert size={16} aria-hidden />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="truncate text-sm leading-5 font-medium text-text-primary">{title}</span>
          <span className={`shrink-0 text-xs leading-4 font-semibold ${tone === "match" ? "text-verified" : "text-suspicious"}`}>{status}</span>
        </span>
        <span className="truncate text-xs leading-4 text-text-secondary">{sub}</span>
      </span>
    </div>
  );
}

/** Figma 42:97: product window and phone on a lime field. */
export function HeroVisual() {
  return (
    <div className="relative mx-auto aspect-[544/600] w-full max-w-[544px]">
      <div aria-hidden className="absolute inset-y-0 right-0 left-[3%] rounded-[32px] bg-gradient-to-br from-brand-accent via-[#dff58f] to-[#eef8d2]" />
      <div className="absolute top-[12%] left-0 flex w-[88%] overflow-hidden rounded-[20px] bg-bg-surface shadow-elevation-3">
        <div aria-hidden className="flex w-12 shrink-0 flex-col items-center gap-4 bg-bg-inverse py-4 text-white/60">
          <span className="grid size-7 place-items-center rounded-lg bg-brand-accent text-bg-inverse">
            <ShieldCheck size={15} />
          </span>
          <LayoutGrid size={16} />
          <ScanLine size={16} className="text-brand-accent" />
          <Pill size={16} />
          <Sprout size={16} />
          <History size={16} />
          <Flag size={16} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs leading-4 font-semibold text-text-primary">Verification report</p>
            <ExampleTag />
          </div>
          <StatusBadge outcome="suspicious" />
          <p className="font-display text-lg leading-6 tracking-[-0.4px] text-text-primary">We found differences that need attention</p>
          <div className="flex flex-col gap-2">
            <Row tone="match" title="NAFDAC number" sub="Registered to this product" status="Match" />
            <Row tone="warn" title="Tamper seal" sub="Differs from the maker's photo" status="Differs" />
            <Row tone="warn" title="Batch print" sub="Printed lower than on genuine packs" status="Differs" />
          </div>
        </div>
      </div>
      <div className="absolute right-[3%] bottom-[6%] flex w-[36%] flex-col items-center gap-3 rounded-[28px] bg-bg-inverse p-3 pb-4 shadow-elevation-3">
        <div className="grid aspect-[3/4] w-full place-items-center rounded-[18px] bg-bg-inverse-2">
          <div className="grid h-[70%] w-[70%] place-items-center rounded-xl border-2 border-dashed border-brand-accent/80">
            <div className="h-[70%] w-[42%] rounded-lg bg-[#f1f1e8]" />
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-accent px-2.5 py-1 text-[11px] leading-3 font-semibold text-bg-inverse">
          <Check size={12} aria-hidden /> Good light
        </span>
        <span aria-hidden className="size-10 rounded-full border-4 border-white/30 bg-white" />
      </div>
    </div>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-col gap-3 rounded-[18px] bg-bg-surface p-4 shadow-elevation-2 ${className}`}>{children}</div>;
}

export function VerifyCardVisual() {
  return (
    <Card>
      <div className="flex items-center gap-2">
        <StatusBadge outcome="verified" />
        <span className="truncate text-sm leading-5 font-medium text-text-primary">Full cream milk powder 400 g</span>
        <span className="ml-auto">
          <ExampleTag />
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {["Front", "Batch", "Seal", "Barcode"].map((s) => (
          <div key={s} className="flex flex-col items-center gap-1">
            <span className="grid aspect-square w-full place-items-center rounded-xl bg-bg-inverse text-white">
              <Check size={18} aria-hidden />
            </span>
            <span className="text-[11px] leading-3 text-text-secondary">{s}</span>
          </div>
        ))}
      </div>
      <Row tone="match" title="Packaging print" sub="Matches the maker's reference" status="Match" />
    </Card>
  );
}

export function MedSightCardVisual() {
  const rows: [string, string, boolean][] = [
    ["NAFDAC no.", "Registered", true],
    ["Batch", "No alert found", true],
    ["Expiry", "In date", true],
    ["NAFDAC alerts", "None for this number", true],
  ];
  return (
    <Card>
      <div className="flex items-center gap-2.5">
        <span className="grid size-9 place-items-center rounded-[10px] bg-inconclusive-bg text-inconclusive">
          <Link2 size={16} aria-hidden />
        </span>
        <span className="flex flex-col">
          <span className="text-sm leading-5 font-semibold text-text-primary">Antimalarial tablets</span>
          <span className="text-xs leading-4 text-text-secondary">Artemether / Lumefantrine</span>
        </span>
        <span className="ml-auto">
          <ExampleTag />
        </span>
      </div>
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-center justify-between rounded-xl bg-bg-subtle px-3.5 py-2.5 text-xs leading-4">
          <span className="text-text-secondary">{k}</span>
          <span className="flex items-center gap-1 font-mono font-medium text-text-primary">
            {v} <Check size={12} aria-hidden className="text-verified" />
          </span>
        </div>
      ))}
    </Card>
  );
}

export function AgriScanCardVisual() {
  return (
    <Card>
      <div className="relative h-28 overflow-hidden rounded-xl bg-bg-inverse">
        <Leaf aria-hidden className="absolute -top-3 left-6 size-32 rotate-[-20deg] text-[#4f9a3c]" />
        <Leaf aria-hidden className="absolute -top-6 right-4 size-36 rotate-[30deg] text-[#3f8a33]" />
        <span aria-hidden className="absolute top-8 left-24 size-3 rounded-full bg-[#e8d36a]" />
        <span aria-hidden className="absolute top-14 right-20 size-2.5 rounded-full bg-[#e8d36a]" />
      </div>
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-suspicious-bg px-2 py-1 text-[11px] leading-3 font-semibold text-suspicious">Most likely</span>
        <span className="text-sm leading-5 font-medium text-text-primary">Cassava mosaic disease</span>
        <span className="ml-auto">
          <ExampleTag />
        </span>
      </div>
      <p className="text-xs leading-4 text-text-secondary">A strong match, not a confirmed diagnosis</p>
    </Card>
  );
}

export function BusinessCardVisual() {
  const bars = [14, 18, 15, 22, 20, 27, 24, 31, 29, 36, 34, 45, 42, 52];
  return (
    <Card>
      <div className="flex items-center justify-between">
        <span className="text-xs leading-4 font-semibold text-text-primary">Suspicious checks · last 30 days</span>
        <ExampleTag />
      </div>
      <div aria-hidden className="flex h-24 items-end gap-1.5">
        {bars.map((h, i) => (
          <span key={i} className={`flex-1 rounded-t ${i > 9 ? "bg-brand-secondary" : "bg-brand-accent"}`} style={{ height: `${h * 1.8}%` }} />
        ))}
      </div>
      <div className="flex items-center gap-2 rounded-xl bg-danger-bg px-3 py-2 text-xs leading-4 text-danger-fg">
        <MapPin size={14} aria-hidden /> New hotspot: a Lagos market, 6 reports this week
      </div>
    </Card>
  );
}

/* Feature panels for "Spot a fake before it reaches your skin" (Figma 43:340). */

function PhotoTile({ label, dark }: { label: string; dark?: boolean }) {
  return (
    <div className="flex w-[42%] flex-col gap-2 rounded-[18px] bg-bg-surface p-3 shadow-elevation-2">
      <div className={`grid aspect-[196/170] place-items-center rounded-xl ${dark ? "bg-bg-inverse" : "bg-[#e9ecdd]"}`}>
        <div className="flex h-[78%] w-[36%] flex-col items-center gap-1">
          <span className={`h-[16%] w-[56%] rounded ${dark ? "border border-dashed border-brand-accent bg-brand-accent/80" : "bg-brand-accent"}`} />
          <span className={`w-full flex-1 rounded-lg ${dark ? "bg-[#f1f1e8]" : "bg-[#f7f7f0]"}`} />
        </div>
      </div>
      <span className="text-xs leading-4 font-medium text-text-primary">{label}</span>
    </div>
  );
}

export function VerifyFeatureVisual({ step }: { step: 0 | 1 | 2 | 3 }) {
  const result: Record<number, { title: string; sub: string; tone: "match" | "warn"; status: string }> = {
    0: { title: "Photo is sharp and well lit", sub: "Checked on your phone before upload", tone: "match", status: "Ready" },
    1: { title: "Tamper seal differs", sub: "Stripes shorter and lighter than on the reference", tone: "warn", status: "Differs" },
    2: { title: "NAFDAC number registered", sub: "To this product in the Greenbook snapshot", tone: "match", status: "Match" },
    3: { title: "3 approved reports for this batch", sub: "Checked by a moderator before they count", tone: "warn", status: "Reports" },
  };
  const r = result[step];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="absolute top-5 right-5">
        <ExampleTag />
      </div>
      <div className="flex w-full justify-center gap-6">
        <PhotoTile label="Your photo" dark />
        {step === 1 && <PhotoTile label="Maker's reference" />}
      </div>
      <div className="w-full max-w-sm rounded-[18px] bg-bg-surface p-3 shadow-elevation-3">
        <Row tone={r.tone} title={r.title} sub={r.sub} status={r.status} />
      </div>
    </div>
  );
}

/* Business panels (Figma 45:223): a map of example hotspots and other views. */

const HOTSPOTS = [
  { name: "Kano", n: 41, x: 62, y: 22 },
  { name: "FCT", n: 29, x: 56, y: 50 },
  { name: "Oyo", n: 17, x: 25, y: 61 },
  { name: "Lagos", n: 82, x: 31, y: 75, hot: true },
  { name: "Rivers", n: 33, x: 50, y: 85 },
];

export function BusinessFeatureVisual({ step }: { step: 0 | 1 | 2 | 3 }) {
  return (
    <div className="relative h-full w-full overflow-hidden p-6">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,rgba(198,242,78,0.18),transparent_45%),radial-gradient(circle_at_85%_10%,rgba(45,138,78,0.35),transparent_40%)]" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:26px_26px]" />
      <div className="absolute top-5 left-5">
        <ExampleTag inverse>Sample data</ExampleTag>
      </div>
      {step === 1 &&
        HOTSPOTS.map((h) => (
          <span key={h.name} className="absolute flex items-center gap-2" style={{ left: `${h.x}%`, top: `${h.y}%` }}>
            <span className={`size-2.5 rounded-full ${h.hot ? "bg-[#f59e42] shadow-[0_0_18px_6px_rgba(245,158,66,0.45)]" : "bg-brand-accent shadow-[0_0_14px_4px_rgba(198,242,78,0.4)]"}`} />
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] leading-4 text-white">
              {h.name} · {h.n}
            </span>
          </span>
        ))}
      <div className="absolute inset-x-6 bottom-6 flex justify-end">
        <div className="flex max-w-xs items-start gap-3 rounded-[14px] bg-bg-surface p-3 shadow-elevation-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-danger-bg text-danger-fg">
            {step === 0 ? <FileText size={16} aria-hidden /> : step === 2 ? <Flag size={16} aria-hidden /> : step === 3 ? <BarChart3 size={16} aria-hidden /> : <MapPin size={16} aria-hidden />}
          </span>
          <span className="flex flex-col">
            <span className="text-sm leading-5 font-semibold text-text-primary">
              {["Reference photos added", "New hotspot in a Lagos market", "Report under investigation", "API key in use"][step]}
            </span>
            <span className="text-xs leading-4 text-text-secondary">
              {
                [
                  "Front, batch code and seal for each product",
                  "6 suspicious checks this week",
                  "Seal differs from reference · Lagos",
                  "Your systems ask for reports and alerts",
                ][step]
              }
            </span>
          </span>
        </div>
      </div>
      {step !== 1 && (
        <div className="absolute inset-x-6 top-16 flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 rounded-[12px] bg-white/5 px-3 py-2.5 text-white/80">
              <Clock size={14} aria-hidden className="text-brand-accent" />
              <span className="h-2 flex-1 rounded-full bg-white/15" />
              <span className="h-2 w-10 rounded-full bg-brand-accent/60" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
