import { ArrowRight, Check, Search } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/AppShell";
import { SearchCombobox } from "@/components/search/SearchCombobox";
import { buttonClasses } from "@/components/ui/Button";
import { SiteNav } from "./SiteNav";

/* Public website chrome and building blocks (Figma page "03 — Public Website v3"). */

/** Figma 42:11: the announcement above the landing page's nav. */
export function AnnouncementBar() {
  return (
    <div className="flex items-center justify-center gap-2 bg-bg-inverse px-5 py-3 text-center text-sm leading-5 text-white">
      <span>AgriScan is live: find out what&apos;s wrong with your cassava, maize or tomato from a photo</span>
      <Link href="/agriscan" className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand-accent hover:underline">
        Try it <ArrowRight size={14} aria-hidden />
      </Link>
    </div>
  );
}

/** Figma 42:18 */
export function SiteHeader() {
  return (
    <header className="relative z-20 mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4 px-5 py-5 md:px-10">
      <Logo />
      {/* Phones and tablets (Figma 47:285): a short "Start" pill beside the menu button. */}
      <Link href="/check" className={`${buttonClasses({ size: "md" })} -mr-2 ml-auto lg:hidden`}>
        Start
      </Link>
      <SiteNav />
      <div className="hidden items-center gap-3 lg:flex">
        <Link href="/sign-in" className="rounded-full px-3 py-2 text-sm leading-5 font-semibold text-text-primary hover:bg-bg-subtle">
          Sign in
        </Link>
        <Link href="/check" className={buttonClasses({ size: "md" })}>
          Start a check
        </Link>
      </div>
    </header>
  );
}

/** "◆ LABEL" (Figma eyebrow). */
export function SiteEyebrow({ children, inverse = false }: { children: ReactNode; inverse?: boolean }) {
  return (
    <p className={`label-mono flex items-center gap-2 ${inverse ? "text-brand-accent" : "text-brand-secondary"}`}>
      <span aria-hidden className="size-1.5 rotate-45 bg-current" />
      {children}
    </p>
  );
}

/** Page hero used by every website page except the landing page. */
export function SiteHero({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <section className="mx-auto flex w-full max-w-[1280px] flex-col gap-5 px-5 pt-14 pb-12 md:px-10 md:pt-24 md:pb-16">
      <SiteEyebrow>{eyebrow}</SiteEyebrow>
      <h1 className="max-w-4xl text-[40px] leading-[44px] tracking-[-2px] text-text-primary md:text-[64px] md:leading-[68px] md:tracking-[-3.2px]">{title}</h1>
      {children && <div className="max-w-3xl text-base leading-7 text-text-secondary md:text-lg md:leading-8">{children}</div>}
    </section>
  );
}

export function SiteSection({ children, className = "", tone = "canvas", id }: { children: ReactNode; className?: string; tone?: "canvas" | "subtle" | "surface" | "inverse"; id?: string }) {
  const bg = { canvas: "", subtle: "bg-bg-subtle", surface: "bg-bg-surface", inverse: "bg-bg-inverse text-white" }[tone];
  return (
    <section id={id} className={`${bg} scroll-mt-6`}>
      <div className={`mx-auto w-full max-w-[1280px] px-5 py-16 md:px-10 md:py-24 ${className}`}>{children}</div>
    </section>
  );
}

export function SectionTitle({ eyebrow, title, intro, inverse = false, center = false }: { eyebrow: string; title: ReactNode; intro?: ReactNode; inverse?: boolean; center?: boolean }) {
  return (
    <div className={`flex flex-col gap-4 ${center ? "items-center text-center" : ""}`}>
      <SiteEyebrow inverse={inverse}>{eyebrow}</SiteEyebrow>
      <h2 className={`max-w-3xl text-[32px] leading-9 tracking-[-1.4px] md:text-[48px] md:leading-[52px] md:tracking-[-2.4px] ${inverse ? "text-white" : "text-text-primary"}`}>{title}</h2>
      {intro && <p className={`max-w-2xl text-base leading-7 ${inverse ? "text-white/70" : "text-text-secondary"}`}>{intro}</p>}
    </div>
  );
}

/** Icon tile + title + text card (Figma "What you get", "Four things", …). */
export function FeatureCard({ icon, title, children, tone = "surface" }: { icon: ReactNode; title: string; children: ReactNode; tone?: "surface" | "subtle" }) {
  return (
    <div className={`flex flex-col gap-4 rounded-[24px] p-6 ${tone === "surface" ? "bg-bg-surface shadow-elevation-1" : "bg-bg-subtle"}`}>
      <span className="grid size-11 place-items-center rounded-xl bg-brand-tint text-text-brand">{icon}</span>
      <h3 className="text-lg leading-6 tracking-[-0.3px] text-text-primary">{title}</h3>
      <p className="text-sm leading-6 text-text-secondary md:text-base">{children}</p>
    </div>
  );
}

