import { apiData, authenticate } from "@/lib/api-v1";
import { companyProducts } from "@/lib/business";

/** GET /api/v1/products: your products, with consumer checks in the last 30 days. */
export async function GET(request: Request) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const products = await companyProducts(auth.companyId);
  return apiData(
    products.map((p) => ({
      id: p.id,
      name: p.name,
      nafdac_number: p.nrn,
      category: p.category,
      barcode: p.barcode,
      reference_photos: p.references.map((r) => r.slot),
      checks_30d: p.checks30,
      suspicious_30d: p.suspicious30,
    })),
  );
}
