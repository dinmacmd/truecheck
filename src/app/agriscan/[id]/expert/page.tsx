import { Check, Images } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Page, PageTitle } from "@/components/layout/AppShell";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { getProfile, requireUser } from "@/lib/auth";
import { CONFIDENCE_LABEL, scanVerdict } from "@/lib/domain/agriscan";
import { adminClient } from "@/lib/supabase/server";
import { loadScan } from "../scan";
import { ExpertForm } from "./ExpertForm";

/* Figma: C-D22 · Ask an expert (69:3186), C-M36, C-M37 · Expert request sent */

export const metadata: Metadata = { title: "Ask a crop expert · TrueCheck" };

export default function ExpertPage({ params, searchParams }: PageProps<"/agriscan/[id]/expert">) {
  return (
    <Page narrow>
      <div className="flex flex-col gap-6 pt-6">
        <Suspense fallback={<div aria-hidden className="h-96 rounded-3xl bg-bg-subtle" />}>
          <Body params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </Page>
  );
}

async function Body({ params, searchParams }: { params: PageProps<"/agriscan/[id]/expert">["params"]; searchParams: PageProps<"/agriscan/[id]/expert">["searchParams"] }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  await requireUser(`/agriscan/${id}/expert`);
  const { scan, isOwner } = await loadScan(id);
  const back = { href: `/agriscan/${id}`, label: "Result" };

  if (!isOwner) {
    return (
      <>
        <PageTitle back={back} title="Ask a crop expert" />
        <Notice tone="neutral" title="Scan again while signed in">
          This scan was made without an account, so we didn&apos;t keep the photos an expert would need.
        </Notice>
        <ButtonLink href="/agriscan" className="self-start">
          New scan
        </ButtonLink>
      </>
    );
  }

  const sent = typeof sp.sent === "string" && /^[0-9a-f-]{36}$/i.test(sp.sent) ? sp.sent : null;
  if (sent) {
    const { data } = await adminClient().from("expert_requests").select("id").eq("id", sent).eq("scan_id", id).maybeSingle();
    if (data) {
      return (
        <>
          <span className="grid size-14 place-items-center rounded-2xl bg-verified-bg text-verified">
            <Check size={26} aria-hidden />
          </span>
          <PageTitle title="Request saved">Reference AGX-{data.id.slice(0, 6).toUpperCase()}</PageTitle>
          <Notice tone="warning" title="No expert is connected yet">
            We&apos;ve saved your request with your photos and result, but TrueCheck isn&apos;t linked to an extension service yet, so nobody will contact you
            for now. For help today, contact your state&apos;s agricultural extension office (ADP).
          </Notice>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={`/agriscan/${id}`}>Back to the result</ButtonLink>
            <ButtonLink href="/agriscan" variant="secondary">
              New scan
            </ButtonLink>
          </div>
        </>
      );
    }
  }

  const profile = await getProfile();
  const r = scan.result;
  const verdict = scanVerdict(r);
  const summary = verdict === "likely" && r.likely ? `${r.likely.name} · ${CONFIDENCE_LABEL[r.likely.confidence]}` : verdict === "healthy" ? "Looked healthy" : "No confident match";
  return (
    <>
      <PageTitle back={back} title="Ask a crop expert">
        Send your photos and a few details to an extension officer or agronomist.
      </PageTitle>
      <Notice tone="warning" title="No expert is connected yet">
        You can send a request and we&apos;ll keep it, but nobody will reply for now. For help today, contact your state&apos;s agricultural extension office (ADP).
      </Notice>
      <div className="flex items-center gap-3 rounded-2xl bg-bg-surface p-4 shadow-elevation-1">
        <span className="grid size-10 place-items-center rounded-xl bg-brand-tint text-text-brand">
          <Images size={18} aria-hidden />
        </span>
        <span className="flex flex-col">
          <span className="text-sm leading-5 font-semibold text-text-primary">
            {scan.photos.length} photo{scan.photos.length === 1 ? "" : "s"} and your AgriScan result
          </span>
          <span className="text-xs leading-4 text-text-secondary">
            {scan.crop} · {summary}
          </span>
        </span>
      </div>
      <div className="rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-6">
        <ExpertForm scanId={scan.id} name={profile?.displayName ?? ""} state={profile?.state ?? ""} />
      </div>
    </>
  );
}
