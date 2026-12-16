import Link from "next/link";
import type { ReactNode } from "react";
import { FigmaIcon } from "@/components/ui/FigmaIcon";

/* Shell pieces with no server-only dependencies, so client pages can use them too. */

/** Figma: Logo (9:31). */
export function Logo({ inverse = false, href = "/" }: { inverse?: boolean; href?: string }) {
  return (
    <Link
      href={href}
      aria-label="TrueCheck home"
      className={`flex items-center gap-2.5 rounded-[10px] py-2.5 font-display text-xl leading-[26px] font-medium tracking-[-0.6px] ${
        inverse ? "text-white" : "text-text-brand"
      }`}
    >
      <span className={`grid size-[30px] place-items-center rounded-lg ${inverse ? "bg-white/10" : "bg-brand-primary"}`}>
        <FigmaIcon name="logo-mark" size={18} />
      </span>
      TrueCheck
    </Link>
  );
}

/** Figma: "← Home" back link above page titles (59:337). */
export function BackLink({ href, children = "Back" }: { href: string; children?: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 self-start rounded-full text-sm leading-5 font-medium text-text-secondary hover:text-text-primary">
      <FigmaIcon name="arrow-left" size={14} /> {children}
    </Link>
  );
}

/** Figma: back link + H1 (40/44, -2.6) + intro (Body/M), as on the flow screens (59:336). */
export function PageTitle({ back, title, children }: { back?: { href: string; label: string }; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {back && <BackLink href={back.href}>{back.label}</BackLink>}
      <h1 className="text-[32px] leading-9 tracking-[-1.6px] text-text-primary md:text-[40px] md:leading-[44px] md:tracking-[-2.6px]">{title}</h1>
      {children && <p className="text-base leading-6 text-text-secondary">{children}</p>}
    </div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="label-mono text-brand-secondary">{children}</p>;
}
