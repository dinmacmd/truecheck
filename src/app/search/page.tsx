import Form from "next/form";
import Link from "next/link";
import { Page, PageTitle } from "@/components/layout/AppShell";
import { StartCheckButton } from "@/components/check/StartCheckButton";
import { Button } from "@/components/ui/Button";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { Notice } from "@/components/ui/Notice";
import { ProductThumb } from "@/components/ui/ProductThumb";
import { snapshotLabel } from "@/lib/data/greenbook";
import { getRepo, REGISTRY_CATEGORIES } from "@/lib/data/repo";
import type { Product } from "@/lib/data/types";

/* Figma: C-D04 · Search by name (61:714, body 61:753). */

// Reads request data (search params / database), so it renders per request.
export const instant = false;

/** Greenbook product classes. The register covers medicines and related products, not cosmetics or food. */
const CATEGORIES: { id: string; label: string }[] = [
  { id: "all", label: "All categories" },
  ...REGISTRY_CATEGORIES.map((c) => ({ id: c, label: c === "Herbals and Nutraceuticals" ? "Herbals" : c === "Vaccines and Biologics" ? "Vaccines" : c })),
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

  const category = cat === "all" ? undefined : cat;
  const browsing = !q;
  let products: Product[] = [];
  let failed = false;
  const snapshot = await repo.getSnapshot().catch(() => null);
  if (browsing || q.length >= 2) {
    try {
      products = browsing ? await repo.listRecentProducts({ category, limit: 12 }) : await repo.searchProducts(q, { category });
    } catch {
      failed = true;
    }
  }
  const showList = !!snapshot && !failed && (browsing || q.length >= 2);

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
          Medicine name, active ingredient, company or NAFDAC number
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder="Medicine name, ingredient, company or NAFDAC number"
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
        {!snapshot && !failed && (
          <Notice tone="info" title="The NAFDAC register isn't loaded yet">
            Product search uses a snapshot of the NAFDAC Greenbook, which hasn&apos;t been imported on this server. You can still check a product with photos.
          </Notice>
        )}

        {showList && (
          <section className="flex flex-col gap-2 rounded-3xl bg-bg-surface p-4 shadow-elevation-1">
            <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-2">
              <h2 className="font-sans text-sm leading-5 font-semibold tracking-normal">
                {browsing
                  ? "Recently approved by NAFDAC"
                  : `${products.length === 30 ? "30+" : products.length} registered product${products.length === 1 ? "" : "s"} found`}
              </h2>
              {snapshot && <p className="text-xs leading-4 text-text-tertiary">Source: {snapshotLabel(snapshot)}</p>}
            </div>
            {products.length === 0 ? (
              <p className="px-2 pb-2 text-sm leading-5 text-text-secondary">
                {q ? <>No registered product matches “{q}”{cat !== "all" && " in this category"}. Products newer than the snapshot won&apos;t appear.</> : "No products in this category."}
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
                        {[p.registration.strength, p.registration.form].filter(Boolean).join(" · ")}
                        {p.registration.strength || p.registration.form ? " · " : ""}
                        {p.brand}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-bg-surface px-2.5 py-1 font-mono text-xs leading-4 font-medium text-text-primary">
                          NAFDAC {p.registration.nrn}
                        </span>
                        <span className="rounded-full bg-brand-tint px-2.5 py-1 text-xs leading-4 font-medium text-text-brand">{referenceLabel(p)}</span>
                      </div>
                    </div>
                    <StartCheckButton productId={p.id} productLabel={p.name} label="Check this product" variant="secondary" />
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
          <p className="text-sm leading-5 text-text-secondary">
            For a medicine,{" "}
            <Link href="/medsight" className="font-semibold text-text-brand hover:underline">
              MedSight
            </Link>{" "}
            checks its NAFDAC number, expiry date and recalls.
          </p>
        </section>
      </div>
    </Page>
  );
}
