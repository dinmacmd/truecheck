import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { adminClient } from "@/lib/supabase/server";
import { setExpertRequestStatus } from "../actions";

export const metadata: Metadata = { title: "Expert requests · Admin · TrueCheck", robots: { index: false } };

export default function AdminExpertsPage({ searchParams }: PageProps<"/admin/experts">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary">Expert requests</h1>
        <p className="text-sm leading-5 text-text-secondary">From AgriScan. No extension experts are connected yet: people were told so and pointed to their state ADP office.</p>
      </div>
      <Suspense fallback={<div aria-hidden className="h-64 animate-pulse rounded-3xl bg-bg-subtle" />}>
        <Requests searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Requests({ searchParams }: { searchParams: PageProps<"/admin/experts">["searchParams"] }) {
  await requireAdmin("/admin/experts");
  const status = (await searchParams).status === "closed" ? "closed" : "open";
  const { data } = await adminClient()
    .from("expert_requests")
    .select("id, scan_id, name, contact, state, message, status, created_at, agriscans(crop)")
    .eq("status", status)
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as unknown as { id: string; scan_id: string | null; name: string; contact: string; state: string | null; message: string; status: string; created_at: string; agriscans: { crop: string } | null }[];
  return (
    <>
      <nav aria-label="Filter requests" className="flex gap-2">
        {(["open", "closed"] as const).map((s) => (
          <Link key={s} href={`/admin/experts?status=${s}`} aria-current={s === status ? "page" : undefined} className={`rounded-full px-4 py-2 text-sm leading-5 font-semibold capitalize ${s === status ? "bg-brand-primary text-white" : "bg-bg-surface shadow-elevation-1"}`}>
            {s}
          </Link>
        ))}
      </nav>
      {rows.length === 0 && <p className="text-base leading-6 text-text-secondary">Nothing here.</p>}
      <ul className="flex flex-col gap-3">
        {rows.map((m) => (
          <li key={m.id} className="flex flex-col gap-2 rounded-3xl bg-bg-surface p-5 shadow-elevation-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="text-sm leading-5">
                <strong className="font-semibold">{m.name}</strong> · {m.contact}
                {m.state ? ` · ${m.state}` : ""}
                {m.agriscans?.crop ? ` · ${m.agriscans.crop}` : ""}
                <span className="block text-xs leading-4 text-text-secondary">{formatDateTime(m.created_at)}</span>
              </p>
              <form action={setExpertRequestStatus}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="status" value={m.status === "open" ? "closed" : "open"} />
                <button type="submit" className="h-8 rounded-full bg-bg-subtle px-3 text-xs font-semibold hover:bg-border-default">
                  {m.status === "open" ? "Mark done" : "Reopen"}
                </button>
              </form>
            </div>
            {m.message && <p className="text-sm leading-5 whitespace-pre-line text-text-primary">{m.message}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}
