import type { NextRequest } from "next/server";
import { getRepo } from "@/lib/data/repo";

/** Registered products matching a name or NAFDAC number, for pickers in forms. Public registry data only. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return Response.json({ products: [] });
  try {
    const products = await getRepo().searchProducts(q, { limit: 8 });
    return Response.json(
      {
        products: products.map((p) => ({ id: p.id, name: p.name, brand: p.brand, nrn: p.registration.nrn, category: p.category })),
      },
      { headers: { "Cache-Control": "public, max-age=300" } },
    );
  } catch (err) {
    console.error("[GET /api/products/search]", err);
    return Response.json({ error: { code: "lookup_failed", message: "Search isn't working just now." } }, { status: 500 });
  }
}
