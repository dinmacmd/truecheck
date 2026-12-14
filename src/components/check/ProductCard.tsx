import type { Product } from "@/lib/data/types";
import { SampleLabel } from "@/components/ui/StatusBadge";

export function ProductCard({ product, children }: { product: Product; children?: React.ReactNode }) {
  return (
    <div className="rounded-card bg-bg-surface p-5 shadow-soft">
      <div className="flex flex-wrap items-center gap-2">
        <p className="label-mono text-text-tertiary">{product.brand}</p>
        {product.isDemo && <SampleLabel>Demo data</SampleLabel>}
      </div>
      <p className="mt-1 font-display text-lg font-medium tracking-tight">{product.name}</p>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="label-mono text-text-tertiary">Reference photos</dt>
          <dd className="mt-0.5 text-text-secondary">{product.referenceImages.length > 0 ? `${product.referenceImages.length} on file` : "None on file"}</dd>
        </div>
        <div>
          <dt className="label-mono text-text-tertiary">Registry</dt>
          <dd className="mt-0.5 text-text-secondary">
            {product.registry ? `${product.registry.registrationNumber} (sample)` : "No record"}
          </dd>
        </div>
      </dl>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
