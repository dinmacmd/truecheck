import { CalendarClock, Camera, CircleAlert, CircleCheck, CircleHelp, CircleX, ExternalLink, FileCheck2, Flag, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { AlertKindBadge } from "@/components/alerts/AlertCard";
import { NafdacPortalHandoff } from "@/components/check/NafdacPortalHandoff";
import { Page } from "@/components/layout/AppShell";
import { BackLink } from "@/components/layout/AppShell";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { alertSourceLabel, findAlertsFor, formatAlertDate, type Alert } from "@/lib/data/alerts";
import { formatIsoDate, parseNrnInput, isDuplicateRecord, snapshotLabel } from "@/lib/data/greenbook";
import { getRepo } from "@/lib/data/repo";
import type { Registration } from "@/lib/data/types";
import { matchAlerts } from "@/lib/domain/alert-match";
import { decideMedsight, expiryState, type MedOutcome } from "@/lib/domain/medsight";

/* Figma: C-D18 · registered (67:2523), C-D19 · recalled (67:2666), C-M25–C-M27 */

export const metadata: Metadata = { title: "MedSight result · TrueCheck" };

const GREENBOOK_URL = "https://greenbook.nafdac.gov.ng/";

export default function MedSightResultPage({ searchParams }: PageProps<"/medsight/result">) {
  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <BackLink href="/medsight">MedSight</BackLink>
        <Suspense fallback={<div aria-hidden className="h-[520px] rounded-3xl bg-bg-subtle" />}>
          <Result searchParams={searchParams} />
        </Suspense>
      </div>
    </Page>
  );
}

const VIEW: Record<MedOutcome, { tone: string; icon: ReactNode; headline: string }> = {
  batch_alert: { tone: "bg-danger-bg", icon: <CircleX size={20} aria-hidden className="text-danger-fg" />, headline: "Don't take this. An alert names this batch" },
  number_falsified: { tone: "bg-danger-bg", icon: <CircleX size={20} aria-hidden className="text-danger-fg" />, headline: "NAFDAC has warned that this number is used on falsified products" },
  expired: { tone: "bg-danger-bg", icon: <CircleX size={20} aria-hidden className="text-danger-fg" />, headline: "This medicine has expired" },
  not_found: { tone: "bg-suspicious-bg", icon: <CircleAlert size={20} aria-hidden className="text-suspicious" />, headline: "We couldn't find this NAFDAC number" },
  lookup_unavailable: { tone: "bg-bg-subtle", icon: <CircleHelp size={20} aria-hidden className="text-unverified" />, headline: "We couldn't reach the registration records" },
  registration_lapsed: { tone: "bg-suspicious-bg", icon: <CircleAlert size={20} aria-hidden className="text-suspicious" />, headline: "The registration isn't active" },
  alerts_to_read: { tone: "bg-suspicious-bg", icon: <CircleAlert size={20} aria-hidden className="text-suspicious" />, headline: "Registered, but there are alerts to read" },
  expires_soon: { tone: "bg-inconclusive-bg", icon: <CalendarClock size={20} aria-hidden className="text-inconclusive" />, headline: "Registered, and it expires soon" },
  registered: { tone: "bg-verified-bg", icon: <CircleCheck size={20} aria-hidden className="text-verified" />, headline: "Registered with NAFDAC" },
};

const one = (v: string | string[] | undefined) => ((Array.isArray(v) ? v[0] : v) ?? "").trim().slice(0, 80);

