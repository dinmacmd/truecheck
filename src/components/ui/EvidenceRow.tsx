import Link from "next/link";
import type { EvidenceItem, EvidenceResult } from "@/lib/domain/outcome";
import { CHECK_COPY, RESULT_COPY } from "@/lib/domain/copy";
import { FigmaIcon, type FigmaIconName } from "./FigmaIcon";

/* Figma: Evidence Row (9:174). Qualitative results only (Match / Differs / Not available / Conflicting). No percentages. */

const RESULT_STYLE: Record<EvidenceResult, { fg: string; bg: string; icon: FigmaIconName; tint?: boolean }> = {
  match: { fg: "text-verified", bg: "bg-verified-bg", icon: "evidence-match" },
  mismatch: { fg: "text-suspicious", bg: "bg-suspicious-bg", icon: "alert-triangle-15", tint: true },
  conflict: { fg: "text-inconclusive", bg: "bg-inconclusive-bg", icon: "help-circle", tint: true },
  unavailable: { fg: "text-text-tertiary", bg: "bg-bg-subtle", icon: "evidence-unavailable" },
};

export function EvidenceRow({ item, title, href }: { item: EvidenceItem; title?: string; href?: string }) {
  const s = RESULT_STYLE[item.result];
  const body = (
    <>
      <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${s.bg} ${s.fg}`}>
        <FigmaIcon name={s.icon} size={16} tint={s.tint} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm leading-5">
        <span className="font-semibold text-text-primary">{title ?? CHECK_COPY[item.check].label}</span>
        <span className="text-text-secondary">{item.detail}</span>
        {item.source && <span className="text-xs leading-4 text-text-tertiary">Source: {item.source}</span>}
      </span>
      <span className={`shrink-0 text-sm leading-5 font-medium ${s.fg}`}>{item.label ?? RESULT_COPY[item.result]}</span>
    </>
  );
  const cls = "flex items-start gap-4 rounded-xl bg-bg-surface px-4 py-3.5";
  return href ? (
    <Link href={href} className={`${cls} transition hover:bg-bg-canvas`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
