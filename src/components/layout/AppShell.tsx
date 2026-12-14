import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link href="/" className={`flex items-center gap-2 font-display text-lg font-medium tracking-tight ${inverse ? "text-white" : "text-brand-primary"}`}>
      <span className="grid size-8 place-items-center rounded-full bg-brand-accent text-brand-primary">
        <Icon name="shield" size={18} strokeWidth={2} />
      </span>
      TrueCheck
    </Link>
  );
}

export function AppHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 md:px-8">
      <Logo />
      <nav aria-label="Main" className="flex items-center gap-1 text-sm">
        <Link href="/search" className="hidden rounded-full px-4 py-2 text-text-secondary hover:bg-bg-subtle hover:text-text-primary sm:block">
          Search
        </Link>
        <Link href="/scan" className="hidden rounded-full px-4 py-2 text-text-secondary hover:bg-bg-subtle hover:text-text-primary sm:block">
          Scan barcode
        </Link>
        <Link href="/check" className="rounded-full bg-brand-primary px-4 py-2 font-medium text-white hover:bg-bg-inverse-2">
          Start a check
        </Link>
      </nav>
    </header>
  );
}

export function Page({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return (
    <>
      <AppHeader />
      <main className={`mx-auto w-full flex-1 px-5 pb-16 md:px-8 ${narrow ? "max-w-3xl" : "max-w-6xl"}`}>{children}</main>
    </>
  );
}

export function BackLink({ href, children = "Back" }: { href: string; children?: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 rounded-full py-2 pr-3 text-sm text-text-secondary hover:text-text-primary">
      <Icon name="arrowLeft" size={16} /> {children}
    </Link>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="label-mono text-brand-secondary">{children}</p>;
}
