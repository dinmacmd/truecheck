import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { AccountArea, AccountAreaFallback } from "./AccountArea";
import { MobileTabBar, NavTabs } from "./NavTabs";
import { OfflineBanner } from "./OfflineBanner";
import { Logo } from "./PageParts";

export { BackLink, Eyebrow, Logo, PageTitle } from "./PageParts";

/** Figma: Top nav (59:13), shared by every desktop screen. */
export function AppHeader() {
  return (
    <header className="flex w-full items-center justify-between gap-4 bg-bg-canvas px-5 py-4 md:px-10">
      <div className="flex items-center gap-9">
        <div className="md:px-3.5">
          <Logo href="/app" />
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
          Search registered products
        </Link>
        <Link
          href="/check"
          className="flex h-10 items-center justify-center gap-2 rounded-full bg-brand-primary px-4 text-sm leading-5 font-semibold text-white shadow-glow-forest hover:bg-bg-inverse-2"
        >
          <FigmaIcon name="plus" size={18} />
          <span className="hidden sm:inline">New check</span>
          <span className="sm:hidden">Check</span>
        </Link>
        <Suspense fallback={<AccountAreaFallback />}>
          <AccountArea />
        </Suspense>
      </div>
    </header>
  );
}

/** Body: 1200px content column (Figma: 120px side padding on a 1440 frame). */
export function Page({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return (
    <>
      <AppHeader />
      <OfflineBanner />
      <main className={`mx-auto w-full flex-1 px-5 pb-28 md:px-10 lg:pb-16 ${narrow ? "max-w-3xl" : "max-w-[1280px]"}`}>{children}</main>
      <MobileTabBar />
    </>
  );
}
