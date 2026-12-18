import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Page } from "@/components/layout/AppShell";
import { buttonClasses } from "@/components/ui/Button";
import { EvidenceRow } from "@/components/ui/EvidenceRow";
import { FigmaIcon, type FigmaIconName } from "@/components/ui/FigmaIcon";
import { Notice } from "@/components/ui/Notice";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Flag } from "lucide-react";
import { AlertKindBadge } from "@/components/alerts/AlertCard";
import { NafdacPortalHandoff } from "@/components/check/NafdacPortalHandoff";
import { NumberNotRead } from "@/components/check/NumberNotRead";
import { alertSourceLabel, findAlertsByName, findAlertsForPack, formatAlertDate, type Alert } from "@/lib/data/alerts";
import { getRepo, normaliseBatch } from "@/lib/data/repo";
import { alertNameNeedle, matchAlerts } from "@/lib/domain/alert-match";
import { OUTCOME_COPY, REASON_COPY } from "@/lib/domain/copy";
import { isPhotoCheck, type Outcome } from "@/lib/domain/outcome";

/* Figma: C-D09–C-D13 · Result — Verified / Suspicious / Unverified / Inconclusive / Counterfeit (64:1063 …) */

// Reads request data (search params / database), so it renders per request.
export const instant = false;

type Step = { icon: FigmaIconName; title: string; note: string; href?: string };
type Action = { label: string; href: string; icon: FigmaIconName };

const VIEW: Record<
  Outcome,
  {
    hero: string;
    bar?: string;
    steps: Step[];
    notice: { tone: "neutral" | "warning" | "inconclusive" | "danger"; title: string; body: string };
    primary: Action;
    secondary?: Action;
  }
> = {
  verified: {
    hero: "bg-verified-bg",
    bar: "bg-verified",
    steps: [
      { icon: "file-text-green", title: "Keep your receipt", note: "Useful if anything changes later" },
      { icon: "calendar", title: "Check the expiry date", note: "It's printed on the pack" },
    ],
    notice: {
      tone: "neutral",
      title: "What “verified” means",
      body: "The outside matches our reference. We can't test what's inside, so stop using it if it causes a reaction.",
    },
    primary: { label: "Check another", href: "/check", icon: "plus" },
  },
  suspicious: {
    hero: "bg-suspicious-bg",
    bar: "bg-suspicious",
    steps: [
      { icon: "clock", title: "Don't use it for now", note: "Until you know more" },
      { icon: "store", title: "Ask the seller", note: "For a receipt or the supplier's name" },
      { icon: "flag", title: "Keep the pack and receipt", note: "The manufacturer or NAFDAC may ask for them" },
    ],
    notice: { tone: "warning", title: "This isn't a final answer", body: "Only the manufacturer or NAFDAC can confirm a fake." },
    primary: { label: "Retake photos", href: "/check/photos", icon: "camera" },
    secondary: { label: "Check another", href: "/check", icon: "plus-20" },
  },
  unverified: {
    hero: "bg-bg-subtle",
    steps: [
      { icon: "search-18-dark", title: "Look for the NAFDAC number", note: "Printed on the pack. Search for it here", href: "/search" },
      { icon: "store", title: "Buy from a pharmacy or official store", note: "Ask where they get their stock" },
    ],
    notice: { tone: "neutral", title: "Unverified is not the same as fake", body: "It only means we can't compare it yet." },
    primary: { label: "Find the product", href: "/search", icon: "search-18" },
    secondary: { label: "Check another", href: "/check", icon: "plus-20" },
  },
  inconclusive: {
    hero: "bg-inconclusive-bg",
    bar: "bg-inconclusive",
    steps: [
      { icon: "camera", title: "Retake the photos", note: "In good light, holding the phone steady", href: "/check/photos" },
      { icon: "hash", title: "Type the batch code", note: "If it's hard to read in the photo", href: "/check/review" },
    ],
    notice: { tone: "inconclusive", title: "This is not a sign it's fake", body: "It only means these photos weren't enough to tell." },
    primary: { label: "Retake photos", href: "/check/photos", icon: "camera" },
    secondary: { label: "Check another", href: "/check", icon: "plus-20" },
  },
  confirmed_counterfeit: {
    hero: "bg-bg-inverse",
    steps: [
      { icon: "stethoscope", title: "If you had a reaction", note: "See a pharmacist or doctor and take the product with you" },
      { icon: "store", title: "Ask for a refund", note: "Take this result and your receipt to the seller" },
    ],
    notice: { tone: "danger", title: "Don't sell or give it away", body: "Keep it in its pack in case NAFDAC asks for it." },
    primary: { label: "Stop using · see advice", href: "#next-steps", icon: "alert-triangle" },
    secondary: { label: "Check another", href: "/check", icon: "plus-20" },
  },
};

