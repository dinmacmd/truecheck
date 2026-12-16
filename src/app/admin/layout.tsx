import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/AppShell";
import { AdminNav } from "./AdminNav";

/** TrueCheck moderators: company verification, report moderation and the inboxes. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg-canvas">
      <header className="border-b border-border-default bg-bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-4 md:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Logo href="/app" />
              <span className="rounded-full bg-bg-inverse px-2.5 py-0.5 text-xs leading-4 font-semibold text-white">Admin</span>
            </div>
            <Link href="/account" className="text-sm leading-5 font-semibold text-text-brand hover:underline">
              Your account
            </Link>
          </div>
          <AdminNav />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
