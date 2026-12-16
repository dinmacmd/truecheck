import type { Metadata } from "next";
import { Suspense } from "react";
import { Page, PageTitle } from "@/components/layout/AppShell";
import { getProfile, requireUser } from "@/lib/auth";
import { getRepo } from "@/lib/data/repo";
import { ReportForm } from "./ReportForm";

/* Figma: C-D23–C-D25 · Report steps 1–4 (71:3237 …), C-M38–C-M41, C-M47 */

export const metadata: Metadata = { title: "Report a product · TrueCheck" };

export default function NewReportPage({ searchParams }: PageProps<"/reports/new">) {
  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <PageTitle back={{ href: "/reports", label: "My reports" }} title="Report a product">
          Tell us what&apos;s wrong. It takes about 3 minutes.
        </PageTitle>
        <Suspense fallback={<div aria-hidden className="h-[480px] rounded-3xl bg-bg-subtle" />}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </Page>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

async function Form({ searchParams }: { searchParams: PageProps<"/reports/new">["searchParams"] }) {
  const sp = await searchParams;
  const checkParam = one(sp.check);
  const productParam = one(sp.product);
  const q = new URLSearchParams();
  if (checkParam) q.set("check", checkParam);
  if (productParam) q.set("product", productParam);
  await requireUser(`/reports/new${q.size ? `?${q}` : ""}`);
  const profile = await getProfile();

  // Prefill from the person's own check, or from a product link.
  let productId = productParam && /^gb-\d+$/.test(productParam) ? productParam : null;
  let checkId: string | null = null;
  let batch = "";
  // A result link is public, so its product and batch can prefill the form. The report is only linked to the
  // check if this person ran it (checked again when the report is sent).
  const check = checkParam ? await getRepo().getCheck(checkParam) : null;
  if (check) {
    checkId = check.id;
    productId = check.productId ?? productId;
    batch = check.batchCode ?? "";
  }
  const product = productId ? await getRepo().getProduct(productId) : null;

  return (
    <ReportForm
      initialProduct={product ? { id: product.id, name: product.name, brand: product.brand, nrn: product.registration.nrn } : null}
      checkId={checkId}
      initialBatch={batch}
      defaultState={profile?.state ?? ""}
    />
  );
}
