import { Inbox } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BizHeader, EmptyState, Skeleton } from "@/components/business/BizUi";
import { requireCompany } from "@/lib/auth";
import { COMPANY_STATUS_CLASS, COMPANY_STATUS_LABEL, REPORT_KINDS, type CompanyStatus, type ReportKind } from "@/lib/data/reports";
import { formatDate } from "@/lib/format";
import { adminClient } from "@/lib/supabase/server";

/* Figma: B-D02 · Reports inbox (38:120) */

export const metadata: Metadata = { title: "Reports · TrueCheck for Business" };

const FILTERS: { key: string; label: string; statuses: CompanyStatus[] }[] = [
  { key: "open", label: "Open", statuses: ["new", "investigating"] },
  { key: "new", label: "New", statuses: ["new"] },
  { key: "investigating", label: "Investigating", statuses: ["investigating"] },
  { key: "done", label: "Resolved", statuses: ["confirmed_counterfeit", "genuine", "closed"] },
  { key: "all", label: "All", statuses: ["new", "investigating", "confirmed_counterfeit", "genuine", "closed"] },
];

export default function ReportsPage({ searchParams }: PageProps<"/business/reports">) {
  return (
    <>
      <BizHeader title="Reports">Consumer reports about your products, after a TrueCheck moderator approved them. Reporters&apos; identities are never shared.</BizHeader>
      <Suspense fallback={<Skeleton />}>
        <ReportTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ReportTable({ searchParams }: { searchParams: PageProps<"/business/reports">["searchParams"] }) {
  const sp = await searchParams;
  const { company } = await requireCompany("/business/reports", { verified: true });
  const filter = FILTERS.find((f) => f.key === sp.status) ?? FILTERS[0];
  const { data } = await adminClient()
    .from("reports")
    .select("id, reference, kind, product_name, batch_code, state, store_area, company_status, created_at")
    .eq("company_id", company.id)
    .eq("status", "approved")
    .in("company_status", filter.statuses)
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = data ?? [];
  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Filter reports" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key === "open" ? "/business/reports" : `/business/reports?status=${f.key}`}
            aria-current={f.key === filter.key ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm leading-5 font-semibold ${f.key === filter.key ? "bg-brand-primary text-white" : "bg-bg-surface text-text-primary shadow-elevation-1 hover:bg-bg-subtle"}`}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <EmptyState icon={<Inbox size={22} aria-hidden />} title={filter.key === "open" ? "No open reports" : "Nothing here"}>
          When a moderator approves a consumer report about one of your products, it appears here for you to investigate.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-3xl bg-bg-surface shadow-elevation-1">
          <table className="w-full min-w-[760px] text-left text-sm leading-5">
            <caption className="sr-only">{filter.label} reports</caption>
            <thead className="label-mono text-text-secondary">
              <tr className="border-b border-border-default">
                <th scope="col" className="px-5 py-3 font-medium">Report</th>
                <th scope="col" className="px-3 py-3 font-medium">Product</th>
                <th scope="col" className="px-3 py-3 font-medium">Batch</th>
                <th scope="col" className="px-3 py-3 font-medium">Where</th>
                <th scope="col" className="px-3 py-3 font-medium">Received</th>
                <th scope="col" className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-border-default last:border-b-0 hover:bg-bg-subtle">
                  <td className="px-5 py-3">
                    <Link href={`/business/reports/${r.id}`} className="flex flex-col font-semibold text-text-primary hover:underline">
                      <span className="font-mono text-xs">{r.reference}</span>
                      <span className="text-xs leading-4 font-normal text-text-secondary">{REPORT_KINDS[r.kind as ReportKind]?.label}</span>
                    </Link>
                  </td>
                  <td className="px-3 py-3">{r.product_name}</td>
                  <td className="px-3 py-3 font-mono text-xs">{r.batch_code ?? "—"}</td>
                  <td className="px-3 py-3">{[r.store_area, r.state].filter(Boolean).join(", ") || "—"}</td>
                  <td className="px-3 py-3 whitespace-nowrap">{formatDate(r.created_at)}</td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs leading-4 font-medium whitespace-nowrap ${COMPANY_STATUS_CLASS[r.company_status as CompanyStatus]}`}>
                      {COMPANY_STATUS_LABEL[r.company_status as CompanyStatus]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
