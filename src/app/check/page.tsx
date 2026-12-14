import { BackLink, Eyebrow, Page } from "@/components/layout/AppShell";
import { ProductCard } from "@/components/check/ProductCard";
import { StartCheckButton } from "@/components/check/StartCheckButton";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { ProcessStep } from "@/components/ui/ProcessStep";
import { getRepo } from "@/lib/data/repo";

// Reads request data (search params / database), so it renders per request.
export const instant = false;

export default async function StartCheckPage({ searchParams }: PageProps<"/check">) {
  const { product: productParam } = await searchParams;
  const productId = typeof productParam === "string" ? productParam : null;
  const product = productId ? await getRepo().getProduct(productId) : null;

  return (
    <Page>
      <BackLink href="/" />
      <div className="mt-4 grid gap-10 md:grid-cols-[1.1fr_1fr]">
        <div>
          <Eyebrow>Start a check</Eyebrow>
          <h1 className="mt-3 text-4xl leading-tight md:text-5xl">What a check is, and what it isn&apos;t</h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-text-secondary">
            You take up to four photos of the pack. We compare them with the manufacturer&apos;s genuine packaging and look up the batch. You see every sign we checked, and why.
          </p>

          <ol className="mt-8 space-y-5">
            <ProcessStep index={1} title="Take four guided photos" state="active">
              Front, batch code, seal and barcode. Good light matters more than a good phone.
            </ProcessStep>
            <ProcessStep index={2} title="Review and crop">
              Make sure the text on the pack is readable.
            </ProcessStep>
            <ProcessStep index={3} title="We compare and look up">
              AI reads the signs; fixed rules decide the outcome.
            </ProcessStep>
            <ProcessStep index={4} title="See the evidence">
              Verified, Suspicious, Unverified or Inconclusive, with the reasons.
            </ProcessStep>
          </ol>
        </div>

        <aside className="space-y-4 md:pt-10">
          {product ? (
            <ProductCard product={product}>
              <p className="text-sm text-text-secondary">You&apos;re checking this product.</p>
            </ProductCard>
          ) : (
            <div className="rounded-card bg-bg-surface p-5 shadow-soft">
              <p className="font-display text-lg font-medium tracking-tight">Know the product?</p>
              <p className="mt-1 text-sm text-text-secondary">
                Picking it first lets us compare with its own reference packaging. You can also skip this.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <ButtonLink href="/scan" variant="secondary" icon={<Icon name="barcode" size={18} />}>
                  Scan barcode
                </ButtonLink>
                <ButtonLink href="/search" variant="secondary" icon={<Icon name="search" size={18} />}>
                  Search by name
                </ButtonLink>
              </div>
            </div>
          )}

          <Notice title="This is not a lab test">
            A photo check can lower the risk, not remove it. Only the manufacturer or NAFDAC can confirm a counterfeit.
          </Notice>
          <Notice title="Your photos">
            Photos are sent to our server for this check only and aren&apos;t stored. We keep the result and evidence so you can share it.
          </Notice>

          <div className="pt-2">
            <StartCheckButton productId={product?.id ?? null} productLabel={product ? `${product.brand} ${product.name}` : null} />
          </div>
        </aside>
      </div>
    </Page>
  );
}
