"use client";

import { BarChart3, Code2, CreditCard, Flag, LayoutGrid, Package, Radar, Settings, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

const MAIN = [
  { href: "/business", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/business/products", label: "Products", icon: Package },
  { href: "/business/monitoring", label: "Monitoring", icon: Radar },
  { href: "/business/reports", label: "Reports", icon: Flag, badge: true },
  { href: "/business/analytics", label: "Analytics", icon: BarChart3 },
] as const;
const WORKSPACE = [
  { href: "/business/team", label: "Team", icon: Users },
  { href: "/business/developers", label: "API & integrations", icon: Code2 },
  { href: "/business/billing", label: "Billing", icon: CreditCard },
  { href: "/business/settings", label: "Settings", icon: Settings },
] as const;

/** Figma: business sidebar (38:9). The active item streams in on dynamic routes (see NavTabs). */
export function BusinessNav({ reportsBadge }: { reportsBadge?: ReactNode }) {
  return (
    <Suspense fallback={<NavList pathname="" reportsBadge={reportsBadge} />}>
      <LiveNavList reportsBadge={reportsBadge} />
    </Suspense>
  );
}

function LiveNavList({ reportsBadge }: { reportsBadge?: ReactNode }) {
  return <NavList pathname={usePathname()} reportsBadge={reportsBadge} />;
}

function NavList({ pathname, reportsBadge }: { pathname: string; reportsBadge?: ReactNode }) {
  const item = (it: { href: string; label: string; icon: typeof Flag; exact?: boolean; badge?: boolean }) => {
    const active = it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(`${it.href}/`);
    const Icon = it.icon;
    return (
      <li key={it.href}>
        <Link
          href={it.href}
          aria-current={active ? "page" : undefined}
          className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm leading-5 whitespace-nowrap ${
            active ? "bg-brand-accent font-semibold text-bg-inverse" : "font-medium text-white/80 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Icon size={16} aria-hidden />
          <span className="flex-1">{it.label}</span>
          {it.badge && reportsBadge}
        </Link>
      </li>
    );
  };
  return (
    <nav aria-label="Business" className="flex gap-6 lg:flex-col">
      <ul className="flex gap-1 lg:flex-col">{MAIN.map(item)}</ul>
      <div className="flex gap-1 lg:flex-col">
        <p className="label-mono hidden px-3 pb-1 text-white/50 lg:block">Workspace</p>
        <ul className="flex gap-1 lg:flex-col">{WORKSPACE.map(item)}</ul>
      </div>
    </nav>
  );
}
