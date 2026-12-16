import { Camera, ExternalLink, ShieldAlert, ShieldCheck, TriangleAlert, Users } from "lucide-react";
import Link from "next/link";
import { ALERT_KIND_LABEL, alertSourceLabel, formatAlertDate, type Alert } from "@/lib/data/alerts";
import { ShareLinkButton } from "./ShareLinkButton";

const KIND_STYLE: Record<Alert["kind"], string> = {
  counterfeit: "bg-danger-bg text-danger-fg",
  falsified: "bg-danger-bg text-danger-fg",
  recall: "bg-danger-bg text-danger-fg",
  substandard: "bg-suspicious-bg text-suspicious",
  unregistered: "bg-suspicious-bg text-suspicious",
  watchlist: "bg-inconclusive-bg text-inconclusive",
  other: "bg-unverified-bg text-unverified",
};

export function AlertKindBadge({ kind }: { kind: Alert["kind"] }) {
  const Icon = kind === "watchlist" || kind === "other" ? ShieldCheck : kind === "substandard" || kind === "unregistered" ? TriangleAlert : ShieldAlert;
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-xs leading-4 font-medium ${KIND_STYLE[kind]}`}>
      <Icon size={13} aria-hidden />
      {ALERT_KIND_LABEL[kind]}
    </span>
  );
}

/** Figma 84:1110 (website) and 71:4018 (app): one safety alert. */
export function AlertCard({ alert, checkHref = "/check" }: { alert: Alert; checkHref?: string }) {
  const meta = [formatAlertDate(alert.publishedAt), alert.state ?? (alert.source === "nafdac" ? null : "Nigeria"), alertSourceLabel(alert)].filter(Boolean).join(" · ");
  return (
    <article className="flex flex-col gap-3 rounded-[24px] bg-bg-surface p-5 shadow-elevation-1 md:p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs leading-4 text-text-secondary">
        <AlertKindBadge kind={alert.kind} />
        {alert.source === "community" && (
          <span className="inline-flex items-center gap-1">
            <Users size={13} aria-hidden /> Reports
          </span>
        )}
        <span>{meta}</span>
      </div>
      <h3 className="text-lg leading-6 tracking-[-0.3px] text-text-primary">
        <Link href={`/alerts/${alert.id}`} className="hover:underline">
          {alert.title}
        </Link>
      </h3>
      {alert.batchCodes.length > 0 && (
        <p className="text-sm leading-5 text-text-primary">
          <span className="text-text-secondary">Batch{alert.batchCodes.length > 1 ? "es" : ""}: </span>
          <span className="font-mono">{alert.batchCodes.slice(0, 6).join(", ")}</span>
        </p>
      )}
      <p className="line-clamp-3 text-sm leading-6 text-text-secondary md:text-base">{alert.body}</p>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Link href={checkHref} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-default bg-bg-surface px-3.5 text-sm leading-5 font-medium text-text-primary shadow-button-secondary hover:bg-bg-subtle">
          <Camera size={15} aria-hidden /> Check yours
        </Link>
        <ShareLinkButton path={`/alerts/${alert.id}`} title={alert.title} />
        {alert.link && (
          <a
            href={alert.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-2 text-sm leading-5 font-medium text-text-secondary hover:text-text-primary"
          >
            <ExternalLink size={15} aria-hidden /> Full notice<span className="sr-only"> (opens nafdac.gov.ng in a new tab)</span>
          </a>
        )}
      </div>
    </article>
  );
}
