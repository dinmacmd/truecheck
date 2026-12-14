import type { Outcome } from "@/lib/domain/outcome";
import { OUTCOME_COPY } from "@/lib/domain/copy";
import { Icon, type IconName } from "./Icon";

export const OUTCOME_STYLE: Record<Outcome, { fg: string; bg: string; icon: IconName }> = {
  verified: { fg: "text-verified", bg: "bg-verified-bg", icon: "check" },
  suspicious: { fg: "text-suspicious", bg: "bg-suspicious-bg", icon: "alert" },
  unverified: { fg: "text-text-secondary", bg: "bg-bg-subtle", icon: "minus" },
  inconclusive: { fg: "text-inconclusive", bg: "bg-inconclusive-bg", icon: "question" },
  confirmed_counterfeit: { fg: "text-white", bg: "bg-danger", icon: "x" },
};

export function StatusBadge({ outcome, size = "md" }: { outcome: Outcome; size?: "md" | "lg" }) {
  const s = OUTCOME_STYLE[outcome];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${s.fg} ${s.bg} ${
        size === "lg" ? "px-4 py-2 text-base" : "px-3 py-1 text-sm"
      }`}
    >
      <Icon name={s.icon} size={size === "lg" ? 18 : 14} strokeWidth={2.2} />
      {OUTCOME_COPY[outcome].label}
    </span>
  );
}

/** Visible marker for anything not truly connected. Required by the honesty rule. */
export function SampleLabel({ children = "Sample data" }: { children?: string }) {
  return (
    <span className="label-mono inline-flex items-center gap-1 rounded-full border border-dashed border-suspicious/40 bg-suspicious-bg px-2.5 py-1 text-suspicious">
      {children}
    </span>
  );
}
