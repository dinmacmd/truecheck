import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BizHeader, Skeleton } from "@/components/business/BizUi";
import { Notice } from "@/components/ui/Notice";
import { requireCompany } from "@/lib/auth";
import { companyDetails } from "@/lib/business";
import { formatIsoDate } from "@/lib/data/greenbook";
import { holderMatches, normaliseHolder } from "@/lib/domain/holder";
import { adminClient } from "@/lib/supabase/server";
import { ClaimButton } from "../forms";

/* Figma: B-D05 · Register a product (39:704), step 1: choose the registration. */

export const metadata: Metadata = { title: "Add a product · TrueCheck for Business" };

export default function NewProductPage({ searchParams }: PageProps<"/business/products/new">) {
  return (
    <>
      <BizHeader title="Add a product">Choose from the products the NAFDAC Greenbook lists under your company. Then add reference photos.</BizHeader>
      <Suspense fallback={<Skeleton />}>
        <Registrations searchParams={searchParams} />
      </Suspense>
    </>
  );
}

type Row = { greenbook_id: number; nrn: string; product_name: string; category: string | null; holder: string | null; approval_date: string | null };

async function Registrations({ searchParams }: { searchParams: PageProps<"/business/products/new">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const { company } = await requireCompany("/business/products/new");
  const details = await companyDetails(company.id);
  const name = details?.registered_name ?? "";
  const words = normaliseHolder(name).split(" ").filter((w) => w.length >= 3);
  if (!words.length) {
    return (
      <Notice tone="warning" title="Add your registered name first">
        We match products by the holder name in the Greenbook. Set it in{" "}
        <Link href="/business/settings" className="font-semibold underline">
          Settings
        </Link>
        .
      </Notice>
    );
  }

  const admin = adminClient();
  const { data: snap } = await admin.from("registry_snapshots").select("id").eq("is_current", true).maybeSingle();
  if (!snap) return <Notice tone="warning" title="The NAFDAC register isn't loaded">Products can be added once the Greenbook snapshot is imported.</Notice>;
  // Narrow by the longest word of the name in the database, then match the whole name in code.
  const key = [...words].sort((a, b) => b.length - a.length)[0];
  let query = admin.from("registrations").select("greenbook_id, nrn, product_name, category, holder, approval_date").eq("snapshot_id", snap.id).ilike("holder", `%${key}%`);
  if (q) query = query.ilike("search", `%${q.toLowerCase().replace(/[%_,()]/g, " ")}%`);
  const { data } = await query.order("product_name").limit(500);
  const rows = ((data ?? []) as Row[]).filter((r) => holderMatches(r.holder, name));
  const ids = rows.map((r) => `gb-${r.greenbook_id}`);
  const { data: claimed } = ids.length ? await admin.from("products").select("id, company_id").in("id", ids).not("company_id", "is", null) : { data: [] };
  const owner = new Map((claimed ?? []).map((c) => [c.id as string, c.company_id as string]));

  return (
    <div className="flex flex-col gap-4">
      <form className="flex max-w-xl gap-2" action="/business/products/new">
        <label htmlFor="pq" className="sr-only">
          Filter by name or NAFDAC number
        </label>
        <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-border-strong bg-bg-surface px-4">
          <Search size={16} aria-hidden className="text-text-tertiary" />
          <input id="pq" name="q" defaultValue={q} placeholder="Filter by name or NAFDAC number" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
        </div>
        <button type="submit" className="h-11 rounded-full bg-brand-primary px-5 text-sm font-semibold text-white">
          Filter
        </button>
      </form>
      <p className="text-sm leading-5 text-text-secondary">
        {rows.length} registration{rows.length === 1 ? "" : "s"} held by <strong className="font-semibold text-text-primary">{name}</strong>
        {q && ` matching “${q}”`}.
      </p>
      {rows.length === 0 ? (
        <Notice tone="neutral" title="Nothing found under this name">
          Check that your registered name in Settings matches the Greenbook exactly, including spelling. Contact us if your products are listed under
          another name.
        </Notice>
      ) : (
        <ul className="flex flex-col divide-y divide-border-default rounded-3xl bg-bg-surface shadow-elevation-1">
          {rows.map((r) => {
            const id = `gb-${r.greenbook_id}`;
            const by = owner.get(id);
            return (
              <li key={id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm leading-5 font-semibold text-text-primary">{r.product_name}</span>
                  <span className="text-xs leading-4 text-text-secondary">
                    <span className="font-mono">{r.nrn}</span> · {r.category}
                    {r.approval_date ? ` · approved ${formatIsoDate(r.approval_date)}` : ""}
                  </span>
                </span>
                {by === company.id ? (
                  <Link href={`/business/products/${id}`} className="text-sm leading-5 font-semibold text-text-brand hover:underline">
                    Added · manage
                  </Link>
                ) : by ? (
                  <span className="text-xs leading-4 text-text-secondary">Managed by another account</span>
                ) : (
                  <ClaimButton productId={id} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
