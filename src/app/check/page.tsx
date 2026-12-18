import { PageTitle, Page } from "@/components/layout/AppShell";
import { FlowSteps } from "@/components/check/FlowSteps";
import { ProductCard } from "@/components/check/ProductCard";
import { StartCheckForm } from "@/components/check/StartCheckForm";
import { getRepo } from "@/lib/data/repo";

/* Figma: C-D02 · Start a check — category & method — Desktop (59:295) */

// Reads request data (search params / database), so it renders per request.
export const instant = false;

export default async function StartCheckPage({ searchParams }: PageProps<"/check">) {
  const { product: productParam } = await searchParams;
  const productId = typeof productParam === "string" ? productParam : null;
  const product = productId ? await getRepo().getProduct(productId) : null;

  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <PageTitle back={{ href: "/app", label: "Home" }} title="Start a check">
          Tell us what it is and how you&rsquo;d like to check it. You can change this later.
        </PageTitle>
        <FlowSteps current={1} />
        <StartCheckForm product={product ? { id: product.id, name: product.name, brand: product.brand, category: product.category } : null}>
          {product && (
            <ProductCard product={product}>
              <p className="text-sm text-text-secondary">You&apos;re checking this product.</p>
            </ProductCard>
          )}
        </StartCheckForm>
      </div>
    </Page>
  );
}
