import { Package, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BizHeader, EmptyState, Skeleton } from "@/components/business/BizUi";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { requireCompany } from "@/lib/auth";
import { companyProducts, REFERENCE_SLOTS } from "@/lib/business";

/* Figma: B-D04 · Products (39:259) */

export const metadata: Metadata = { title: "Products · TrueCheck for Business" };

export default function ProductsPage() {
  return (
    <>
      <BizHeader
        title="Products"
        actions={
          <ButtonLink href="/business/products/new" icon={<Plus size={16} aria-hidden />}>
            Add a product
          </ButtonLink>
        }
      >
        Products registered to your company, and the reference photos consumer checks compare against.
      </BizHeader>
      <Suspense fallback={<Skeleton />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const { company } = await requireCompany("/business/products");
  const products = await companyProducts(company.id);
  const verified = company.status === "verified";
  if (!products.length) {
    return (
      <EmptyState icon={<Package size={22} aria-hidden />} title="No products yet" action={<ButtonLink href="/business/products/new">Add your first product</ButtonLink>}>
        Pick your registrations from the NAFDAC Greenbook, then add a photo of each side of a genuine pack.
      </EmptyState>
    );
  }
  const total = REFERENCE_SLOTS.length;
  return (
    <div className="flex flex-col gap-4">
      {!verified && (
        <Notice tone="info" title="Photos are used once you're verified">
          Until TrueCheck has verified {company.name}, consumer checks don&apos;t use your reference photos.{" "}
          <Link href="/business/verification" className="font-semibold underline">
            Verification
          </Link>
        </Notice>
      )}
      <div className="overflow-x-auto rounded-3xl bg-bg-surface shadow-elevation-1">
        <table className="w-full min-w-[720px] text-left text-sm leading-5">
          <caption className="sr-only">Your products</caption>
          <thead className="label-mono text-text-secondary">
            <tr className="border-b border-border-default">
              <th scope="col" className="px-5 py-3 font-medium">Product</th>
              <th scope="col" className="px-3 py-3 font-medium">NAFDAC no.</th>
              <th scope="col" className="px-3 py-3 font-medium">Barcode</th>
              <th scope="col" className="px-3 py-3 font-medium">Reference photos</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Checks (30d)</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Suspicious</th>
              <th scope="col" className="px-5 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const refs = p.references.length;
              const status = !verified ? ["Waiting for verification", "bg-bg-subtle text-text-secondary"] : refs === total ? ["Live", "bg-verified-bg text-verified"] : refs ? ["Needs photos", "bg-suspicious-bg text-suspicious"] : ["No photos", "bg-suspicious-bg text-suspicious"];
              return (
                <tr key={p.id} className="border-b border-border-default last:border-b-0 hover:bg-bg-subtle">
                  <td className="px-5 py-3">
                    <Link href={`/business/products/${p.id}`} className="flex flex-col font-semibold text-text-primary hover:underline">
                      {p.name}
                      <span className="text-xs leading-4 font-normal text-text-secondary">{p.category}</span>
                    </Link>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs">{p.nrn}</td>
                  <td className="px-3 py-3 font-mono text-xs">{p.barcode ?? "—"}</td>
                  <td className="px-3 py-3">
                    {refs} of {total}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">{p.checks30.toLocaleString("en-NG")}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{p.checks30 ? `${((p.suspicious30 / p.checks30) * 100).toFixed(1)}%` : "—"}</td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs leading-4 font-medium whitespace-nowrap ${status[1]}`}>{status[0]}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
