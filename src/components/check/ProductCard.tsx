import { formatIsoDate, snapshotLabel } from "@/lib/data/greenbook";
import type { Product } from "@/lib/data/types";

/** A registered product, as listed in the NAFDAC Greenbook snapshot. */
export function ProductCard({ product, children }: { product: Product; children?: React.ReactNode }) {
  const r = product.registration;
  return (
    <div className="rounded-card bg-bg-surface p-5 shadow-soft">
      <p className="label-mono text-text-tertiary">{product.brand}</p>
      <p className="mt-1 font-display text-lg font-medium tracking-tight">{product.name}</p>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="label-mono text-text-tertiary">NAFDAC number</dt>
          <dd className="mt-0.5 font-mono text-text-primary">{r.nrn}</dd>
        </div>
        <div>
          <dt className="label-mono text-text-tertiary">Status</dt>
          <dd className="mt-0.5 text-text-secondary">
            {r.status ?? "Unknown"}
            {r.approvalDate ? ` · approved ${formatIsoDate(r.approvalDate)}` : ""}
          </dd>
        </div>
        <div>
          <dt className="label-mono text-text-tertiary">Form</dt>
          <dd className="mt-0.5 text-text-secondary">{[r.strength, r.form].filter(Boolean).join(", ") || "Not listed"}</dd>
        </div>
        <div>
          <dt className="label-mono text-text-tertiary">Reference photos</dt>
          <dd className="mt-0.5 text-text-secondary">{product.referenceImages.length > 0 ? `${product.referenceImages.length} on file` : "None on file yet"}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-text-tertiary">Source: {snapshotLabel(r.snapshot)}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
