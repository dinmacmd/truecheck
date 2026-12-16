"use client";

import { ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Website navigation (Figma 42:18). Dropdowns open on click, close on Escape, outside click and navigation. */

export interface NavItem {
  label: string;
  href?: string;
  items?: { label: string; href: string; note: string }[];
}

export const SITE_NAV: NavItem[] = [
  {
    label: "Products",
    items: [
      { label: "TrueCheck Verify", href: "/how-it-works", note: "Check any product from photos" },
      { label: "MedSight", href: "/products/medsight", note: "Registration, expiry and NAFDAC alerts" },
      { label: "AgriScan", href: "/products/agriscan", note: "What's wrong with your crop" },
      { label: "TrueCheck for Business", href: "/for-business", note: "Reference packaging and reports" },
    ],
  },
  {
    label: "Who it's for",
    items: [
      { label: "Shoppers", href: "/app", note: "Check before you buy" },
      { label: "Patients and carers", href: "/products/medsight", note: "Medicines you take" },
      { label: "Farmers", href: "/products/agriscan", note: "Crops you grow" },
      { label: "Brands and manufacturers", href: "/for-business", note: "Protect your products" },
    ],
  },
  { label: "Trust & safety", href: "/trust" },
  { label: "For business", href: "/for-business" },
  {
    label: "Resources",
    items: [
      { label: "How it works", href: "/how-it-works", note: "From photos to evidence" },
      { label: "Recalls and alerts", href: "/recalls-and-alerts", note: "NAFDAC notices and confirmed fakes" },
      { label: "About and contact", href: "/about", note: "Who we are, talk to us" },
      { label: "Privacy", href: "/privacy", note: "What we keep and why" },
    ],
  },
];

function Dropdown({ item, open, onToggle }: { item: NavItem; open: boolean; onToggle: () => void }) {
  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex items-center gap-1 rounded-full px-1 py-1 text-sm leading-5 font-medium text-text-primary hover:text-brand-secondary"
      >
        {item.label}
        <ChevronDown size={14} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute top-full left-1/2 z-30 mt-3 w-72 -translate-x-1/2 animate-rise rounded-[20px] bg-bg-surface p-2 shadow-elevation-3">
          {item.items!.map((s) => (
            <Link key={s.href + s.label} href={s.href} className="flex flex-col gap-0.5 rounded-[14px] px-3.5 py-2.5 hover:bg-bg-subtle">
              <span className="text-sm leading-5 font-semibold text-text-primary">{s.label}</span>
              <span className="text-xs leading-4 text-text-secondary">{s.note}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [lastPath, setLastPath] = useState(pathname);

  // Close menus when the route changes (adjusting state during render, not in an effect).
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(null);
    setMobile(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setMobile(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  return (
    <div ref={ref} className="contents">
      <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
        {SITE_NAV.map((item) =>
          item.items ? (
            <Dropdown key={item.label} item={item} open={open === item.label} onToggle={() => setOpen(open === item.label ? null : item.label)} />
          ) : (
            <Link
              key={item.label}
              href={item.href!}
              aria-current={pathname === item.href ? "page" : undefined}
              className="text-sm leading-5 font-medium text-text-primary hover:text-brand-secondary aria-[current=page]:text-brand-secondary"
            >
              {item.label}
            </Link>
          ),
        )}
      </nav>

      <button
        type="button"
        aria-expanded={mobile}
        aria-controls="site-mobile-menu"
        onClick={() => setMobile((m) => !m)}
        className="grid size-10 place-items-center rounded-full bg-bg-surface shadow-elevation-1 lg:hidden"
      >
        {mobile ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
        <span className="sr-only">{mobile ? "Close menu" : "Open menu"}</span>
      </button>

      {mobile && (
        <div id="site-mobile-menu" className="absolute inset-x-0 top-full z-30 border-t border-border-default bg-bg-canvas px-5 pt-2 pb-6 shadow-elevation-2 lg:hidden">
          <ul className="flex flex-col">
            {SITE_NAV.flatMap((item) =>
              item.items
                ? [
                    <li key={item.label} className="pt-4 pb-1">
                      <p className="label-mono text-text-tertiary">{item.label}</p>
                    </li>,
                    ...item.items.map((s) => (
                      <li key={item.label + s.label}>
                        <Link href={s.href} className="block py-2.5 text-base leading-6 font-medium text-text-primary">
                          {s.label}
                        </Link>
                      </li>
                    )),
                  ]
                : [
                    <li key={item.label} className="pt-3">
                      <Link href={item.href!} className="block py-2.5 text-base leading-6 font-medium text-text-primary">
                        {item.label}
                      </Link>
                    </li>,
                  ],
            )}
            <li className="pt-4">
              <Link href="/check" className="flex h-12 items-center justify-center rounded-full bg-brand-primary text-base leading-6 font-semibold text-white">
                Start a check
              </Link>
            </li>
            <li className="pt-2">
              <Link href="/sign-in" className="block py-2.5 text-base leading-6 font-medium text-text-primary">
                Sign in
              </Link>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
