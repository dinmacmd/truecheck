"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { label: "Home", href: "/", match: (p: string) => p === "/" },
  { label: "Check", href: "/check", match: (p: string) => /^\/(check|scan|search|result)(\/|$)/.test(p) },
  // Not built yet (Phase 2+). Shown so the nav matches the design, but not clickable.
  { label: "History", href: null, match: () => false },
  { label: "Reports", href: null, match: () => false },
  { label: "Alerts", href: null, match: () => false },
] as const;

const BASE = "rounded-full px-3.5 py-2 text-sm leading-5 whitespace-nowrap";

export function NavTabs() {
  const pathname = usePathname();
  return (
    <ul className="flex items-center gap-1">
      {TABS.map((t) => {
        const active = t.match(pathname);
        if (!t.href) {
          return (
            <li key={t.label}>
              <span aria-disabled="true" title="Coming soon" className={`${BASE} block cursor-default font-medium text-text-primary/60`}>
                {t.label}
              </span>
            </li>
          );
        }
        return (
          <li key={t.label}>
            <Link
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`${BASE} block ${
                active ? "bg-brand-primary font-semibold text-white" : "font-medium text-text-primary hover:bg-bg-subtle"
              }`}
            >
              {t.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
