import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { ROLE_IN_SUPPLY, type CompanyDetails } from "@/lib/business";
import { formatDate } from "@/lib/format";
import { signedUrls } from "@/lib/storage";
import { adminClient } from "@/lib/supabase/server";
import { CompanyDecision } from "../AdminForms";

export const metadata: Metadata = { title: "Companies · Admin · TrueCheck", robots: { index: false } };

const TABS = [
  { key: "pending", label: "Waiting" },
  { key: "verified", label: "Verified" },
  { key: "rejected", label: "Declined" },
  { key: "unverified", label: "Not submitted" },
] as const;

export default function AdminCompaniesPage({ searchParams }: PageProps<"/admin/companies">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary">Company verification</h1>
      <Suspense fallback={<div aria-hidden className="h-64 animate-pulse rounded-3xl bg-bg-subtle" />}>
        <Companies searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Companies({ searchParams }: { searchParams: PageProps<"/admin/companies">["searchParams"] }) {
  await requireAdmin("/admin/companies");
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.status) ?? TABS[0];
  const { data } = await adminClient()
    .from("companies")
    .select("*")
    .eq("status", tab.key)
    .order(tab.key === "pending" ? "submitted_at" : "created_at", { ascending: tab.key === "pending" })
    .limit(100);
  const companies = (data ?? []) as CompanyDetails[];
  const docs = await Promise.all(companies.map((c) => (tab.key === "pending" ? signedUrls("company-documents", c.documents ?? []) : Promise.resolve([] as string[]))));
  const DOC_LABELS = ["CAC certificate", "Proof of brand ownership", "Representative's ID"];

  return (
    <>
      <nav aria-label="Filter companies" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/companies?status=${t.key}`}
            aria-current={t.key === tab.key ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm leading-5 font-semibold ${t.key === tab.key ? "bg-brand-primary text-white" : "bg-bg-surface text-text-primary shadow-elevation-1"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {companies.length === 0 && <p className="text-base leading-6 text-text-secondary">Nothing here.</p>}
      <ul className="flex flex-col gap-4">
        {companies.map((c, i) => (
          <li key={c.id} className="flex flex-col gap-4 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col">
                <h2 className="text-lg leading-6 font-semibold text-text-primary">{c.name}</h2>
                <p className="text-sm leading-5 text-text-secondary">
                  {c.role_in_supply ? ROLE_IN_SUPPLY[c.role_in_supply] : "Role not given"} · created {formatDate(c.created_at)}
                  {c.submitted_at ? ` · submitted ${formatDate(c.submitted_at)}` : ""}
                </p>
              </div>
            </div>
            <dl className="grid gap-x-6 gap-y-2 text-sm leading-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["NAFDAC holder name", c.registered_name],
                ["CAC number", c.rc_number],
                ["Contact email", c.contact_email],
                ["Phone", c.phone],
                ["Website", c.website],
                ["Note", c.status_note],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-col">
                  <dt className="text-xs leading-4 text-text-secondary">{k}</dt>
                  <dd className="break-words">{v || "—"}</dd>
                </div>
              ))}
            </dl>
            {tab.key === "pending" && (
              <>
                <div className="flex flex-wrap gap-2">
                  {docs[i].map((u, j) => (
                    <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="rounded-full bg-bg-subtle px-4 py-2 text-sm leading-5 font-semibold text-text-brand hover:underline">
                      {DOC_LABELS[j] ?? `Document ${j + 1}`}
                    </a>
                  ))}
                  {docs[i].length === 0 && <span className="text-sm text-danger-fg">No documents found.</span>}
                </div>
                <p className="text-xs leading-4 text-text-tertiary">
                  Check the CAC certificate matches the company, the brand proof names the NAFDAC holder, and the ID matches the person. Links last 10 minutes.
                </p>
                <CompanyDecision companyId={c.id} registeredName={c.registered_name ?? ""} />
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
