import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "accent" | "secondary" | "ghost" | "inverse";
type Size = "md" | "lg";

/* Figma: Button (8:243). Primary = one per view. */
const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand-primary text-white shadow-glow-forest hover:bg-bg-inverse-2",
  accent: "bg-brand-accent text-text-brand hover:brightness-95",
  secondary: "border border-border-default bg-bg-surface text-text-primary shadow-button-secondary hover:bg-bg-subtle",
  ghost: "bg-transparent text-text-brand font-medium hover:bg-bg-subtle",
  inverse: "bg-white/10 text-white hover:bg-white/15",
};

const SIZES: Record<Size, string> = {
  md: "h-10 px-4 text-sm leading-5",
  lg: "h-12 px-5 text-sm leading-5", // Size=L: 48px, the minimum touch target on mobile
};

export function buttonClasses({ variant = "primary", size = "md", full = false }: { variant?: Variant; size?: Size; full?: boolean } = {}) {
  return [
    // tc-btn: shows a spinner while the page it opens loads (components/ui/NavigationPending.tsx).
    "tc-btn inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition",
    "disabled:pointer-events-none disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    full ? "w-full" : "",
  ].join(" ");
}

interface Common {
  variant?: Variant;
  size?: Size;
  full?: boolean;
  icon?: ReactNode;
}

export function Button({ variant, size, full, icon, className = "", children, ...rest }: Common & ComponentProps<"button">) {
  return (
    <button className={`${buttonClasses({ variant, size, full })} ${className}`} {...rest}>
      {icon}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, full, icon, className = "", children, ...rest }: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={`${buttonClasses({ variant, size, full })} ${className}`} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
