import { CheckCircle2, Circle, Loader, MessageSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Page } from "@/components/layout/AppShell";
import { Notice } from "@/components/ui/Notice";
import { requireUser } from "@/lib/auth";
import { EVENT_TITLE, REPORT_KINDS, type CompanyStatus, type ReportEventKind, type ReportKind, type ReportStatus } from "@/lib/data/reports";
import { formatDate, formatDateTime } from "@/lib/format";
import { signedUrls } from "@/lib/storage";
import { userClient } from "@/lib/supabase/server";
import { myReports, ReportsHeader, ReportsList, StatusPill } from "../ReportsList";
import { ReportActions } from "./ReportActions";

/* Figma: C-D26 · Report sent (71:3729), C-D27 · My reports and status (71:3827), C-M42, C-M44 */

export const metadata: Metadata = { title: "Report status · TrueCheck" };

export default function ReportPage({ params, searchParams }: PageProps<"/reports/[id]">) {
  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <ReportsHeader />
        <Suspense fallback={<div aria-hidden className="h-96 rounded-3xl bg-bg-subtle" />}>
          <Body params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </Page>
  );
}

interface ReportRow {
  id: string;
  reference: string | null;
  created_at: string;
  kind: ReportKind;
  product_id: string | null;
  product_name: string;
  batch_code: string | null;
  store_name: string | null;
  store_area: string | null;
  state: string | null;
  bought_on: string | null;
  description: string;
  photos: string[];
  status: ReportStatus;
  reviewed_at: string | null;
  reviewer_note: string | null;
  company_id: string | null;
  company_status: CompanyStatus;
  company_note: string | null;
  check_id: string | null;
}