async function Result({ searchParams }: { searchParams: PageProps<"/medsight/result">["searchParams"] }) {
  const sp = await searchParams;
  const rawNrn = one(sp.nrn);
  if (!rawNrn) redirect("/medsight");
  const nrn = parseNrnInput(rawNrn) ?? rawNrn.toUpperCase();
  const batch = one(sp.batch).replace(/[^A-Za-z0-9\-/ .]/g, "") || null;
  const expiryParam = one(sp.expiry) || null;
  await connection(); // "today" is the request's date
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Lagos" }));
  const expiry = expiryState(expiryParam, new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())));

  const repo = getRepo();
  let registrations: Registration[] = [];
  let registryAvailable = true;
  try {
    registrations = (await repo.findRegistrations(nrn)).filter((r) => !isDuplicateRecord(r.productName));
  } catch (err) {
    console.error("[medsight lookup]", err);
    registryAvailable = false;
  }
  const snapshot = registryAvailable ? await repo.getSnapshot().catch(() => null) : null;
  if (registryAvailable && !snapshot) registryAvailable = false;
  const productId = registrations[0] ? `gb-${registrations[0].greenbookId}` : null;
  const alerts: Alert[] = await findAlertsFor({ nrn, batch, productId }).catch(() => []);
  // A NAFDAC alert says the number itself is fake (e.g. 02-3457): any pack carrying it is a warning sign.
  const fakeNumberAlert = matchAlerts({
    numbers: [nrn],
    batch,
    productName: null,
    notInRegister: registryAvailable && !registrations.length ? [nrn] : [],
    alerts: alerts.filter((a) => a.source === "nafdac"),
  }).falsifiedNumber[0];
  const outcome = decideMedsight({ registryAvailable, registrations, expiry: expiry.state, batch, alerts, numberFalsified: !!fakeNumberAlert });
  const view = VIEW[outcome];
  const reg = registrations[0];
  const batchKey = batch?.toUpperCase().replace(/\s+/g, "") ?? null;
  const namedAlert = batchKey ? alerts.find((a) => a.batchCodes.includes(batchKey)) : undefined;
  const name = reg?.productName ?? (one(sp.name) || `NAFDAC ${nrn}`);
  const expiryText = expiryParam && /^\d{4}-\d{2}$/.test(expiryParam) ? new Date(`${expiryParam}-15T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) : null;

  const summary: Record<MedOutcome, string> = {
    batch_alert: namedAlert ? `${namedAlert.title}. Keep the pack and read the alert for what to do.` : "Read the alert below for what to do.",
    number_falsified: fakeNumberAlert
      ? `${fakeNumberAlert.title} (${formatAlertDate(fakeNumberAlert.publishedAt)}). ${nrn} isn't in NAFDAC's register. Don't take a medicine with this number until a pharmacist has checked it.`
      : "",
    expired: `The pack says it expired at the end of ${expiryText}. It may not work as it should, or could be unsafe.`,
    not_found: `${nrn} isn't in our copy of the NAFDAC Greenbook. Check you typed it exactly as printed. If it's right, the medicine may not be registered: don't take it until a pharmacist has checked it.`,
    lookup_unavailable: "The registration lookup isn't responding right now. Everything else we could check is below.",
    registration_lapsed: `The Greenbook lists ${nrn} with the status “${reg?.status}”. Ask a pharmacist before using it.`,
    alerts_to_read: "We found NAFDAC alerts about this medicine. They may not cover your batch: read them before you take it.",
    expires_soon: `It's registered, and the pack says it expires at the end of ${expiryText}. Use it before then, or ask a pharmacist.`,
    registered: expiry.state === "ok" ? "The NAFDAC number is registered, it's in date, and no alert we know of names it." : "The NAFDAC number is registered and no alert we know of names it.",
  };

  const rows: { label: string; state: "ok" | "warn" | "bad" | "unknown"; detail: string }[] = [
    {
      label: "NAFDAC registration",
      state: !registryAvailable ? "unknown" : !reg ? "warn" : outcome === "registration_lapsed" ? "warn" : "ok",
      detail: !registryAvailable
        ? "Not checked: the lookup isn't available"
        : reg
          ? `${reg.productName} · ${reg.holder ?? "holder not listed"} · ${reg.status ?? "status not listed"}`
          : `${nrn} wasn't found`,
    },
    {
      label: "Expiry date",
      state: expiry.state === "expired" ? "bad" : expiry.state === "soon" ? "warn" : expiry.state === "ok" ? "ok" : "unknown",
      detail:
        expiry.state === "not_given" || expiry.state === "invalid"
          ? "Not checked: add the expiry date to check it"
          : expiry.state === "expired"
            ? `Expired at the end of ${expiryText}`
            : expiry.state === "soon"
              ? `Runs out at the end of ${expiryText}`
              : `In date until the end of ${expiryText}`,
    },
    {
      label: "Recalls and alerts",
      state: namedAlert || fakeNumberAlert ? "bad" : alerts.length ? "warn" : "ok",
      detail: namedAlert ? "An alert names your batch" : fakeNumberAlert ? "NAFDAC says this number is fake" : alerts.length ? `${alerts.length} alert${alerts.length === 1 ? "" : "s"} about this medicine${batch ? ", none naming your batch" : ""}` : "None we know of",
    },
  ];

  const ICON = { ok: <CircleCheck size={18} aria-hidden className="text-verified" />, warn: <CircleAlert size={18} aria-hidden className="text-suspicious" />, bad: <CircleX size={18} aria-hidden className="text-danger-fg" />, unknown: <CircleHelp size={18} aria-hidden className="text-text-tertiary" /> };

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="headline" className={`flex flex-col gap-3 rounded-[28px] p-6 md:p-9 ${view.tone}`}>
        <p className="flex items-center gap-2 text-sm leading-5 font-semibold text-text-primary">
          {view.icon} {name}
        </p>
        <h1 id="headline" className="text-[30px] leading-9 tracking-[-1.4px] text-text-primary md:text-[40px] md:leading-[46px] md:tracking-[-2px]">
          {view.headline}
        </h1>
        <p className="max-w-2xl text-base leading-6 text-text-secondary">{summary[outcome]}</p>
        <div className="flex flex-wrap gap-2 pt-2">
          {productId ? (
            <Link href={`/check?product=${productId}`} className={buttonClasses({ size: "lg" })}>
              <Camera size={16} aria-hidden /> Compare the packaging too
            </Link>
          ) : (
            <Link href="/check" className={buttonClasses({ size: "lg" })}>
              <Camera size={16} aria-hidden /> Run a photo check
            </Link>
          )}
          <Link href={`/reports/new${productId ? `?product=${productId}` : ""}`} className={buttonClasses({ size: "lg", variant: "secondary" })}>
            <Flag size={16} aria-hidden /> Report it
          </Link>
          <Link href="/medsight" className={buttonClasses({ size: "lg", variant: "ghost" })}>
            Check another
          </Link>
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-labelledby="checked" className="flex flex-col gap-1 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-6">
          <h2 id="checked" className="pb-2 text-lg leading-6 font-semibold text-text-primary">
            What we checked
          </h2>
          <ul className="flex flex-col divide-y divide-border-default">
            {rows.map((r) => (
              <li key={r.label} className="flex items-start gap-3 py-3">
                <span className="mt-0.5">{ICON[r.state]}</span>
                <span className="flex flex-col">
                  <span className="text-sm leading-5 font-semibold text-text-primary">{r.label}</span>
                  <span className="text-sm leading-5 text-text-secondary">{r.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="pt-2 text-xs leading-4 text-text-tertiary">
            {snapshot ? `Source: ${snapshotLabel(snapshot)}. ` : ""}A registered number can be copied onto a fake pack, so this isn&apos;t proof the pack is genuine.
          </p>
          {(outcome === "lookup_unavailable" || outcome === "not_found") && (
            <a href={GREENBOOK_URL} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 self-start text-sm leading-5 font-semibold text-text-brand hover:underline">
              <ExternalLink size={14} aria-hidden /> Check on NAFDAC&apos;s Greenbook website<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
          {outcome === "not_found" && (
            <div className="mt-3">
              <NafdacPortalHandoff nrn={nrn} />
            </div>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          {reg && (
            <section aria-labelledby="about" className="flex flex-col gap-3 rounded-3xl bg-bg-surface p-5 shadow-elevation-1">
              <h2 id="about" className="flex items-center gap-2 text-base leading-6 font-semibold text-text-primary">
                <FileCheck2 size={18} aria-hidden /> In the NAFDAC Greenbook
              </h2>
              <dl className="grid grid-cols-[120px_1fr] gap-x-3 gap-y-2 text-sm leading-5">
                {(
                  [
                    ["Product", reg.productName],
                    ["Active ingredient", reg.activeIngredient],
                    ["Strength", reg.strength],
                    ["Form", reg.form],
                    ["Pack size", reg.packSize],
                    ["Holder", reg.holder],
                    ["NAFDAC number", reg.nrn],
                    ["Approved", reg.approvalDate ? formatIsoDate(reg.approvalDate) : null],
                    ["Status", reg.status],
                  ] as const
                )
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-text-secondary">{k}</dt>
                      <dd className="font-medium break-words text-text-primary">{v}</dd>
                    </div>
                  ))}
              </dl>
              {registrations.length > 1 && <p className="text-xs leading-4 text-text-secondary">This number is listed on {registrations.length} records; the first is shown.</p>}
            </section>
          )}
          {alerts.length > 0 && (
            <section aria-labelledby="alerts" className="flex flex-col gap-3 rounded-3xl bg-bg-surface p-5 shadow-elevation-1">
              <h2 id="alerts" className="flex items-center gap-2 text-base leading-6 font-semibold text-text-primary">
                <ShieldAlert size={18} aria-hidden /> Alerts about this medicine
              </h2>
              <ul className="flex flex-col gap-2">
                {alerts.slice(0, 5).map((a) => (
                  <li key={a.id}>
                    <Link href={`/alerts/${a.id}`} className="flex flex-col gap-1 rounded-2xl bg-bg-subtle p-3 hover:bg-brand-tint">
                      <span className="flex flex-wrap items-center gap-2">
                        <AlertKindBadge kind={a.kind} />
                        {batchKey && a.batchCodes.includes(batchKey) && <span className="text-xs leading-4 font-semibold text-danger-fg">Names your batch</span>}
                      </span>
                      <span className="text-sm leading-5 font-medium text-text-primary">{a.title}</span>
                      <span className="text-xs leading-4 text-text-secondary">
                        {formatAlertDate(a.publishedAt)} · {alertSourceLabel(a)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {fakeNumberAlert?.link && outcome === "number_falsified" && (
            <a href={fakeNumberAlert.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 self-start text-sm leading-5 font-semibold text-text-brand hover:underline">
              <ExternalLink size={14} aria-hidden /> Read NAFDAC&apos;s notice<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
          {(outcome === "expired" || outcome === "batch_alert" || outcome === "number_falsified") && (
            <Notice tone="danger" title="What to do">
              Don&apos;t take it, even if it looks fine. Return it to a pharmacy, which can dispose of it safely. If you bought it recently, report the seller.
            </Notice>
          )}
        </aside>
      </div>
    </div>
  );
}