/** Marks illustrations of the product so nobody mistakes them for real results. */
export function ExampleTag({ children = "Example", inverse = false }: { children?: string; inverse?: boolean }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] leading-3 font-medium ${inverse ? "bg-white/10 text-white/80" : "bg-bg-subtle text-text-secondary"}`}>
      {children}
    </span>
  );
}

/** Search box that starts a check: a GET form to /search, plus a camera shortcut to the photo flow. */
export function CheckSearchBar({ variant = "light", id = "hero-search" }: { variant?: "light" | "cta"; id?: string }) {
  // Phones (Figma 47:285): a card with the field on top and the buttons below. From 640px: one pill-shaped row.
  return (
    <form
      action="/search"
      role="search"
      className="relative z-10 flex w-full max-w-[520px] flex-col gap-2 rounded-[28px] bg-bg-surface p-2 shadow-elevation-2 sm:h-[60px] sm:flex-row sm:items-center sm:rounded-full sm:pl-5"
    >
      {/* Suggestions open under this row on phones (above the buttons, clear of the keyboard) and under the whole bar from 640px. */}
      <div className="relative flex h-12 min-w-0 items-center gap-2 px-3 sm:static sm:h-auto sm:flex-1 sm:px-0">
        <Search size={18} aria-hidden className="shrink-0 text-text-tertiary" />
        <label htmlFor={id} className="sr-only">
          Product name or NAFDAC number
        </label>
        <SearchCombobox
          id={id}
          required
          placeholder="Product name or NAFDAC no."
          className="w-full min-w-0 flex-1 bg-transparent text-base leading-6 text-text-primary outline-none placeholder:text-text-tertiary"
        />
      </div>
      <div className="flex gap-2 sm:shrink-0">
        {variant === "light" && (
          <Link
            href="/check"
            className="tc-btn inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand-primary px-5 text-sm leading-5 font-semibold text-white shadow-glow-forest hover:bg-bg-inverse-2 sm:size-11 sm:flex-none sm:bg-bg-subtle sm:px-0 sm:text-text-primary sm:shadow-none sm:hover:bg-border-default"
          >
            <CameraGlyph />
            <span className="sm:sr-only">Take photos</span>
          </Link>
        )}
        {variant === "light" ? (
          <button
            type="submit"
            className={`${buttonClasses({ variant: "secondary", size: "lg" })} sm:border-transparent sm:bg-brand-primary sm:text-white sm:shadow-glow-forest sm:hover:bg-bg-inverse-2`}
          >
            <span className="sm:hidden">Check</span>
            <span className="hidden sm:inline">Check now</span>
          </button>
        ) : (
          <button type="submit" className={`${buttonClasses({ variant: "accent", size: "lg" })} flex-1 sm:flex-none`}>
            Check now
          </button>
        )}
      </div>
    </form>
  );
}

function CameraGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 8.5A1.5 1.5 0 015.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0120 8.5v9a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 17.5v-9z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}

export function CheckList({ items, inverse = false }: { items: string[]; inverse?: boolean }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((t) => (
        <li key={t} className={`flex items-start gap-2.5 text-sm leading-5 ${inverse ? "text-white/90" : "text-text-primary"}`}>
          <Check size={16} aria-hidden className={`mt-0.5 shrink-0 ${inverse ? "text-brand-accent" : "text-brand-secondary"}`} />
          {t}
        </li>
      ))}
    </ul>
  );
}

const FOOTER: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Products",
    links: [
      { label: "Verify", href: "/how-it-works" },
      { label: "MedSight", href: "/products/medsight" },
      { label: "AgriScan", href: "/products/agriscan" },
      { label: "For business", href: "/for-business" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Trust & safety", href: "/trust" },
      { label: "Contact", href: "/about#contact" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "How it works", href: "/how-it-works" },
      { label: "Recalls and alerts", href: "/recalls-and-alerts" },
      { label: "Business sign up", href: "/business/sign-up" },
      { label: "Business sign in", href: "/sign-in?next=/business" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Responsible AI", href: "/trust#responsible-ai" },
      { label: "Cookies", href: "/privacy#cookies" },
    ],
  },
];

/** Figma 45:740: closing call to action and footer, on every website page. */
export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-bg-inverse text-white">
      <div aria-hidden className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[900px] -translate-x-1/2 rounded-full bg-brand-secondary/25 blur-3xl" />
      <div className="relative mx-auto flex w-full max-w-[1280px] flex-col gap-16 px-5 pt-20 pb-10 md:px-10 md:pt-24">
        <div className="flex flex-col items-center gap-5 text-center">
          <h2 className="text-[36px] leading-10 tracking-[-1.8px] md:text-[64px] md:leading-[68px] md:tracking-[-3.2px]">Have a product in your hand right now?</h2>
          <p className="text-base leading-6 text-white/75">Start a free check. No account needed.</p>
          <CheckSearchBar variant="cta" id="footer-search" />
        </div>
        <div className="grid gap-10 md:grid-cols-[1.3fr_repeat(4,1fr)]">
          <div className="flex flex-col gap-4">
            <Logo inverse />
            <p className="max-w-60 text-sm leading-5 text-white/70">Evidence-led checks for products, medicines and crops. Built in Nigeria.</p>
          </div>
          {FOOTER.map((col) => (
            <div key={col.title} className="flex flex-col gap-3">
              <p className="label-mono text-brand-accent">{col.title}</p>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="text-sm leading-5 text-white/80 hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-xs leading-4 text-white/60 md:flex-row">
          <p>© 2026 TrueCheck. Results are informational assessments, not certification or medical advice.</p>
          <p>English · Nigeria</p>
        </div>
      </div>
    </footer>
  );
}
