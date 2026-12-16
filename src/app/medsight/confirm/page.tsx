import { CircleAlert, CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Page, PageTitle } from "@/components/layout/AppShell";
import { InputField } from "@/components/ui/InputField";
import { Notice } from "@/components/ui/Notice";
import { getRepo } from "@/lib/data/repo";

/* Figma: C-D17 · Confirm medicine details (67:2370), C-M24 */

export const metadata: Metadata = { title: "Confirm medicine details · MedSight" };

const one = (v: string | string[] | undefined) => ((Array.isArray(v) ? v[0] : v) ?? "").slice(0, 80);

export default function ConfirmPage({ searchParams }: PageProps<"/medsight/confirm">) {
  return (
    <Page narrow>
      <div className="flex flex-col gap-6 pt-6">
        <PageTitle back={{ href: "/medsight", label: "MedSight" }} title="Check the details">
          Fix anything that looks wrong. We&apos;ll use these details to look up the medicine.
        </PageTitle>
        <Suspense fallback={<div aria-hidden className="h-96 rounded-3xl bg-bg-subtle" />}>
          <Details searchParams={searchParams} />
        </Suspense>
      </div>
    </Page>
  );
}

function Marker({ unclear }: { unclear: boolean }) {
  return unclear ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-suspicious-bg px-2 py-0.5 text-[11px] leading-4 font-semibold text-suspicious">
      <CircleAlert size={12} aria-hidden /> Please check
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-verified-bg px-2 py-0.5 text-[11px] leading-4 font-semibold text-verified">
      <CircleCheck size={12} aria-hidden /> Read clearly
    </span>
  );
}

async function Details({ searchParams }: { searchParams: PageProps<"/medsight/confirm">["searchParams"] }) {
  const sp = await searchParams;
  const read = one(sp.read) === "1";
  const unclear = new Set(one(sp.check).split(",").filter(Boolean));
  const productId = /^gb-\d+$/.test(one(sp.product)) ? one(sp.product) : null;
  const product = productId ? await getRepo().getProduct(productId).catch(() => null) : null;
  const nrn = product?.registration.nrn ?? one(sp.nrn);
  const expiry = /^\d{4}-\d{2}$/.test(one(sp.expiry)) ? one(sp.expiry) : "";

  return (
    <form action="/medsight/result" className="flex flex-col gap-5 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-7">
      {read && (
        <Notice tone="info" title="Read from your photo">
          Compare each field with the pack. The lookup uses exactly what&apos;s in these boxes.
        </Notice>
      )}
      {product ? (
        <div className="flex flex-col gap-0.5 rounded-2xl bg-bg-subtle px-4 py-3">
          <span className="text-xs leading-4 text-text-secondary">Medicine</span>
          <span className="text-base leading-6 font-semibold text-text-primary">{product.name}</span>
          <span className="text-xs leading-4 text-text-secondary">{product.brand}</span>
          <input type="hidden" name="product" value={product.id} />
        </div>
      ) : (
        one(sp.name) && (
          <div className="flex flex-col gap-0.5 rounded-2xl bg-bg-subtle px-4 py-3">
            <span className="flex items-center gap-2 text-xs leading-4 text-text-secondary">Name on the pack {read && <Marker unclear={unclear.has("name")} />}</span>
            <span className="text-base leading-6 font-semibold text-text-primary">{one(sp.name)}</span>
            <input type="hidden" name="name" value={one(sp.name)} />
          </div>
        )
      )}
      <div className="flex flex-col gap-1.5">
        {read && !product && <Marker unclear={unclear.has("nrn")} />}
        <InputField
          label="NAFDAC number"
          name="nrn"
          defaultValue={nrn}
          required
          maxLength={30}
          autoComplete="off"
          readOnly={!!product}
          hint={product ? "From the NAFDAC Greenbook. Make sure it's the number printed on your pack." : "Printed after “NAFDAC Reg. No.”, e.g. A4-1234"}
          className="[&_input]:font-mono"
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          {read && <Marker unclear={unclear.has("batch")} />}
          <InputField label="Batch or lot number (optional)" name="batch" defaultValue={one(sp.batch)} maxLength={40} autoComplete="off" hint="Used to match recalls" className="[&_input]:font-mono" />
        </div>
        <div className="flex flex-col gap-1.5">
          {read && <Marker unclear={unclear.has("expiry")} />}
          <InputField label="Expiry date (optional)" name="expiry" type="month" defaultValue={expiry} hint="Month and year, as printed after “EXP”" />
        </div>
      </div>
      <button type="submit" className="h-12 rounded-full bg-brand-primary px-5 text-sm leading-5 font-semibold text-white shadow-glow-forest">
        Check this medicine
      </button>
    </form>
  );
}
