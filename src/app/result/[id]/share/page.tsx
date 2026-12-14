import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { BackLink, Eyebrow, Logo, Page } from "@/components/layout/AppShell";
import { ShareActions } from "@/components/check/ShareActions";
import { EvidenceRow } from "@/components/ui/EvidenceRow";
import { Notice } from "@/components/ui/Notice";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getRepo } from "@/lib/data/repo";
import { OUTCOME_COPY } from "@/lib/domain/copy";

// Reads request data (search params / database), so it renders per request.
export const instant = false;

export default async function SharePage({ params }: PageProps<"/result/[id]/share">) {
  const { id } = await params;
  const check = await getRepo().getCheck(id);
  if (!check) notFound();

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/result/${check.id}`;
  const copy = OUTCOME_COPY[check.outcome];
  const text = `TrueCheck result for ${check.productName}${check.batchCode ? ` (batch ${check.batchCode})` : ""}: ${copy.label}. ${copy.headline}. This is a photo check, not proof.`;

  return (
    <Page narrow>
      <BackLink href={`/result/${check.id}`}>Back to result</BackLink>
      <div className="mt-4">
        <Eyebrow>Share result</Eyebrow>
        <h1 className="mt-3 text-3xl md:text-4xl">Send this to family, a pharmacist or the seller</h1>
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div className="rounded-card bg-bg-inverse p-6 text-white shadow-lift">
          <Logo inverse />
          <div className="mt-6">
            <StatusBadge outcome={check.outcome} size="lg" />
          </div>
          <p className="mt-4 font-display text-2xl font-medium tracking-tight">{copy.headline}</p>
          <p className="mt-1 text-white/70">{check.productName}</p>
          {check.batchCode && <p className="label-mono mt-1 text-white/60">Batch {check.batchCode}</p>}
          <ul className="mt-5 space-y-2 text-text-primary">
            {check.evidence.map((e) => (
              <li key={e.check}>
                <EvidenceRow item={e} />
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs text-white/60">A photo check, not proof. Only the manufacturer or NAFDAC can confirm a counterfeit.</p>
        </div>

        <div className="space-y-4">
          <ShareActions url={url} text={text} />
          <Notice title="What people will see">
            The result, the evidence and the batch code. No photos and nothing about you.
          </Notice>
        </div>
      </div>
    </Page>
  );
}
