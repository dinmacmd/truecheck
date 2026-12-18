import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { SearchCombobox } from "@/components/search/SearchCombobox";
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
        {/* A real search field (it used to be a link styled as one, so typing did nothing). */}
        <form
          action="/search"
          role="search"
          className="relative hidden h-10 w-60 items-center gap-2 rounded-full bg-bg-surface px-3.5 shadow-elevation-1 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand-secondary xl:flex"
        >
          <FigmaIcon name="search-16" size={16} />
          <label htmlFor="app-search" className="sr-only">
            Search registered products by name or NAFDAC number
          </label>
          <SearchCombobox
            id="app-search"
            required
            placeholder="Search registered products"
            popupClassName="right-0 w-[min(420px,calc(100vw-2.5rem))]"
            className="h-full w-full min-w-0 flex-1 bg-transparent text-sm leading-5 text-text-primary outline-none placeholder:text-text-tertiary [&::-webkit-search-cancel-button]:hidden"
          />
        </form>
        <Link
          href="/check"
          className="tc-btn flex h-10 items-center justify-center gap-2 rounded-full bg-brand-primary px-4 text-sm leading-5 font-semibold text-white shadow-glow-forest hover:bg-bg-inverse-2"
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
