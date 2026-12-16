import type { Outcome } from "@/lib/domain/outcome";
import { OUTCOME_COPY } from "@/lib/domain/copy";
import { FigmaIcon, type FigmaIconName } from "./FigmaIcon";

/** Figma status colours per outcome (status/*-fg, status/*-bg) and the badge icon. */
export const OUTCOME_STYLE: Record<Outcome, { fg: string; bg: string; figmaIcon: FigmaIconName }> = {
  verified: { fg: "text-verified", bg: "bg-verified-bg", figmaIcon: "badge-verified-16" },
  suspicious: { fg: "text-suspicious", bg: "bg-suspicious-bg", figmaIcon: "badge-suspicious" },
  unverified: { fg: "text-unverified", bg: "bg-unverified-bg", figmaIcon: "badge-unverified" },
  inconclusive: { fg: "text-inconclusive", bg: "bg-inconclusive-bg", figmaIcon: "badge-inconclusive-16" },
  confirmed_counterfeit: { fg: "text-danger-fg", bg: "bg-danger-bg", figmaIcon: "badge-counterfeit-16" },
};

/**
 * Figma: Status Badge (8:302). Always icon + label + colour, never colour alone.
 * "Confirmed counterfeit" is only shown with authoritative confirmation.
 * Size M: 24px, 12px label. Size L: 32px, 14px label.
 */
export function StatusBadge({ outcome, size = "md" }: { outcome: Outcome; size?: "md" | "lg" }) {
  const s = OUTCOME_STYLE[outcome];
  const lg = size === "lg";
  return (
    <span
      className={`inline-flex w-fit shrink-0 items-center rounded-full whitespace-nowrap ${s.fg} ${s.bg} ${
        lg ? "h-8 gap-1.5 px-3 text-sm leading-5 font-semibold" : "h-6 gap-1 px-2 text-xs leading-4 font-medium"
      }`}
    >
      <FigmaIcon name={s.figmaIcon} size={lg ? 16 : 14} />
      {OUTCOME_COPY[outcome].label}
    </span>
  );
}

/** Visible marker for anything not truly connected. Required by the honesty rule. */
export function SampleLabel({ children = "Sample data", className = "bg-bg-subtle" }: { children?: string; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs leading-4 font-medium whitespace-nowrap text-text-secondary ${className}`}>
      {children}
    </span>
  );
}
