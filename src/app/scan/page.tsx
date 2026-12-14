import Link from "next/link";
import { Page, PageTitle } from "@/components/layout/AppShell";
import { BarcodeScanner } from "@/components/check/BarcodeScanner";
import { StartCheckButton } from "@/components/check/StartCheckButton";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { Notice } from "@/components/ui/Notice";
import { ProductThumb } from "@/components/ui/ProductThumb";
import { SampleLabel } from "@/components/ui/StatusBadge";
import { getRepo } from "@/lib/data/repo";
import type { Product } from "@/lib/data/types";

/* Figma: C-D06 · Barcode or QR (62:645, body 62:686). */

// Reads request data (search params / database), so it renders per request.
export const instant = false;

export default async function ScanPage({ searchParams }: PageProps<"/scan">) {
  const { code: rawCode } = await searchParams;
  const code = typeof rawCode === "string" ? rawCode.replace(/\D/g, "").slice(0, 14) : "";
  let product: Product | null = null;
  let failed = false;
  if (code.length >= 8) {
    try {
      product = await getRepo().getProductByBarcode(code);
    } catch {
      failed = true;
    }
  }

  return (
    <Page>
      <PageTitle back={{ href: "/check", label: "Start a check" }} title="Enter a barcode or QR code">
        Type the numbers under the barcode, or upload a clear photo of it.
      </PageTitle>

      <div className="mt-6 flex flex-col items-start gap-5 lg:flex-row">
        <div className="w-full min-w-0 flex-1">
          <BarcodeScanner initialCode={code} />
        </div>

        <div className="flex w-full flex-col gap-4 lg:w-[420px] lg:shrink-0" aria-live="polite">
          {code.length >= 8 && (
            <section className="flex flex-col gap-3 rounded-3xl bg-bg-surface p-6 shadow-elevation-1">
              {failed ? (
                <Notice tone="danger" title="We couldn't look that up">
                  Something went wrong on our side. Try again, or search by name.
                </Notice>
              ) : product ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base leading-6 tracking-[-0.16px]">Code found</h2>
                    {product.isDemo && <SampleLabel>Sample data</SampleLabel>}
                  </div>
                  <div className="flex items-center gap-3.5">
                    <ProductThumb size={64} />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="text-sm leading-5 font-semibold text-text-primary">
                        {product.name}
                      </p>
                      <p className="text-xs leading-4 text-text-secondary">
                        {product.registry ? `Registered to ${product.registry.holder}` : `Barcode ${code}`}
                      </p>
                    </div>
                  </div>
                  <Notice tone="inconclusive" title="A matching code is not proof">
                    Copied packaging can carry a real code. Add photos so we can compare the item itself.
                  </Notice>
                  <StartCheckButton productId={product.id} productLabel={`${product.brand} ${product.name}`} label="Add photos to this check" full />
                </>
              ) : (
                <>
                  <h2 className="text-base leading-6 tracking-[-0.16px]">Code not found</h2>
                  <p className="text-sm leading-5 text-text-secondary">
                    We don&apos;t have barcode <span className="font-mono text-text-primary">{code}</span> on file. That alone doesn&apos;t mean it&apos;s fake.
                  </p>
                  <StartCheckButton productId={null} label="Continue with photos" full />
                  <Link href="/search" className="self-center text-sm leading-5 font-semibold text-text-brand hover:underline">
                    Search by name instead
                  </Link>
                </>
              )}
            </section>
          )}

          <section className="flex flex-col gap-2.5 rounded-3xl bg-bg-subtle p-6">
            <div className="flex items-center gap-2">
              <FigmaIcon name="help-circle" size={18} />
              <h2 className="text-base leading-6 tracking-[-0.16px]">If the code isn&apos;t found</h2>
            </div>
            <p className="text-sm leading-5 text-text-secondary">
              We don&apos;t have every product&apos;s codes yet. That alone doesn&apos;t mean it&apos;s fake. Continue with photos and we&apos;ll compare what we can.
            </p>
          </section>
        </div>
      </div>
    </Page>
  );
}
