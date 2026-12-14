import Form from "next/form";
import { BackLink, Eyebrow, Page } from "@/components/layout/AppShell";
import { ProductCard } from "@/components/check/ProductCard";
import { StartCheckButton } from "@/components/check/StartCheckButton";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { getRepo } from "@/lib/data/repo";

// Reads request data (search params / database), so it renders per request.
export const instant = false;

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const { q: rawQ } = await searchParams;
  const q = typeof rawQ === "string" ? rawQ.trim().slice(0, 80) : "";
  const repo = getRepo();
  let results = null;
  let failed = false;
  if (q.length >= 2) {
    try {
      results = await repo.searchProducts(q);
    } catch (err) {
      console.error("[search]", err);
      failed = true;
    }
  }
  const suggestions = q ? [] : await repo.listProducts().catch(() => []);

  return (
    <Page narrow>
      <BackLink href="/check" />
      <div className="mt-4">
        <Eyebrow>Search by name</Eyebrow>
        <h1 className="mt-3 text-3xl md:text-4xl">Which product are you checking?</h1>
      </div>

      <Form action="/search" className="mt-6 flex gap-2" role="search">
        <label htmlFor="q" className="sr-only">Product or brand name</label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder="e.g. Lumière, paracetamol"
          minLength={2}
          maxLength={80}
          autoComplete="off"
          className="h-14 min-w-0 flex-1 rounded-full bg-bg-surface px-6 text-base shadow-soft outline-none placeholder:text-text-tertiary focus-visible:ring-3 focus-visible:ring-brand-secondary"
        />
        <Button type="submit" size="lg" icon={<Icon name="search" size={20} />}>
          <span className="hidden sm:inline">Search</span>
        </Button>
      </Form>

      <div className="mt-8 space-y-4" aria-live="polite">
        {failed && <Notice tone="danger" title="Search isn't working right now">Try again in a moment, or start a check without picking a product.</Notice>}
        {q.length === 1 && <p className="text-sm text-text-secondary">Type at least two letters.</p>}

        {results && results.length > 0 && (
          <>
            <p className="label-mono text-text-tertiary">{results.length} result{results.length === 1 ? "" : "s"}</p>
            {results.map((p) => (
              <ProductCard key={p.id} product={p}>
                <StartCheckButton productId={p.id} productLabel={`${p.brand} ${p.name}`} label="Check this product" />
              </ProductCard>
            ))}
          </>
        )}

        {results && results.length === 0 && (
          <div className="rounded-card bg-bg-surface p-6 shadow-soft">
            <p className="font-display text-lg font-medium tracking-tight">No product called “{q}”</p>
            <p className="mt-1 text-sm text-text-secondary">
              You can still check it. Without reference packaging the result will be Unverified, but we&apos;ll still read the batch code and seal.
            </p>
            <div className="mt-4">
              <StartCheckButton productId={null} label="Check without a product" />
            </div>
          </div>
        )}

        {!q && suggestions.length > 0 && (
          <>
            <p className="label-mono text-text-tertiary">Demo products</p>
            {suggestions.map((p) => (
              <ProductCard key={p.id} product={p}>
                <StartCheckButton productId={p.id} productLabel={`${p.brand} ${p.name}`} label="Check this product" />
              </ProductCard>
            ))}
          </>
        )}
      </div>
    </Page>
  );
}
