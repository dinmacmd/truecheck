import { ImageOff } from "lucide-react";
import type { Product } from "@/lib/data/types";

/**
 * The product's real packaging photo, with its source, or a plain "No official photo yet".
 *
 * Order: the genuine reference photos in our Supabase storage (from the brand, or added by the team with
 * `npm run references:upload`), then an official NAFDAC image. The Greenbook import has no image field
 * (its records link only a product-information PDF), so the second tier has nothing to show yet.
 * Never a stock or web image: shoppers would take it as what the genuine product looks like.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");

/** Only photos served from our own storage or the app's own /references folder. */
function isOwnPhoto(src: string) {
  if (src.startsWith("/references/")) return true;
  return !!SUPABASE_URL && src.startsWith(`${SUPABASE_URL}/storage/v1/object/public/reference-images/`);
}

export function productPhoto(product: Pick<Product, "referenceImages" | "referenceSource">) {
  const own = product.referenceImages.filter((i) => isOwnPhoto(i.src));
  const image = own.find((i) => i.slot === "front") ?? own[0];
  if (!image) return null;
  return { src: image.src, caption: product.referenceSource === "brand" ? "Photo from the brand" : "Reference photo of a genuine pack" };
}

export function ProductPhoto({ product, size = 64 }: { product: Pick<Product, "name" | "referenceImages" | "referenceSource">; size?: number }) {
  const photo = productPhoto(product);
  return (
    <figure className="flex shrink-0 flex-col items-center gap-1.5" style={{ width: Math.max(size, 76) }}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- reference photos come from Supabase storage
        <img
          src={photo.src}
          alt={`${product.name}: packaging`}
          width={size}
          height={size}
          loading="lazy"
          className="rounded-xl bg-bg-subtle object-cover"
          style={{ width: size, height: size }}
        />
      ) : (
        <div className="grid place-items-center rounded-xl border border-dashed border-border-strong bg-bg-subtle text-text-tertiary" style={{ width: size, height: size }}>
          <ImageOff size={Math.round(size * 0.34)} aria-hidden />
        </div>
      )}
      <figcaption className="text-center text-[11px] leading-[14px] text-text-tertiary">{photo ? photo.caption : "No official photo yet"}</figcaption>
    </figure>
  );
}
