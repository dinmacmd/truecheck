import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BizCard, BizHeader, Skeleton } from "@/components/business/BizUi";
import { EvidenceRow } from "@/components/ui/EvidenceRow";
import { Notice } from "@/components/ui/Notice";
import { requireCompany } from "@/lib/auth";
import { REFERENCE_SLOTS } from "@/lib/business";
import { getRepo } from "@/lib/data/repo";
import { COMPANY_STATUS_CLASS, COMPANY_STATUS_LABEL, EVENT_TITLE, REPORT_KINDS, type CompanyStatus, type ReportEventKind, type ReportKind } from "@/lib/data/reports";
import { OUTCOME_COPY } from "@/lib/domain/copy";
import { formatDate, formatDateTime } from "@/lib/format";
import { signedUrls } from "@/lib/storage";
import { adminClient } from "@/lib/supabase/server";
import { ConfirmCounterfeitForm, InvestigationForm } from "./InvestigationForms";

/* Figma: B-D03 · Report investigation (38:186) */

export const metadata: Metadata = { title: "Report · TrueCheck for Business" };

export default function ReportInvestigationPage({ params }: PageProps<"/business/reports/[id]">) {
  return (
    <>
      <Link href="/business/reports" className="mb-4 inline-flex items-center gap-1.5 text-sm leading-5 font-semibold text-text-brand hover:underline">
        <ArrowLeft size={16} aria-hidden /> Reports
      </Link>
      <Suspense fallback={<Skeleton className="h-[480px]" />}>
        <Investigation params={params} />
      </Suspense>
    </>
  );
}

interface Row {
  id: string;
  reference: string | null;
  created_at: string;
  kind: ReportKind;
  product_id: string | null;
  product_name: string;
  batch_code: string | null;
  batch_key: string | null;
  nafdac_number: string | null;
  store_name: string | null;
  store_area: string | null;
  state: string | null;
  bought_on: string | null;
  description: string;
  photos: string[];
  check_id: string | null;
  company_status: CompanyStatus;
  company_note: string | null;
  reviewed_at: string | null;
}

