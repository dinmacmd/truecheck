"use client";

import { Bell, Flag, History, Home, ScanLine } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

export const APP_TABS = [
  { label: "Home", href: "/app", icon: Home, match: (p: string) => p === "/app" },
  { label: "Check", href: "/check", icon: ScanLine, match: (p: string) => /^\/(check|scan|search|result|medsight|agriscan)(\/|$)/.test(p) },
  { label: "History", href: "/history", icon: History, match: (p: string) => p.startsWith("/history") },
  { label: "Reports", href: "/reports", icon: Flag, match: (p: string) => p.startsWith("/reports") },
  { label: "Alerts", href: "/alerts", icon: Bell, match: (p: string) => p.startsWith("/alerts") },
] as const;

const BASE = "block rounded-full px-3.5 py-2 text-sm leading-5 whitespace-nowrap";

/*
 * The active tab comes from the URL. On dynamic routes that's only known at request time, so each nav renders
 * without an active tab first (inside Suspense) and the live one streams in.
 */

/** Figma: Top nav tabs (59:13). */
export function NavTabs() {
  return (
    <Suspense fallback={<TabList pathname="" />}>
      <LiveTabList />
    </Suspense>
  );
}

function LiveTabList() {
  return <TabList pathname={usePathname()} />;
}

function TabList({ pathname }: { pathname: string }) {
  return (
    <ul className="flex items-center gap-1">
      {APP_TABS.map((t) => {
        const active = t.match(pathname);
        return (
          <li key={t.label}>
            <Link
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`${BASE} ${active ? "bg-brand-primary font-semibold text-white" : "font-medium text-text-primary hover:bg-bg-subtle"}`}
            >
              {t.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Bottom tab bar on phones and tablets, where the top tabs don't fit. */
export function MobileTabBar() {
  return (
    <Suspense fallback={<BottomBar pathname="" />}>
      <LiveBottomBar />
    </Suspense>
  );
}

function LiveBottomBar() {
  return <BottomBar pathname={usePathname()} />;
}

function BottomBar({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-border-default bg-bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {APP_TABS.map((t) => {
          const active = t.match(pathname);
          const Icon = t.icon;
          return (
            <li key={t.label}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] leading-4 ${
                  active ? "font-semibold text-text-brand" : "font-medium text-text-secondary"
                }`}
              >
                <span className={`grid h-7 w-12 place-items-center rounded-full ${active ? "bg-brand-accent" : ""}`}>
                  <Icon size={18} aria-hidden />
                </span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
