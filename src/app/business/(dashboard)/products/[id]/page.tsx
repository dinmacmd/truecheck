import { ArrowLeft, ImageOff, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BizCard, BizHeader, Skeleton } from "@/components/business/BizUi";
import { Notice } from "@/components/ui/Notice";
import { requireCompany } from "@/lib/auth";
import { REFERENCE_SLOTS, since } from "@/lib/business";
import { OUTCOME_COPY } from "@/lib/domain/copy";
import type { Outcome } from "@/lib/domain/outcome";
import { formatDate } from "@/lib/format";
import { adminClient } from "@/lib/supabase/server";
import { releaseProduct, removeReference } from "../actions";
import { DetailsForm, ReferenceUpload } from "../forms";

/* Figma: B-D05 · Register references (39:704), step 2: reference photos and packaging details. */

export const metadata: Metadata = { title: "Product · TrueCheck for Business" };

export default function ProductPage({ params, searchParams }: PageProps<"/business/products/[id]">) {
  return (
    <>
      <Link href="/business/products" className="mb-4 inline-flex items-center gap-1.5 text-sm leading-5 font-semibold text-text-brand hover:underline">
        <ArrowLeft size={16} aria-hidden /> Products
      </Link>
      <Suspense
        fallback={
          <div className="flex flex-col gap-4">
            <Skeleton className="h-16" />
            <Skeleton />
          </div>
        }
      >
        <Product params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Product({ params, searchParams }: { params: PageProps<"/business/products/[id]">["params"]; searchParams: PageProps<"/business/products/[id]">["searchParams"] }) {
  const { id } = await params;
  const sp = await searchParams;
  const { company } = await requireCompany(`/business/products/${id}`);
  const admin = adminClient();
  const { data } = await admin
    .from("products")
    .select("id, company_id, barcode, packaging_notes, reference_images(slot, src), registrations(product_name, nrn, category, holder, approval_date, expiry_date, status)")
    .eq("id", id)
    .maybeSingle();
  type Row = {
    id: string;
    company_id: string | null;
    barcode: string | null;
    packaging_notes: string | null;
    reference_images: { slot: string; src: string }[];
    registrations: { product_name: string; nrn: string; category: string | null; holder: string | null; approval_date: string | null; expiry_date: string | null; status: string | null } | null;
  };
  const p = data as unknown as Row | null;
  if (!p || p.company_id !== company.id) notFound();
  const reg = p.registrations;
  const refs = new Map(p.reference_images.map((r) => [r.slot, r.src]));
  const canManage = company.role === "owner" || company.role === "admin";
  const verified = company.status === "verified";

  const [{ data: checks }, { count: reports }] = await Promise.all([
    admin.from("checks").select("id, created_at, outcome, batch_code").eq("product_id", id).gte("created_at", since(30)).order("created_at", { ascending: false }).limit(200),
    admin.from("reports").select("id", { count: "exact", head: true }).eq("product_id", id).eq("company_id", company.id).eq("status", "approved"),
  ]);
  const all = checks ?? [];
  const suspicious = all.filter((c) => c.outcome === "suspicious" || c.outcome === "confirmed_counterfeit").length;

  return (
    <>
      <BizHeader title={reg?.product_name ?? id}>
        <span className="font-mono">{reg?.nrn}</span>
        {reg?.category ? ` · ${reg.category}` : ""}
        {reg?.holder ? ` · ${reg.holder}` : ""}
      </BizHeader>
      <div className="flex flex-col gap-4">
        {sp.added === "1" && (
          <Notice tone="success" title="Product added">
            Now add a photo of each side of a genuine pack, so consumer checks have something to compare against.
          </Notice>
        )}
        {!verified && (
          <Notice tone="info" title="Not used in checks yet">
            Consumer checks start comparing against these photos once {company.name} is verified.{" "}
            <Link href="/business/verification" className="font-semibold underline">
              Verification
            </Link>
          </Notice>
        )}
        <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
          <BizCard title="Reference photos">
            <p className="-mt-2 text-sm leading-5 text-text-secondary">
              Photograph a genuine pack from your own stock, in good light, filling the frame. These photos are public: shoppers see them beside
              their own.
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {REFERENCE_SLOTS.map((s) => {
                const src = refs.get(s.slot);
                return (
                  <li key={s.slot} className="flex flex-col gap-3 rounded-2xl border border-border-default p-3">
                    <div className="grid aspect-[4/3] place-items-center overflow-hidden rounded-xl bg-bg-subtle">
                      {src ? (
                        // eslint-disable-next-line @next/next/no-img-element -- public Supabase storage URL
                        <img src={src} alt={`${s.label} of the genuine pack`} className="size-full object-contain" />
                      ) : (
                        <span className="flex flex-col items-center gap-1 text-xs leading-4 text-text-tertiary">
                          <ImageOff size={20} aria-hidden /> No photo yet
                        </span>
                      )}
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex min-w-0 flex-col">
                        <span className="text-sm leading-5 font-semibold text-text-primary">{s.label}</span>
                        <span className="text-xs leading-4 text-text-secondary">{s.hint}</span>
                      </span>
                      <div className="flex shrink-0 items-start gap-1">
                        <ReferenceUpload productId={p.id} slot={s.slot} label={s.label} hasPhoto={!!src} />
                        {src && (
                          <form action={removeReference}>
                            <input type="hidden" name="product_id" value={p.id} />
                            <input type="hidden" name="slot" value={s.slot} />
                            <button type="submit" className="grid size-9 place-items-center rounded-full text-text-secondary hover:bg-bg-subtle hover:text-danger-fg" aria-label={`Remove the ${s.label} photo`}>
                              <Trash2 size={16} aria-hidden />
                            </button>
                          </form>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </BizCard>
          <div className="flex flex-col gap-4">
            <BizCard title="Last 30 days">
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="flex flex-col rounded-2xl bg-bg-subtle p-3">
                  <dt className="text-xs leading-4 text-text-secondary">Checks</dt>
                  <dd className="font-display text-2xl leading-8">{all.length}</dd>
                </div>
                <div className="flex flex-col rounded-2xl bg-bg-subtle p-3">
                  <dt className="text-xs leading-4 text-text-secondary">Suspicious</dt>
                  <dd className="font-display text-2xl leading-8">{suspicious}</dd>
                </div>
                <div className="flex flex-col rounded-2xl bg-bg-subtle p-3">
                  <dt className="text-xs leading-4 text-text-secondary">Reports</dt>
                  <dd className="font-display text-2xl leading-8">{reports ?? 0}</dd>
                </div>
              </dl>
              {all.length > 0 ? (
                <ul className="flex flex-col divide-y divide-border-default text-sm leading-5">
                  {all.slice(0, 6).map((c) => (
                    <li key={c.id} className="flex justify-between gap-2 py-2">
                      <span className="text-text-secondary">
                        {formatDate(c.created_at)}
                        {c.batch_code ? <span className="font-mono"> · {c.batch_code}</span> : null}
                      </span>
                      <span className={c.outcome === "verified" ? "text-verified" : c.outcome === "suspicious" || c.outcome === "confirmed_counterfeit" ? "text-suspicious" : "text-text-secondary"}>
                        {OUTCOME_COPY[c.outcome as Outcome]?.label ?? c.outcome}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm leading-5 text-text-secondary">No consumer checks of this product yet.</p>
              )}
              {verified && (reports ?? 0) > 0 && (
                <Link href="/business/reports" className="text-sm leading-5 font-semibold text-text-brand hover:underline">
                  See reports
                </Link>
              )}
            </BizCard>
            <BizCard title="Registration">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm leading-5">
                <dt className="text-text-secondary">Status</dt>
                <dd>{reg?.status ?? "—"}</dd>
                <dt className="text-text-secondary">Approved</dt>
                <dd>{reg?.approval_date ? formatDate(reg.approval_date, { year: true }) : "—"}</dd>
                <dt className="text-text-secondary">Expires</dt>
                <dd>{reg?.expiry_date ? formatDate(reg.expiry_date, { year: true }) : "—"}</dd>
              </dl>
              <p className="text-xs leading-4 text-text-tertiary">From the NAFDAC Greenbook snapshot. To change these, update your registration with NAFDAC.</p>
            </BizCard>
          </div>
        </div>
        <BizCard title="Packaging details">
          <DetailsForm productId={p.id} barcode={p.barcode ?? ""} notes={p.packaging_notes ?? ""} />
        </BizCard>
        {canManage && (
          <details className="rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-6">
            <summary className="cursor-pointer text-sm leading-5 font-semibold text-danger-fg">Stop managing this product</summary>
            <div className="mt-3 flex flex-col gap-3 text-sm leading-5 text-text-secondary">
              <p>Its reference photos, barcode and packaging notes are deleted, and consumer checks go back to comparing without them. You can add it again later.</p>
              <form action={releaseProduct}>
                <input type="hidden" name="product_id" value={p.id} />
                <button type="submit" className="h-10 rounded-full bg-danger-fg px-4 text-sm font-semibold text-white">
                  Remove from my products
                </button>
              </form>
            </div>
          </details>
        )}
      </div>
    </>
  );
}
