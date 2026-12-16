import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/AppShell";

/* Figma: B-D11–B-D13 · Business sign up, verify company, pending (91:2551 …) */

export default function BusinessOnboardingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg-canvas">
      <header className="flex items-center justify-between gap-3 px-5 py-4 md:px-10">
        <div className="flex items-center gap-2">
          <Logo href="/for-business" />
          <span className="label-mono rounded-full bg-bg-inverse px-2.5 py-1 text-brand-accent">Business</span>
        </div>
        <Link href="/app" className="text-sm leading-5 font-medium text-text-secondary hover:text-text-primary">
          Consumer app
        </Link>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-4 pb-16">{children}</main>
    </div>
  );
}
