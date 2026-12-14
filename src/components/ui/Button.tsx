import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "accent" | "secondary" | "ghost" | "inverse";
type Size = "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand-primary text-white hover:bg-bg-inverse-2",
  accent: "bg-brand-accent text-brand-primary hover:brightness-95",
  secondary: "bg-bg-surface text-text-primary shadow-soft hover:bg-bg-subtle",
  ghost: "bg-transparent text-text-primary hover:bg-bg-subtle",
  inverse: "bg-white/10 text-white hover:bg-white/15",
};

const SIZES: Record<Size, string> = {
  md: "h-11 px-5 text-sm",
  lg: "h-14 px-7 text-base",
};

export function buttonClasses({ variant = "primary", size = "md", full = false }: { variant?: Variant; size?: Size; full?: boolean } = {}) {
  return [
    "inline-flex items-center justify-center gap-2 rounded-full font-medium transition",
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
