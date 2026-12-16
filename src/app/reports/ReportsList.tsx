import { Flag, Package } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { reporterStatus, TONE_CLASS, type CompanyStatus, type ReportStatus } from "@/lib/data/reports";
import { formatDate } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";

export interface ReportListRow {
  id: string;
  reference: string | null;
  product_name: string;
  created_at: string;
  status: ReportStatus;
  company_status: CompanyStatus;
  company_id: string | null;
}

export async function myReports(userId: string): Promise<ReportListRow[]> {
  const { data } = await (await userClient())
    .from("reports")
    .select("id, reference, product_name, created_at, status, company_status, company_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  return (data ?? []) as ReportListRow[];
}

export function StatusPill({ row }: { row: Pick<ReportListRow, "status" | "company_status" | "company_id"> }) {
  const s = reporterStatus(row);
  return <span className={`inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs leading-4 font-medium whitespace-nowrap ${TONE_CLASS[s.tone]}`}>{s.label}</span>;
}

/** Figma: C-D27 left column (71:3827), C-M43 · My reports. */
export function ReportsList({ reports, activeId }: { reports: ReportListRow[]; activeId?: string }) {
  if (!reports.length) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl bg-bg-surface px-6 py-12 text-center shadow-elevation-1">
        <span className="grid size-12 place-items-center rounded-2xl bg-brand-tint text-text-brand">
          <Flag size={22} aria-hidden />
        </span>
        <p className="text-base leading-6 font-semibold text-text-primary">No reports yet</p>
        <p className="max-w-sm text-sm leading-5 text-text-secondary">If a product doesn&apos;t look right, report it. A moderator reads every report.</p>
        <ButtonLink href="/reports/new">Report a product</ButtonLink>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-1 rounded-3xl bg-bg-surface p-2 shadow-elevation-1">
      {reports.map((r) => (
        <li key={r.id}>
          <Link
            href={`/reports/${r.id}`}
            aria-current={r.id === activeId ? "page" : undefined}
            className={`flex items-center gap-3 rounded-2xl p-3 ${r.id === activeId ? "bg-brand-tint" : "hover:bg-bg-subtle"}`}
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-bg-inverse text-brand-accent">
              <Package size={18} aria-hidden />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm leading-5 font-semibold text-text-primary">{r.product_name}</span>
              <span className="font-mono text-xs leading-4 text-text-secondary">
                {r.reference} · {formatDate(r.created_at, { year: false })}
              </span>
            </span>
            <StatusPill row={r} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ReportsHeader() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary md:text-[40px] md:leading-[44px] md:tracking-[-2.6px]">My reports</h1>
      <ButtonLink href="/reports/new" variant="secondary" icon={<Flag size={16} aria-hidden />}>
        New report
      </ButtonLink>
    </div>
  );
}
