import { BackLink, Eyebrow, Page } from "@/components/layout/AppShell";
import { BarcodeScanner } from "@/components/check/BarcodeScanner";
import { ProductCard } from "@/components/check/ProductCard";
import { StartCheckButton } from "@/components/check/StartCheckButton";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { getRepo } from "@/lib/data/repo";

// Reads request data (search params / database), so it renders per request.
export const instant = false;

export default async function ScanPage({ searchParams }: PageProps<"/scan">) {
  const { code: rawCode } = await searchParams;
  const code = typeof rawCode === "string" ? rawCode.replace(/\D/g, "").slice(0, 14) : "";
  let product = null;
  let failed = false;
  if (code.length >= 8) {
    try {
      product = await getRepo().getProductByBarcode(code);
    } catch (err) {
      console.error("[scan]", err);
      failed = true;
    }
  }

  return (
    <Page narrow>
      <BackLink href="/check" />
      <div className="mt-4">
        <Eyebrow>Barcode / QR</Eyebrow>
        <h1 className="mt-3 text-3xl md:text-4xl">Scan the barcode on the pack</h1>
        <p className="mt-2 text-text-secondary">A barcode only tells us which product it claims to be. Fakes copy barcodes, so we still need photos.</p>
      </div>

      <div className="mt-8 space-y-4">
        {code && (
          <div aria-live="polite" className="space-y-4">
            {failed && <Notice tone="danger" title="Lookup failed">We couldn&apos;t search right now. Try again, or search by name.</Notice>}
            {product && (
              <ProductCard product={product}>
                <p className="mb-3 text-sm text-text-secondary">
                  Barcode <span className="font-mono">{code}</span> matches this product.
                </p>
                <StartCheckButton productId={product.id} productLabel={`${product.brand} ${product.name}`} label="Check this product" />
              </ProductCard>
            )}
            {!product && !failed && (
              <div className="rounded-card bg-bg-surface p-6 shadow-soft">
                <p className="font-display text-lg font-medium tracking-tight">We don&apos;t know barcode <span className="font-mono">{code}</span></p>
                <p className="mt-1 text-sm text-text-secondary">
                  That doesn&apos;t mean it&apos;s fake: we only have a few demo products so far. Try searching by name, or check without a product.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <ButtonLink href="/search" variant="secondary">Search by name</ButtonLink>
                  <StartCheckButton productId={null} label="Check without a product" />
                </div>
              </div>
            )}
          </div>
        )}
        <BarcodeScanner initialCode={code} />
      </div>
    </Page>
  );
}
