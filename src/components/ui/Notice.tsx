import type { ReactNode } from "react";
import { FigmaIcon, type FigmaIconName } from "./FigmaIcon";

/* Figma: Notice (9:235 Neutral, 9:220 Danger, …): icon 20, title in the tone colour, body in text/primary. */

type Tone = "neutral" | "info" | "inconclusive" | "warning" | "danger" | "success";

const TONES: Record<Tone, { bg: string; fg: string; icon: FigmaIconName }> = {
  neutral: { bg: "bg-unverified-bg", fg: "text-unverified", icon: "notice-info-20" },
  info: { bg: "bg-brand-tint", fg: "text-text-brand", icon: "notice-info-20" },
  inconclusive: { bg: "bg-inconclusive-bg", fg: "text-inconclusive", icon: "notice-info-20" },
  warning: { bg: "bg-suspicious-bg", fg: "text-suspicious", icon: "alert-triangle" },
  danger: { bg: "bg-danger-bg", fg: "text-danger-fg", icon: "notice-x-20" },
  success: { bg: "bg-verified-bg", fg: "text-verified", icon: "check-circle-15" },
};

export function Notice({ tone = "info", title, children, action }: { tone?: Tone; title?: string; children?: ReactNode; action?: ReactNode }) {
  const t = TONES[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={`flex items-start gap-3 rounded-[14px] px-4 py-3.5 ${t.bg}`}>
      <span className={t.fg}>
        <FigmaIcon name={t.icon} size={20} tint />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm leading-5">
        {title && <p className={`font-semibold ${t.fg}`}>{title}</p>}
        {children && <div className="text-text-primary">{children}</div>}
        {action && <div className="mt-2.5">{action}</div>}
      </div>
    </div>
  );
}
