import { BellRing } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertKindBadge } from "@/components/alerts/AlertCard";
import { BizCard, BizHeader, EmptyState, Skeleton } from "@/components/business/BizUi";
import { requireCompany } from "@/lib/auth";
import { companyProducts } from "@/lib/business";
import { alertsForCompany, alertSourceLabel, formatAlertDate } from "@/lib/data/alerts";
import { formatDate } from "@/lib/format";
import { adminClient } from "@/lib/supabase/server";

/* Figma: B-D06 · Market monitoring (39:401) */

export const metadata: Metadata = { title: "Monitoring · TrueCheck for Business" };

export default function MonitoringPage() {
  return (
    <>
      <BizHeader title="Monitoring">Where your products are being flagged: suspicious consumer checks, confirmed counterfeits and public alerts that name them.</BizHeader>
      <Suspense fallback={<Skeleton />}>
        <Monitoring />
      </Suspense>
    </>
  );
}

async function Monitoring() {
  const { company } = await requireCompany("/business/monitoring", { verified: true });
  const products = await companyProducts(company.id);
  if (!products.length) {
    return (
      <EmptyState icon={<BellRing size={22} aria-hidden />} title="Nothing to monitor yet">
        Add your products first.{" "}
        <Link href="/business/products/new" className="font-semibold text-text-brand hover:underline">
          Add a product
        </Link>
      </EmptyState>
    );
  }
  const [alerts, { data: confirmations }] = await Promise.all([
    alertsForCompany({ companyId: company.id, productIds: products.map((p) => p.id), nrns: products.map((p) => p.nrn) }),
    adminClient().from("counterfeit_confirmations").select("id, product_id, batch_code, created_at, report_id").eq("company_id", company.id).is("revoked_at", null).order("created_at", { ascending: false }).limit(50),
  ]);
  const names = new Map(products.map((p) => [p.id, p.name]));
  const flagged = products.filter((p) => p.suspicious30 > 0).sort((a, b) => b.suspicious30 - a.suspicious30);

  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <BizCard title="Suspicious checks, last 30 days">
        {flagged.length === 0 ? (
          <p className="text-sm leading-5 text-text-secondary">No consumer check of your products came back suspicious in the last 30 days.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-default">
            {flagged.map((p) => (
              <li key={p.id}>
                <Link href={`/business/products/${p.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:opacity-80">
                  <span className="min-w-0 truncate text-sm leading-5 font-semibold text-text-primary">{p.name}</span>
                  <span className="shrink-0 text-sm leading-5 text-text-secondary tabular-nums">
                    {p.suspicious30} of {p.checks30}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs leading-4 text-text-tertiary">A suspicious result is a photo comparison by AI, not proof. Look at reports before acting.</p>
      </BizCard>

      <BizCard title="Batches you confirmed as counterfeit">
        {(confirmations ?? []).length === 0 ? (
          <p className="text-sm leading-5 text-text-secondary">None. You can confirm a counterfeit batch from a consumer report.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-default">
            {(confirmations ?? []).map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-sm leading-5">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-semibold text-text-primary">{names.get(c.product_id) ?? c.product_id}</span>
                  <span className="text-xs leading-4 text-text-secondary">
                    Batch <span className="font-mono">{c.batch_code}</span> · {formatDate(c.created_at)}
                  </span>
                </span>
                {c.report_id && (
                  <Link href={`/business/reports/${c.report_id}`} className="shrink-0 text-sm font-semibold text-text-brand hover:underline">
                    Report
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </BizCard>

      <BizCard title="Alerts that name your products" className="xl:col-span-2">
        {alerts.length === 0 ? (
          <p className="text-sm leading-5 text-text-secondary">No public alert names your products by NAFDAC number.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-default">
            {alerts.map((a) => (
              <li key={a.id}>
                <Link href={`/alerts/${a.id}`} className="flex flex-wrap items-start justify-between gap-3 py-3 hover:opacity-80">
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-sm leading-5 font-semibold text-text-primary">{a.title}</span>
                    <span className="text-xs leading-4 text-text-secondary">
                      {alertSourceLabel(a)} · {formatAlertDate(a.publishedAt)}
                      {a.batchCodes.length ? ` · batch ${a.batchCodes.join(", ")}` : ""}
                    </span>
                  </span>
                  <AlertKindBadge kind={a.kind} />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs leading-4 text-text-tertiary">NAFDAC alerts come from a snapshot of NAFDAC&apos;s public alerts, not a live feed.</p>
      </BizCard>
    </div>
  );
}