const STEP_TINT: Record<Outcome, string> = {
  verified: "bg-verified-bg text-verified",
  suspicious: "bg-suspicious-bg text-suspicious",
  unverified: "bg-bg-subtle text-text-brand",
  inconclusive: "bg-inconclusive-bg text-inconclusive",
  confirmed_counterfeit: "bg-danger-bg text-danger",
};

export async function generateMetadata({ params }: PageProps<"/result/[id]">) {
  const check = await getRepo().getCheck((await params).id);
  return { title: check ? `${OUTCOME_COPY[check.outcome].label}: ${check.productName} · TrueCheck` : "Result · TrueCheck" };
}

export default async function ResultPage({ params }: PageProps<"/result/[id]">) {
  const { id } = await params;
  const repo = getRepo();
  const check = await repo.getCheck(id);
  if (!check) notFound();
  const product = check.productId ? await repo.getProduct(check.productId) : null;
  // The number read from the pack wasn't in the register: offer NAFDAC's portal. Display only; the outcome is unchanged.
  const registration = check.evidence.find((e) => e.check === "registration");
  const unfoundNrn = registration?.label === "Not in snapshot" ? (/We couldn't find (.+?) in our snapshot/.exec(registration.detail)?.[1] ?? null) : null;
  // Alerts are extra information: if a lookup fails, the result still shows (and the server logs it).
  const failed = (err: unknown): Alert[] => {
    console.error("[result] alert lookup failed", err);
    return [];
  };
  const needle = product ? alertNameNeedle(product.name) : null;
  const [alerts, byName] = await Promise.all([
    findAlertsForPack({ nrns: [product?.registration.nrn, unfoundNrn], batch: check.batchCode, productId: check.productId }).catch(failed),
    needle ? findAlertsByName(needle).catch(failed) : Promise.resolve([] as Alert[]),
  ]);
  // NAFDAC alerts about this product (by number or name) that don't name this pack's batch: the shopper compares the
  // batch with the alert. The outcome stays as it is; alerts that changed it are already in the evidence.
  const toCompare = matchAlerts({
    numbers: [product?.registration.nrn, unfoundNrn],
    batch: check.batchCode,
    productName: product?.name ?? null,
    notInRegister: [],
    alerts: [...alerts, ...byName.filter((a) => !alerts.some((b) => b.id === a.id))].filter((a) => a.source === "nafdac"),
  }).toCompare;
  const alertItem = check.evidence.find((e) => e.check === "nafdac_alert");
  const decidedByAlert = !!alertItem;

  const copy = OUTCOME_COPY[check.outcome];
  const view = VIEW[check.outcome];
  const dark = check.outcome === "confirmed_counterfeit";
  const checkedAt = new Date(check.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });
  const ref = check.id.slice(0, 8).toUpperCase();

  // The bar only counts the packaging comparison: registration and barcode checks support it but can be copied.
  const compared = check.evidence.filter((e) => isPhotoCheck(e.check) && e.result !== "unavailable");
  const matches = compared.filter((e) => e.result === "match").length;
  const firstEvidence = check.evidence[0];

  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm leading-5 font-medium">
          <Link href="/app" className="flex items-center gap-1.5 text-text-secondary hover:text-text-primary">
            <FigmaIcon name="arrow-left" size={14} /> Home
          </Link>
          <span className="text-text-tertiary">
            &nbsp;/&nbsp; {check.productName} · Check TC-{ref} · {checkedAt}
          </span>
        </nav>

        <section aria-labelledby="result-headline" className={`flex flex-col gap-8 rounded-[28px] p-6 md:flex-row md:items-center md:p-9 ${view.hero}`}>
          <div className="flex min-w-0 flex-1 flex-col items-start gap-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge outcome={check.outcome} size="lg" />

            </div>
            <h1
              id="result-headline"
              className={`text-[32px] leading-10 tracking-[-1.6px] md:text-[44px] md:leading-[48px] md:tracking-[-2.6px] ${dark ? "text-white" : "text-text-primary"}`}
            >
              {copy.headline}
            </h1>
            <p className={`text-lg leading-7 ${dark ? "text-white/80" : "text-text-secondary"}`}>{copy.summary}</p>

            {view.bar && compared.length > 0 && (
              <div className="flex w-full max-w-[520px] flex-col gap-2 pt-2">
                <div className="flex items-start justify-between text-text-primary">
                  <p className="text-sm leading-5 font-semibold">
                    {matches} of {compared.length} packaging signs match
                  </p>
                  <p className="font-mono text-[13px] leading-[18px] font-medium">
                    {matches} / {compared.length}
                  </p>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/70" role="presentation">
                  <div className={`h-2 rounded-[4px] ${view.bar}`} style={{ width: `${(matches / compared.length) * 100}%` }} />
                </div>
                <p className="text-xs leading-4 text-text-secondary">The packaging signs we could compare. It is not proof on its own.</p>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              <HeroAction action={view.primary} kind={dark ? "accent" : "primary"} />
              {view.secondary && <HeroAction action={view.secondary} kind="secondary" />}
            </div>
          </div>
          <HeroProduct outcome={check.outcome} />
        </section>

        {registration?.label === "Not read" && <NumberNotRead checkId={check.id} />}

        <div className="flex flex-col items-start gap-5 lg:flex-row">
          <section aria-labelledby="why" className="flex w-full min-w-0 flex-1 flex-col gap-1 rounded-[24px] bg-bg-surface p-5 shadow-elevation-1 md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <h2 id="why" className="text-lg leading-[26px] tracking-[-0.3px] text-text-primary">
                Why we said this
              </h2>
              {firstEvidence && (
                <Link
                  href={`/result/${check.id}/evidence/${firstEvidence.check}`}
                  className="flex h-8 items-center gap-2 rounded-full px-3 text-sm leading-5 font-medium text-text-brand hover:bg-bg-subtle"
                >
                  <FigmaIcon name="chevron-right-16-brand" size={16} />
                  See all evidence
                </Link>
              )}
            </div>
            <p className="px-4 pb-2 text-sm leading-5 text-text-secondary">
              <span className="font-medium text-text-primary">Rule applied:</span> {REASON_COPY[check.reason]}
            </p>
            {alertItem?.link && (
              <a
                href={alertItem.link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mx-4 mb-2 inline-flex items-center gap-1.5 self-start text-sm leading-5 font-semibold text-text-brand underline underline-offset-2"
              >
                {alertItem.link.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
            <ul className="flex flex-col">
              {check.evidence.map((item) => (
                <li key={item.check}>
                  <EvidenceRow
                    item={item}
                    title={item.check === "batch_code" && check.batchCode ? `Batch number ${check.batchCode}` : undefined}
                    href={`/result/${check.id}/evidence/${item.check}`}
                  />
                </li>
              ))}
            </ul>
            {!check.photoQualityOk && check.photoQualityNote && (
              <div className="pt-3">
                <Notice tone="warning" title="Photo quality">
                  {check.photoQualityNote}
                </Notice>
              </div>
            )}
          </section>

          <aside className="flex w-full flex-col gap-4 lg:w-[420px]">
            <section id="next-steps" aria-labelledby="next" className="flex scroll-mt-6 flex-col gap-1.5 rounded-[24px] bg-bg-surface p-6 shadow-elevation-1">
              <h2 id="next" className="text-lg leading-[26px] tracking-[-0.3px] text-text-primary">
                What to do next
              </h2>
              <ul>
                {view.steps.map((s) => (
                  <li key={s.title}>
                    <NextStep step={s} tint={STEP_TINT[check.outcome]} />
                  </li>
                ))}
              </ul>
            </section>

            <Notice tone={view.notice.tone} title={view.notice.title}>
              {view.notice.body}
            </Notice>

            {toCompare.length > 0 && !decidedByAlert && (
              <Notice
                tone="warning"
                title="NAFDAC has issued an alert about a product with this name"
                action={
                  <ul className="flex flex-col gap-1.5">
                    {toCompare.slice(0, 2).map((a) => (
                      <li key={a.id}>
                        <a
                          href={a.link ?? `/alerts/${a.id}`}
                          {...(a.link ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                          className="text-sm leading-5 font-semibold text-text-brand underline underline-offset-2"
                        >
                          {a.link ? "Read NAFDAC's notice" : "Read the alert"}
                        </a>
                        <span className="text-xs leading-4 text-text-secondary"> · {formatAlertDate(a.publishedAt)}</span>
                        {a.batchCodes.length > 0 && <span className="text-xs leading-4 text-text-secondary"> · Batch {a.batchCodes.slice(0, 3).join(", ")}</span>}
                      </li>
                    ))}
                  </ul>
                }
              >
                Compare the batch number with the alert.{check.batchCode ? ` Your batch: ${check.batchCode}.` : ""}
              </Notice>
            )}

            {unfoundNrn && <NafdacPortalHandoff nrn={unfoundNrn} />}

            {alerts.length > 0 && (
              <section aria-labelledby="alerts-for" className="flex flex-col gap-3 rounded-[24px] bg-bg-surface p-6 shadow-elevation-1">
                <h2 id="alerts-for" className="text-lg leading-[26px] tracking-[-0.3px] text-text-primary">
                  Safety alerts for this product
                </h2>
                <ul className="flex flex-col gap-2">
                  {alerts.slice(0, 3).map((a) => (
                    <li key={a.id}>
                      <Link href={`/alerts/${a.id}`} className="flex flex-col gap-1.5 rounded-2xl bg-bg-subtle p-3.5 hover:bg-brand-tint">
                        <span className="flex flex-wrap items-center gap-2">
                          <AlertKindBadge kind={a.kind} />
                          {check.batchCode && a.batchCodes.includes(normaliseBatch(check.batchCode)) && (
                            <span className="text-xs leading-4 font-semibold text-danger-fg">Names your batch</span>
                          )}
                        </span>
                        <span className="text-sm leading-5 font-medium text-text-primary">{a.title}</span>
                        <span className="text-xs leading-4 text-text-secondary">
                          {formatAlertDate(a.publishedAt)} · {alertSourceLabel(a)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="text-xs leading-4 text-text-secondary">Matched by NAFDAC number or product. Read the alert to see if it covers your pack.</p>
              </section>
            )}

            <div className="flex flex-col gap-1.5 p-1 text-xs leading-4 text-text-tertiary">
              <p>
                Checked against: {product?.referenceImages.length ? "reference packaging" : "no reference packaging"}
                {check.registrySource ? `, ${check.registrySource}` : ""}
                {check.batchCode ? `, ${check.approvedReportsForBatch} approved report${check.approvedReportsForBatch === 1 ? "" : "s"} for this batch` : ""}
              </p>
              <p>Read by {check.model} · decided by fixed rules</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link href={`/result/${check.id}/share`} className={buttonClasses({ variant: "secondary", size: "md" })}>
                <FigmaIcon name="share-18" size={18} />
                Share result
              </Link>
              <Link href={`/reports/new?check=${check.id}`} className={buttonClasses({ variant: check.outcome === "verified" ? "ghost" : "secondary", size: "md" })}>
                <Flag size={16} aria-hidden />
                Report this product
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </Page>
  );
}

function HeroAction({ action, kind }: { action: Action; kind: "primary" | "secondary" | "accent" }) {
  const tint = kind === "primary" ? "text-white" : "text-text-primary";
  return (
    <Link href={action.href} className={`${buttonClasses({ variant: kind, size: "lg" })} ${kind === "accent" ? "shadow-glow-forest" : ""}`}>
      <span className={tint}>
        <FigmaIcon name={action.icon} size={20} tint />
      </span>
      {action.label}
    </Link>
  );
}

function NextStep({ step, tint }: { step: Step; tint: string }) {
  const inner: ReactNode = (
    <>
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tint}`}>
        <FigmaIcon name={step.icon} size={18} tint />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm leading-5 font-semibold text-text-primary">{step.title}</span>
        <span className="text-xs leading-4 text-text-secondary">{step.note}</span>
      </span>
      {step.href && <FigmaIcon name="chevron-right" size={16} />}
    </>
  );
  const cls = "flex items-center gap-3.5 rounded-2xl py-2.5";
  return step.href ? (
    <Link href={step.href} className={`${cls} -mx-2 px-2 hover:bg-bg-canvas`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Figma 64:1150: product illustration. The label outline picks up the outcome colour. */
function HeroProduct({ outcome }: { outcome: Outcome }) {
  const dark = outcome === "confirmed_counterfeit";
  const label =
    outcome === "suspicious" ? "outline-2 outline-suspicious/70" : outcome === "confirmed_counterfeit" ? "outline-2 outline-danger" : "";
  return (
    <div aria-hidden="true" className={`relative hidden size-[300px] shrink-0 overflow-hidden rounded-[22px] md:block ${dark ? "" : "bg-bg-inverse"}`}>
      <div className="absolute top-[31.6px] left-[127.9px] h-[41px] w-[44.2px] rounded-[6.3px] bg-brand-accent" />
      <div className="absolute top-[72.6px] left-[134.2px] h-[15.8px] w-[31.6px] bg-border-strong" />
      <div className="absolute top-[88.4px] left-[99.5px] h-[173.7px] w-[101px] rounded-[22px] bg-bg-canvas" />
      <div className={`absolute top-[142.1px] left-[115.3px] h-[63.2px] w-[69.5px] rounded-[4.7px] bg-brand-tint ${label}`} />
      <div className="absolute top-[157.9px] left-[126.3px] h-[6.3px] w-[47.4px] bg-brand-primary" />
      <div className="absolute top-[173.7px] left-[132.6px] h-[4.7px] w-[34.7px] bg-text-tertiary" />
    </div>
  );
}