async function Investigation({ params }: { params: PageProps<"/business/reports/[id]">["params"] }) {
  const { id } = await params;
  const { company } = await requireCompany(`/business/reports/${id}`, { verified: true });
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const admin = adminClient();
  // Never select user_id: reporters stay anonymous to companies.
  const { data } = await admin
    .from("reports")
    .select("id, reference, created_at, kind, product_id, product_name, batch_code, batch_key, nafdac_number, store_name, store_area, state, bought_on, description, photos, check_id, company_status, company_note, reviewed_at")
    .eq("id", id)
    .eq("company_id", company.id)
    .eq("status", "approved")
    .maybeSingle<Row>();
  if (!data) notFound();
  const r = data;
  const repo = getRepo();
  const [photoUrls, { data: events }, check, product, sameBatch] = await Promise.all([
    signedUrls("report-photos", r.photos ?? []),
    admin.from("report_events").select("id, actor, kind, body, created_at").eq("report_id", id).order("created_at"),
    r.check_id ? repo.getCheck(r.check_id) : Promise.resolve(null),
    r.product_id ? repo.getProduct(r.product_id) : Promise.resolve(null),
    r.product_id && r.batch_key
      ? admin.from("reports").select("id", { count: "exact", head: true }).eq("product_id", r.product_id).eq("batch_key", r.batch_key).eq("status", "approved").neq("id", id)
      : Promise.resolve({ count: 0 }),
  ]);
  const refs = new Map((product?.referenceImages ?? []).map((x) => [x.slot, x.src]));
  const timeline = (events ?? []) as { id: string; actor: string; kind: ReportEventKind; body: string; created_at: string }[];
  const canConfirm = company.role === "owner" || company.role === "admin";
  const resolved = r.company_status === "confirmed_counterfeit";

  return (
    <>
      <BizHeader
        title={r.product_name}
        actions={<span className={`rounded-full px-3 py-1 text-sm leading-5 font-medium ${COMPANY_STATUS_CLASS[r.company_status]}`}>{COMPANY_STATUS_LABEL[r.company_status]}</span>}
      >
        <span className="font-mono">{r.reference}</span> · received {formatDate(r.created_at)} · {REPORT_KINDS[r.kind]?.label}
      </BizHeader>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          <BizCard title="What was reported">
            <dl className="grid gap-x-6 gap-y-3 text-sm leading-5 sm:grid-cols-2">
              <Item label="Batch">{r.batch_code ? <span className="font-mono">{r.batch_code}</span> : "Not given"}</Item>
              <Item label="NAFDAC number on the pack">{r.nafdac_number ? <span className="font-mono">{r.nafdac_number}</span> : "Not given"}</Item>
              <Item label="Bought at">{[r.store_name, r.store_area, r.state].filter(Boolean).join(", ") || "Not given"}</Item>
              <Item label="Bought on">{r.bought_on ? formatDate(r.bought_on) : "Not given"}</Item>
            </dl>
            {r.description && <p className="rounded-2xl bg-bg-subtle p-4 text-sm leading-5 whitespace-pre-line text-text-primary">{r.description}</p>}
            {(sameBatch.count ?? 0) > 0 && (
              <Notice tone="warning" title={`${sameBatch.count} other approved report${sameBatch.count === 1 ? "" : "s"} for this batch`}>
                Reports about the same product and batch code.
              </Notice>
            )}
          </BizCard>

          <BizCard title="Reporter's photos beside your reference photos">
            {photoUrls.length === 0 ? (
              <p className="text-sm leading-5 text-text-secondary">The reporter didn&apos;t add photos.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {photoUrls.map((u, i) => (
                  <li key={u}>
                    <a href={u} target="_blank" rel="noopener noreferrer" className="block">
                      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                      <img src={u} alt={`Reporter's photo ${i + 1}`} className="aspect-square w-full rounded-xl bg-bg-subtle object-cover" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-col gap-2">
              <p className="text-sm leading-5 font-medium text-text-primary">Your reference photos</p>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {REFERENCE_SLOTS.map((s) => {
                  const src = refs.get(s.slot);
                  return (
                    <li key={s.slot} className="flex flex-col gap-1">
                      {src ? (
                        // eslint-disable-next-line @next/next/no-img-element -- public Supabase storage URL
                        <img src={src} alt={`Genuine ${s.label.toLowerCase()}`} className="aspect-square w-full rounded-xl bg-bg-subtle object-contain" />
                      ) : (
                        <span className="grid aspect-square place-items-center rounded-xl bg-bg-subtle text-xs text-text-tertiary">No photo</span>
                      )}
                      <span className="text-xs leading-4 text-text-secondary">{s.label}</span>
                    </li>
                  );
                })}
              </ul>
              {r.product_id && refs.size < REFERENCE_SLOTS.length && (
                <Link href={`/business/products/${r.product_id}`} className="text-sm leading-5 font-semibold text-text-brand hover:underline">
                  Add reference photos
                </Link>
              )}
            </div>
          </BizCard>

          {check && (
            <BizCard title="The reporter's TrueCheck result">
              <p className="text-sm leading-5 text-text-secondary">
                {OUTCOME_COPY[check.outcome].label} · {formatDateTime(check.createdAt)}. A photo comparison by AI, not proof.
              </p>
              <div className="flex flex-col gap-2 rounded-2xl bg-bg-subtle p-2">
                {check.evidence.map((e) => (
                  <EvidenceRow key={e.check} item={e} />
                ))}
              </div>
            </BizCard>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <BizCard title="Your response">
            {resolved ? (
              <Notice tone="danger" title="Confirmed counterfeit">
                Checks of batch <span className="font-mono">{r.batch_key}</span> now show “Confirmed counterfeit”.
              </Notice>
            ) : (
              <>
                <InvestigationForm reportId={r.id} current={r.company_status} />
                <div className="flex flex-col gap-2 border-t border-border-default pt-4">
                  {!canConfirm ? (
                    <p className="text-xs leading-4 text-text-secondary">Owners and admins can confirm a counterfeit.</p>
                  ) : r.product_id && r.batch_key ? (
                    <ConfirmCounterfeitForm reportId={r.id} companyName={company.name} productName={r.product_name} batch={r.batch_key} />
                  ) : (
                    <p className="text-xs leading-4 text-text-secondary">This report has no batch code, so a counterfeit can&apos;t be confirmed from it.</p>
                  )}
                </div>
              </>
            )}
          </BizCard>
          <BizCard title="Timeline">
            <ol className="flex flex-col gap-3">
              {timeline.map((e) => (
                <li key={e.id} className="flex flex-col border-l-2 border-border-default pl-3">
                  <span className="text-sm leading-5 font-semibold text-text-primary">{e.kind === "company_note" ? "Your message to the reporter" : EVENT_TITLE[e.kind]}</span>
                  {e.body && e.kind !== "sent" && <span className="text-sm leading-5 whitespace-pre-line text-text-secondary">{e.body}</span>}
                  <span className="text-xs leading-4 text-text-tertiary">{formatDateTime(e.created_at)}</span>
                </li>
              ))}
            </ol>
          </BizCard>
        </div>
      </div>
    </>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs leading-4 text-text-secondary">{label}</dt>
      <dd className="text-text-primary">{children}</dd>
    </div>
  );
}