async function Body({ params, searchParams }: { params: PageProps<"/reports/[id]">["params"]; searchParams: PageProps<"/reports/[id]">["searchParams"] }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/reports/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await userClient();
  // RLS: only the reporter's own report comes back.
  const { data } = await db.from("reports").select("*").eq("id", id).eq("user_id", user.id).maybeSingle<ReportRow>();
  if (!data) notFound();
  const [reports, { data: events }, photoUrls] = await Promise.all([
    myReports(user.id),
    db.from("report_events").select("id, actor, kind, body, created_at").eq("report_id", id).order("created_at"),
    signedUrls("report-photos", data.photos ?? []),
  ]);
  const timeline = (events ?? []) as { id: string; actor: string; kind: ReportEventKind; body: string; created_at: string }[];
  const where = [data.store_name, data.store_area, data.state].filter(Boolean).join(", ");
  const waiting = data.status === "pending";

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[400px_minmax(0,1fr)]">
      <div className="max-lg:hidden">
        <ReportsList reports={reports} activeId={id} />
      </div>
      <article className="flex flex-col gap-5 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-7">
        {sp.sent === "1" && (
          <Notice tone="success" title="Report sent. Thank you">
            Reference <span className="font-mono">{data.reference}</span>. A moderator will look at it within 3 working days. We&apos;ll let you know in
            Notifications.
          </Notice>
        )}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="text-2xl leading-8 tracking-[-0.8px] text-text-primary">{data.product_name}</h2>
            <p className="font-mono text-xs leading-4 text-text-secondary">
              {data.reference}
              {where && ` · ${where}`}
            </p>
          </div>
          <StatusPill row={data} />
        </div>

        <ol className="flex flex-col gap-4" aria-label="What's happened so far">
          {timeline.map((e) => (
            <li key={e.id} className="flex gap-3">
              <CheckCircle2 size={22} aria-hidden className="shrink-0 text-verified" />
              <div className="flex min-w-0 flex-col">
                <span className="text-sm leading-5 font-semibold text-text-primary">{EVENT_TITLE[e.kind]}</span>
                <span className="text-xs leading-4 text-text-secondary">{formatDateTime(e.created_at)}</span>
                {e.body && <p className="mt-1 text-sm leading-5 whitespace-pre-line text-text-primary">{e.body}</p>}
              </div>
            </li>
          ))}
          {waiting && (
            <li className="flex gap-3">
              <Loader size={22} aria-hidden className="shrink-0 text-brand-secondary" />
              <div className="flex flex-col">
                <span className="text-sm leading-5 font-semibold text-text-primary">Waiting for a moderator</span>
                <span className="text-xs leading-4 text-text-secondary">Usually within 3 working days</span>
              </div>
            </li>
          )}
          {(waiting || (data.status === "approved" && data.company_status !== "closed" && data.company_status !== "genuine" && data.company_status !== "confirmed_counterfeit")) && (
            <li className="flex gap-3">
              <Circle size={22} aria-hidden className="shrink-0 text-text-tertiary" />
              <div className="flex flex-col">
                <span className="text-sm leading-5 font-medium text-text-secondary">Outcome</span>
                <span className="text-xs leading-4 text-text-secondary">You&apos;ll get a notification</span>
              </div>
            </li>
          )}
        </ol>

        {data.reviewer_note && (
          <div className="flex flex-col gap-1.5 rounded-2xl bg-brand-tint p-4">
            <p className="flex items-center gap-2 text-sm leading-5 font-semibold text-text-primary">
              <MessageSquare size={16} aria-hidden /> Message from the moderator{data.reviewed_at && ` · ${formatDate(data.reviewed_at, { year: false })}`}
            </p>
            <p className="text-sm leading-5 whitespace-pre-line text-text-primary">{data.reviewer_note}</p>
          </div>
        )}
        {data.company_note && (
          <div className="flex flex-col gap-1.5 rounded-2xl bg-bg-subtle p-4">
            <p className="flex items-center gap-2 text-sm leading-5 font-semibold text-text-primary">
              <MessageSquare size={16} aria-hidden /> Message from the manufacturer
            </p>
            <p className="text-sm leading-5 whitespace-pre-line text-text-primary">{data.company_note}</p>
          </div>
        )}

        <details className="group rounded-2xl border border-border-default">
          <summary className="cursor-pointer px-4 py-3 text-sm leading-5 font-semibold text-text-primary">What you reported</summary>
          <dl className="flex flex-col gap-2 border-t border-border-default px-4 py-3 text-sm leading-5">
            <div className="flex gap-3">
              <dt className="w-28 shrink-0 text-text-secondary">Problem</dt>
              <dd className="text-text-primary">{REPORT_KINDS[data.kind]?.label}</dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-28 shrink-0 text-text-secondary">Details</dt>
              <dd className="whitespace-pre-line text-text-primary">{data.description}</dd>
            </div>
            {data.batch_code && (
              <div className="flex gap-3">
                <dt className="w-28 shrink-0 text-text-secondary">Batch</dt>
                <dd className="font-mono text-text-primary">{data.batch_code}</dd>
              </div>
            )}
            {data.bought_on && (
              <div className="flex gap-3">
                <dt className="w-28 shrink-0 text-text-secondary">Bought</dt>
                <dd className="text-text-primary">{formatDate(data.bought_on)}</dd>
              </div>
            )}
            {data.check_id && (
              <div className="flex gap-3">
                <dt className="w-28 shrink-0 text-text-secondary">Check</dt>
                <dd>
                  <Link href={`/result/${data.check_id}`} className="font-semibold text-text-brand underline">
                    See the check
                  </Link>
                </dd>
              </div>
            )}
          </dl>
          {photoUrls.length > 0 && (
            <ul className="grid grid-cols-3 gap-2 px-4 pb-4 sm:grid-cols-4">
              {photoUrls.map((u, i) => (
                <li key={u}>
                  <a href={u} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                    <img src={u} alt={`Your photo ${i + 1}`} className="aspect-square w-full rounded-xl object-cover" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </details>

        <ReportActions id={data.id} canWithdraw={waiting} canAdd={data.status === "pending" || data.status === "approved"} />
      </article>
    </div>
  );
}
