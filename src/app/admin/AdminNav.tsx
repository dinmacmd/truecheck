"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const ITEMS = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/companies", label: "Companies" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/experts", label: "Expert requests" },
];

export function AdminNav() {
  return (
    <Suspense fallback={<NavList pathname="" />}>
      <LiveNavList />
    </Suspense>
  );
}

function LiveNavList() {
  return <NavList pathname={usePathname()} />;
}

function NavList({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Admin" className="-mx-1 flex gap-1 overflow-x-auto px-1">
      {ITEMS.map((i) => {
        const active = i.exact ? pathname === i.href : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm leading-5 font-semibold whitespace-nowrap ${active ? "bg-brand-primary text-white" : "text-text-primary hover:bg-bg-subtle"}`}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
