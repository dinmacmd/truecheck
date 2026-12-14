import Link from "next/link";
import type { ReactNode } from "react";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { NavTabs } from "./NavTabs";

/** Figma: Logo (9:31). */
export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/"
      className={`flex items-center gap-2.5 rounded-[10px] py-2.5 font-display text-xl leading-[26px] font-medium tracking-[-0.6px] ${
        inverse ? "text-white" : "text-text-brand"
      }`}
    >
      <span className={`grid size-[30px] place-items-center rounded-lg ${inverse ? "bg-white/10" : "bg-brand-primary"}`}>
        <FigmaIcon name="logo-mark" size={18} />
      </span>
      TrueCheck
    </Link>
  );
}

/** Figma: Top nav (59:13), shared by every desktop screen. */
export function AppHeader() {
  return (
    <header className="flex w-full items-center justify-between gap-4 bg-bg-canvas px-5 py-4 md:px-10">
      <div className="flex items-center gap-9">
        <div className="md:px-3.5">
          <Logo />
        </div>
        <nav aria-label="Main" className="hidden lg:block">
          <NavTabs />
        </nav>
      </div>
      <div className="flex items-center gap-2.5">
        <Link
          href="/search"
          className="hidden h-10 w-60 items-center gap-2 rounded-full bg-bg-surface px-3.5 text-sm leading-5 text-text-tertiary shadow-elevation-1 hover:text-text-secondary xl:flex"
        >
          <FigmaIcon name="search-16" size={16} />
          Search checks and alerts
        </Link>
        <button
          type="button"
          disabled
          title="Alerts are coming soon"
          aria-label="Alerts (coming soon)"
          className="hidden size-10 place-items-center rounded-full bg-bg-surface shadow-elevation-1 sm:grid"
        >
          <FigmaIcon name="bell" size={18} />
        </button>
        <Link
          href="/check"
          className="flex h-10 items-center justify-center gap-2 rounded-full bg-brand-primary px-4 text-sm leading-5 font-semibold text-white shadow-glow-forest hover:bg-bg-inverse-2"
        >
          <FigmaIcon name="plus" size={18} />
          New check
        </Link>
      </div>
    </header>
  );
}

/** Body: 1200px content column (Figma: 120px side padding on a 1440 frame). */
export function Page({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return (
    <>
      <AppHeader />
      <main className={`mx-auto w-full flex-1 px-5 pb-16 md:px-10 ${narrow ? "max-w-3xl" : "max-w-[1280px]"}`}>{children}</main>
    </>
  );
}

/** Figma: "← Home" back link above page titles (59:337). */
export function BackLink({ href, children = "Back" }: { href: string; children?: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 self-start rounded-full text-sm leading-5 font-medium text-text-secondary hover:text-text-primary">
      <FigmaIcon name="arrow-left" size={14} /> {children}
    </Link>
  );
}

/** Figma: back link + H1 (40/44, -2.6) + intro (Body/M), as on the flow screens (59:336). */
export function PageTitle({ back, title, children }: { back?: { href: string; label: string }; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {back && <BackLink href={back.href}>{back.label}</BackLink>}
      <h1 className="text-[32px] leading-9 tracking-[-1.6px] text-text-primary md:text-[40px] md:leading-[44px] md:tracking-[-2.6px]">{title}</h1>
      {children && <p className="text-base leading-6 text-text-secondary">{children}</p>}
    </div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="label-mono text-brand-secondary">{children}</p>;
}
