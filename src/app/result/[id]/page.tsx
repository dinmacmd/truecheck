import { notFound } from "next/navigation";
import { Page } from "@/components/layout/AppShell";
import { ButtonLink } from "@/components/ui/Button";
import { EvidenceRow } from "@/components/ui/EvidenceRow";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { OUTCOME_STYLE, SampleLabel, StatusBadge } from "@/components/ui/StatusBadge";
import { getRepo } from "@/lib/data/repo";
import { OUTCOME_COPY, REASON_COPY } from "@/lib/domain/copy";
import { SUSPICIOUS_REPORT_THRESHOLD } from "@/lib/domain/outcome";

// Reads request data (search params / database), so it renders per request.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/result/[id]">) {
  const check = await getRepo().getCheck((await params).id);
  return { title: check ? `${OUTCOME_COPY[check.outcome].label}: ${check.productName} · TrueCheck` : "Result · TrueCheck" };
}

export default async function ResultPage({ params }: PageProps<"/result/[id]">) {
  const { id } = await params;
  const check = await getRepo().getCheck(id);
  if (!check) notFound();

  const copy = OUTCOME_COPY[check.outcome];
  const isCounterfeit = check.outcome === "confirmed_counterfeit";
  const style = OUTCOME_STYLE[check.outcome];
  const checkedAt = new Date(check.createdAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });

  return (
    <Page>
      <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div>
          <section
            className={`rounded-card p-6 md:p-8 ${isCounterfeit ? "bg-bg-inverse text-white" : `${style.bg}`}`}
            aria-labelledby="result-headline"
          >
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge outcome={check.outcome} size="lg" />
              {check.usedSampleData && <SampleLabel>Sample registry data</SampleLabel>}
            </div>
            <h1 id="result-headline" className={`mt-5 text-3xl leading-tight md:text-4xl ${isCounterfeit ? "text-white" : "text-text-primary"}`}>
              {copy.headline}
            </h1>
            <p className={`mt-3 max-w-2xl text-base leading-relaxed ${isCounterfeit ? "text-white/80" : "text-text-secondary"}`}>{copy.summary}</p>
            <dl className={`mt-6 grid gap-4 text-sm sm:grid-cols-3 ${isCounterfeit ? "text-white/80" : "text-text-secondary"}`}>
              <div>
                <dt className="label-mono opacity-70">Product</dt>
                <dd className={`mt-1 font-medium ${isCounterfeit ? "text-white" : "text-text-primary"}`}>{check.productName}</dd>
              </div>
              <div>
                <dt className="label-mono opacity-70">Batch</dt>
                <dd className={`mt-1 font-mono ${isCounterfeit ? "text-white" : "text-text-primary"}`}>{check.batchCode ?? "Not read"}</dd>
              </div>
              <div>
                <dt className="label-mono opacity-70">Checked</dt>
                <dd className={`mt-1 ${isCounterfeit ? "text-white" : "text-text-primary"}`}>{checkedAt}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="evidence" className="mt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="evidence" className="text-2xl">What we checked</h2>
              <p className="label-mono text-text-tertiary">Read by AI · decided by rules</p>
            </div>
            <p className="mt-2 text-sm text-text-secondary">
              <strong className="font-medium text-text-primary">Why this result:</strong> {REASON_COPY[check.reason]}
            </p>
            <ul className="mt-4 space-y-3">
              {check.evidence.map((item) => (
                <li key={item.check}>
                  <EvidenceRow item={item} href={`/result/${check.id}/evidence/${item.check}`} />
                </li>
              ))}
            </ul>
            {!check.photoQualityOk && check.photoQualityNote && (
              <div className="mt-4">
                <Notice tone="warning" title="Photo quality">{check.photoQualityNote}</Notice>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-card bg-bg-surface p-5 shadow-soft">
            <p className="label-mono text-text-tertiary">What to do now</p>
            <p className="mt-2 leading-relaxed">{copy.nextStep}</p>
            <div className="mt-5 flex flex-col gap-2">
              <ButtonLink href={`/result/${check.id}/share`} full icon={<Icon name="share" size={18} />}>
                Share result
              </ButtonLink>
              {check.outcome === "inconclusive" && (
                <ButtonLink href="/check/photos" variant="secondary" full icon={<Icon name="refresh" size={18} />}>
                  Retake photos
                </ButtonLink>
              )}
              <ButtonLink href="/check" variant="ghost" full>
                Check another product
              </ButtonLink>
            </div>
          </div>

          {check.batchCode && (
            <div className="rounded-card bg-bg-surface p-5 shadow-soft">
              <div className="flex items-center justify-between gap-2">
                <p className="label-mono text-text-tertiary">Community reports</p>
                <SampleLabel>Demo data</SampleLabel>
              </div>
              <p className="mt-2 font-display text-3xl font-medium tracking-tight">{check.approvedReportsForBatch}</p>
              <p className="text-sm text-text-secondary">
                approved report{check.approvedReportsForBatch === 1 ? "" : "s"} for batch {check.batchCode}. {SUSPICIOUS_REPORT_THRESHOLD}+ marks a batch Suspicious.
              </p>
            </div>
          )}

          <Notice title="How to read this">
            The AI describes what it sees in your photos. It can be wrong, so it never decides alone: fixed rules decide the result, and only the manufacturer or NAFDAC can confirm a counterfeit.
          </Notice>
        </aside>
      </div>
    </Page>
  );
}
