import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getRepo } from "@/lib/data/repo";
import { REPORT_KINDS, type ReportKind } from "@/lib/data/reports";
import { OUTCOME_COPY } from "@/lib/domain/copy";
import { formatDate } from "@/lib/format";
import { signedUrls } from "@/lib/storage";
import { adminClient } from "@/lib/supabase/server";
import { ReportDecision } from "../AdminForms";

export const metadata: Metadata = { title: "Reports · Admin · TrueCheck", robots: { index: false } };

export default function AdminReportsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary">Reports to moderate</h1>
        <p className="text-sm leading-5 text-text-secondary">
          Approve reports that describe a real product problem in good faith. Approved reports go to the manufacturer if it&apos;s verified, and 3 for the same
          batch publish a community alert.
        </p>
      </div>
      <Suspense fallback={<div aria-hidden className="h-64 animate-pulse rounded-3xl bg-bg-subtle" />}>
        <Reports />
      </Suspense>
    </div>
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
  nafdac_number: string | null;
  store_name: string | null;
  store_area: string | null;
  state: string | null;
  bought_on: string | null;
  description: string;
  photos: string[];
  check_id: string | null;
}

async function Reports() {
  await requireAdmin("/admin/reports");
  const { data } = await adminClient()
    .from("reports")
    .select("id, reference, created_at, kind, product_id, product_name, batch_code, nafdac_number, store_name, store_area, state, bought_on, description, photos, check_id")
    .eq("status", "pending")
    .order("created_at")
    .limit(30);
  const reports = (data ?? []) as Row[];
  if (!reports.length) return <p className="text-base leading-6 text-text-secondary">No reports waiting.</p>;
  const repo = getRepo();
  const extras = await Promise.all(
    reports.map(async (r) => {
      const [photos, check, product] = await Promise.all([
        signedUrls("report-photos", r.photos ?? []),
        r.check_id ? repo.getCheck(r.check_id) : Promise.resolve(null),
        r.product_id ? repo.getProduct(r.product_id) : Promise.resolve(null),
      ]);
      return { photos, check, product };
    }),
  );
  return (
    <ul className="flex flex-col gap-4">
      {reports.map((r, i) => {
        const { photos, check, product } = extras[i];
        return (
          <li key={r.id} className="flex flex-col gap-4 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-6">
            <div className="flex flex-col">
              <h2 className="text-lg leading-6 font-semibold text-text-primary">{r.product_name}</h2>
              <p className="text-sm leading-5 text-text-secondary">
                <span className="font-mono">{r.reference}</span> · {REPORT_KINDS[r.kind]?.label} · sent {formatDate(r.created_at)}
              </p>
            </div>
            <dl className="grid gap-x-6 gap-y-2 text-sm leading-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Registered product", product ? `${product.registration.productName} · ${product.registration.nrn} · ${product.registration.holder ?? ""}` : "Not linked to a registration"],
                ["NAFDAC number on the pack", r.nafdac_number],
                ["Batch", r.batch_code],
                ["Bought at", [r.store_name, r.store_area, r.state].filter(Boolean).join(", ")],
                ["Bought on", r.bought_on ? formatDate(r.bought_on) : null],
                ["TrueCheck result", check ? OUTCOME_COPY[check.outcome].label : null],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-col">
                  <dt className="text-xs leading-4 text-text-secondary">{k}</dt>
                  <dd className="break-words">{v || "—"}</dd>
                </div>
              ))}
            </dl>
            {r.description && <p className="rounded-2xl bg-bg-subtle p-4 text-sm leading-5 whitespace-pre-line">{r.description}</p>}
            {check && (
              <Link href={`/result/${check.id}`} className="text-sm leading-5 font-semibold text-text-brand hover:underline" target="_blank">
                Open the check result
              </Link>
            )}
            {photos.length > 0 && (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {photos.map((u, j) => (
                  <li key={u}>
                    <a href={u} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                      <img src={u} alt={`Photo ${j + 1}`} className="aspect-square w-full rounded-xl bg-bg-subtle object-cover" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <ReportDecision reportId={r.id} />
          </li>
        );
      })}
    </ul>
  );
}
