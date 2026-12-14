import Form from "next/form";
import Link from "next/link";
import { Page, PageTitle } from "@/components/layout/AppShell";
import { StartCheckButton } from "@/components/check/StartCheckButton";
import { Button } from "@/components/ui/Button";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { Notice } from "@/components/ui/Notice";
import { ProductThumb } from "@/components/ui/ProductThumb";
import { SampleLabel } from "@/components/ui/StatusBadge";
import { getRepo } from "@/lib/data/repo";
import type { Product } from "@/lib/data/types";

/* Figma: C-D04 · Search by name (61:714, body 61:753). */

// Reads request data (search params / database), so it renders per request.
export const instant = false;

const CATEGORIES: { id: Product["category"] | "all"; label: string }[] = [
  { id: "all", label: "All categories" },
  { id: "skincare", label: "Skincare" },
  { id: "medicine", label: "Medicine" },
  { id: "food", label: "Food & drinks" },
];

const SLOT_COUNT = 4;

function referenceLabel(p: Product) {
  const n = p.referenceImages.length;
  if (n >= SLOT_COUNT) return "Reference packaging on file";
  if (n > 0) return "Reference packaging partly on file";
  return "No reference packaging";
}

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const { q: rawQ, cat: rawCat } = await searchParams;
  const q = typeof rawQ === "string" ? rawQ.trim().slice(0, 80) : "";
  const cat = CATEGORIES.find((c) => c.id === rawCat)?.id ?? "all";
  const repo = getRepo();

  let found: Product[] | null = null;
  let failed = false;
  if (q.length >= 2) {
    try {
      found = await repo.searchProducts(q);
    } catch {
      failed = true;
    }
  }
  const browsing = !q;
  const all = browsing ? await repo.listProducts().catch(() => []) : found ?? [];
  const products = cat === "all" ? all : all.filter((p) => p.category === cat);
  const showList = browsing || (found !== null && !failed);

  const chipHref = (id: string) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (id !== "all") params.set("cat", id);
    const s = params.toString();
    return s ? `/search?${s}` : "/search";
  };

  return (
    <Page>
      <PageTitle back={{ href: "/check", label: "Start a check" }} title="Search for a product">
        Use this when the product isn&apos;t with you. To check a specific item, add photos.
      </PageTitle>

      <Form action="/search" role="search" className="mt-6 flex items-center gap-2 rounded-full bg-bg-surface py-1.5 pr-1.5 pl-[18px] shadow-elevation-2 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand-secondary">
        <FigmaIcon name="search-18" size={18} />
        <label htmlFor="q" className="sr-only">
          Product, brand, barcode or registration number
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder="Product, brand or barcode"
          minLength={2}
          maxLength={80}
          autoComplete="off"
          className="h-12 min-w-0 flex-1 bg-transparent text-lg leading-7 text-text-primary outline-none placeholder:text-text-tertiary"
        />
        {cat !== "all" && <input type="hidden" name="cat" value={cat} />}
        <Button type="submit" size="lg">
          Search
        </Button>
      </Form>

      <nav aria-label="Filter by category" className="mt-6 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => {
          const active = c.id === cat;
          return (
            <Link
              key={c.id}
              href={chipHref(c.id)}
              aria-current={active ? "page" : undefined}
              className={`flex h-9 items-center rounded-full px-3.5 text-sm leading-5 font-medium transition ${
                active ? "bg-brand-primary text-white" : "bg-bg-subtle text-text-primary hover:bg-brand-tint"
              }`}
            >
              {c.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 flex flex-col gap-6" aria-live="polite">
        {failed && (
          <Notice tone="danger" title="Search isn't working right now">
            Try again in a moment, or check the product with photos.
          </Notice>
        )}
        {q.length === 1 && <p className="text-sm text-text-secondary">Type at least two letters.</p>}

        {showList && (
          <section className="flex flex-col gap-2 rounded-3xl bg-bg-surface p-4 shadow-elevation-1">
            <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-2">
              <h2 className="font-sans text-sm leading-5 font-semibold tracking-normal">
                {browsing
                  ? "Products on TrueCheck"
                  : `${products.length} product${products.length === 1 ? "" : "s"} found`}
              </h2>
              {products.some((p) => p.isDemo) && <SampleLabel>Sample data</SampleLabel>}
            </div>
            {products.length === 0 ? (
              <p className="px-2 pb-2 text-sm leading-5 text-text-secondary">
                {q ? <>No product matches “{q}”{cat !== "all" && " in this category"}.</> : "No products in this category yet."}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {products.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-4 rounded-[18px] bg-bg-canvas p-3.5">
                    <ProductThumb size={64} />
                    <div className="flex min-w-48 flex-1 flex-col gap-1">
                      <p className="font-display text-base leading-6 font-medium tracking-[-0.16px] text-text-primary">
                        {p.name}
                      </p>
                      <p className="text-sm leading-5 text-text-secondary">
                        {p.registry ? `${p.registry.holder} · Registration ${p.registry.registrationNumber}` : `${p.brand} · No registry record`}
                      </p>
                      <span className="self-start rounded-full bg-brand-tint px-2.5 py-1 text-xs leading-4 font-medium text-text-brand">{referenceLabel(p)}</span>
                    </div>
                    <StartCheckButton productId={p.id} productLabel={`${p.brand} ${p.name}`} label="Check this product" variant="secondary" />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="flex flex-col items-start gap-2.5 rounded-3xl bg-bg-subtle p-6">
          <h2 className="text-base leading-6 tracking-[-0.16px]">Can&apos;t find it?</h2>
          <p className="text-sm leading-5 text-text-secondary">
            We may not have reference data for it yet. That alone doesn&apos;t mean it&apos;s fake. You can still check it with photos, and we&apos;ll read the batch code and seal.
          </p>
          <StartCheckButton productId={null} label="Check with photos" />
        </section>
      </div>
    </Page>
  );
}
