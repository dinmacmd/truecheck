import { Camera, ExternalLink, Flag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlertKindBadge } from "@/components/alerts/AlertCard";
import { ShareLinkButton } from "@/components/alerts/ShareLinkButton";
import { Page } from "@/components/layout/AppShell";
import { BackLink } from "@/components/layout/AppShell";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { alertSourceLabel, checkHrefFor, formatAlertDate, getAlert } from "@/lib/data/alerts";
import { formatIsoDate } from "@/lib/data/greenbook";

/* Figma: C-M29 · Recall detail (68:3022) */

export async function generateMetadata({ params }: PageProps<"/alerts/[id]">): Promise<Metadata> {
  const alert = await getAlert((await params).id);
  return { title: alert ? `${alert.title} · TrueCheck` : "Alert not found · TrueCheck" };
}

export default function AlertPage({ params }: PageProps<"/alerts/[id]">) {
  return (
    <Page narrow>
      <div className="flex flex-col gap-6 pt-6">
        <BackLink href="/alerts">All alerts</BackLink>
        <Suspense fallback={<div aria-hidden className="h-96 rounded-3xl bg-bg-subtle" />}>
          <AlertDetail params={params} />
        </Suspense>
      </div>
    </Page>
  );
}

async function AlertDetail({ params }: { params: PageProps<"/alerts/[id]">["params"] }) {
  const alert = await getAlert((await params).id);
  if (!alert) notFound();
  const facts: [string, string][] = [
    ["Published", formatAlertDate(alert.publishedAt)],
    ["Source", alertSourceLabel(alert)],
    ...(alert.reference ? ([["Reference", alert.reference]] as [string, string][]) : []),
    ...(alert.state ? ([["State", alert.state === "FCT" ? "FCT Abuja" : alert.state]] as [string, string][]) : []),
    ...(alert.productNames.length ? ([["Product", alert.productNames.join(", ")]] as [string, string][]) : []),
    ...(alert.nrnKeys.length ? ([["NAFDAC number", alert.nrnKeys.join(", ")]] as [string, string][]) : []),
    ...(alert.batchCodes.length ? ([["Batch", alert.batchCodes.join(", ")]] as [string, string][]) : []),
  ];
  return (
    <article className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <AlertKindBadge kind={alert.kind} />
        <h1 className="text-[28px] leading-9 tracking-[-1.2px] text-text-primary md:text-[36px] md:leading-[42px]">{alert.title}</h1>
      </div>
      <dl className="grid gap-x-6 gap-y-3 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 sm:grid-cols-[160px_1fr]">
        {facts.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-sm leading-5 text-text-secondary">{k}</dt>
            <dd className={`text-sm leading-5 font-medium break-words text-text-primary ${k === "Batch" || k === "NAFDAC number" ? "font-mono" : ""}`}>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-base leading-7 whitespace-pre-line text-text-primary">{alert.body}</p>
      {alert.source === "nafdac" && (
        <Notice tone="info" title="From NAFDAC's public alerts">
          This is a short extract{alert.snapshotTakenOn ? ` from our snapshot of nafdac.gov.ng taken on ${formatIsoDate(alert.snapshotTakenOn)}` : ""}. Read the full notice for
          every detail, including what to do if you have the product.
        </Notice>
      )}
      {alert.source === "community" && (
        <Notice tone="warning" title="Based on moderated reports">
          Several people reported this batch and a moderator approved each report. Neither the manufacturer nor NAFDAC has confirmed it yet.
        </Notice>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Link href={checkHrefFor(alert)} className={buttonClasses({ size: "lg" })}>
          <Camera size={16} aria-hidden /> Check yours
        </Link>
        <Link href="/reports/new" className={buttonClasses({ size: "lg", variant: "secondary" })}>
          <Flag size={16} aria-hidden /> Report a product
        </Link>
        <ShareLinkButton path={`/alerts/${alert.id}`} title={alert.title} />
        {alert.link && (
          <a href={alert.link} target="_blank" rel="noopener noreferrer" className={buttonClasses({ size: "lg", variant: "ghost" })}>
            <ExternalLink size={16} aria-hidden /> Full notice<span className="sr-only"> (opens nafdac.gov.ng in a new tab)</span>
          </a>
        )}
      </div>
    </article>
  );
}
