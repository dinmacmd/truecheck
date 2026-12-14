import Link from "next/link";
import type { EvidenceItem, EvidenceResult } from "@/lib/domain/outcome";
import { CHECK_COPY, RESULT_COPY } from "@/lib/domain/copy";
import { Icon, type IconName } from "./Icon";

const RESULT_STYLE: Record<EvidenceResult, { fg: string; bg: string; icon: IconName }> = {
  match: { fg: "text-verified", bg: "bg-verified-bg", icon: "check" },
  mismatch: { fg: "text-suspicious", bg: "bg-suspicious-bg", icon: "alert" },
  conflict: { fg: "text-inconclusive", bg: "bg-inconclusive-bg", icon: "question" },
  unavailable: { fg: "text-text-tertiary", bg: "bg-bg-subtle", icon: "minus" },
};

export function EvidenceRow({ item, href }: { item: EvidenceItem; href?: string }) {
  const s = RESULT_STYLE[item.result];
  const body = (
    <>
      <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-full ${s.bg} ${s.fg}`}>
        <Icon name={s.icon} size={18} strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="font-display font-medium tracking-tight text-text-primary">{CHECK_COPY[item.check].label}</span>
          <span className={`label-mono ${s.fg}`}>{RESULT_COPY[item.result]}</span>
        </span>
        <span className="mt-1 block text-sm leading-relaxed text-text-secondary">{item.detail}</span>
      </span>
      {href && <Icon name="arrowRight" size={18} className="mt-2 shrink-0 text-text-tertiary" />}
    </>
  );
  const cls = "flex items-start gap-3 rounded-card-sm bg-bg-surface p-4";
  return href ? (
    <Link href={href} className={`${cls} transition hover:shadow-soft`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
