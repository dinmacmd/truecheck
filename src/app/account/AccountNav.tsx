"use client";

import { Bell, Building2, Globe, HelpCircle, Lock, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const ITEMS = [
  { href: "/account", label: "Profile", icon: User },
  { href: "/account/language", label: "Language", icon: Globe },
  { href: "/account/notifications", label: "Notifications", icon: Bell },
  { href: "/account/privacy", label: "Privacy and data", icon: Lock },
  { href: "/about#contact", label: "Help and feedback", icon: HelpCircle },
] as const;

export const NAV_ITEM = "flex h-10 items-center gap-3 rounded-xl px-3 text-sm leading-5 font-medium text-text-primary hover:bg-bg-surface";

/** Figma: Settings side menu (74:4262). */
export function AccountNav({ extra, signOut }: { extra?: ReactNode; signOut: ReactNode }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings" className="flex flex-col gap-1">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`${NAV_ITEM} ${active ? "bg-bg-surface font-semibold shadow-elevation-1" : ""}`}>
            <Icon size={16} aria-hidden />
            {label}
          </Link>
        );
      })}
      {extra}
      {signOut}
    </nav>
  );
}

export function ExtraLink({ href, label, kind }: { href: string; label: string; kind: "business" | "admin" }) {
  const Icon = kind === "business" ? Building2 : ShieldCheck;
  return (
    <Link href={href} className={NAV_ITEM}>
      <Icon size={16} aria-hidden />
      {label}
    </Link>
  );
}
