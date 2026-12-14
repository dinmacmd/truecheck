import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

type Tone = "info" | "warning" | "danger" | "success";

const TONES: Record<Tone, { cls: string; icon: IconName }> = {
  info: { cls: "bg-brand-tint text-brand-primary", icon: "info" },
  warning: { cls: "bg-suspicious-bg text-suspicious", icon: "alert" },
  danger: { cls: "bg-danger-bg text-danger", icon: "alert" },
  success: { cls: "bg-verified-bg text-verified", icon: "check" },
};

export function Notice({ tone = "info", title, children, action }: { tone?: Tone; title?: string; children?: ReactNode; action?: ReactNode }) {
  const t = TONES[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={`flex gap-3 rounded-card-sm p-4 ${t.cls}`}>
      <Icon name={t.icon} size={20} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1 text-sm leading-relaxed">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={title ? "mt-0.5 opacity-90" : ""}>{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}
