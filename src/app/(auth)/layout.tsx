import { Pill, ShieldCheck, Sprout } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/AppShell";

/* Figma: C-D30–C-D34 · Sign in, create account, verify, reset and forgot password (73:4080 …). */

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="relative flex flex-col justify-between overflow-hidden bg-bg-inverse px-6 py-6 text-white lg:w-[600px] lg:shrink-0 lg:px-14 lg:py-12">
        <div aria-hidden className="pointer-events-none absolute -top-40 -left-40 size-[480px] rounded-full bg-brand-secondary/40 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-32 -bottom-48 size-[520px] rounded-full bg-brand-accent/20 blur-3xl" />
        <div className="relative">
          <Logo inverse href="/" />
        </div>
        <div className="relative hidden flex-col gap-5 lg:flex">
          <p className="font-display text-[40px] leading-[44px] tracking-[-1.6px]">Check before you buy. Report what doesn&apos;t look right.</p>
          <ul className="flex flex-wrap gap-2 text-xs leading-4 font-medium">
            <li className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5">
              <ShieldCheck size={14} aria-hidden className="text-brand-accent" /> Verify
            </li>
            <li className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5">
              <Pill size={14} aria-hidden className="text-brand-accent" /> MedSight
            </li>
            <li className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5">
              <Sprout size={14} aria-hidden className="text-brand-accent" /> AgriScan
            </li>
          </ul>
        </div>
      </aside>
      <main className="flex flex-1 items-start justify-center bg-bg-canvas px-5 py-10 lg:items-center lg:px-10">
        <div className="w-full max-w-[420px]">{children}</div>
      </main>
    </div>
  );
}
