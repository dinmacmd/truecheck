import { apiData, apiError, authenticate } from "@/lib/api-v1";
import { alertsForCompany, findAlertsFor } from "@/lib/data/alerts";
import { companyProducts } from "@/lib/business";

/**
 * GET /api/v1/alerts?nrn=<NAFDAC number>
 * Public safety alerts naming that NAFDAC number, or, without `nrn`, alerts naming any of your products.
 */
export async function GET(request: Request) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const nrn = new URL(request.url).searchParams.get("nrn");
  if (nrn !== null && !/^[A-Za-z0-9][A-Za-z0-9 -]{3,19}$/.test(nrn.trim())) return apiError(400, "bad_request", "nrn must be a NAFDAC number, e.g. A4-100160.");
  let alerts;
  if (nrn) {
    alerts = await findAlertsFor({ nrn });
  } else {
    const products = await companyProducts(auth.companyId);
    alerts = await alertsForCompany({ companyId: auth.companyId, productIds: products.map((p) => p.id), nrns: products.map((p) => p.nrn) });
  }
  return apiData(
    alerts.map((a) => ({
      id: a.id,
      source: a.source,
      kind: a.kind,
      severity: a.severity,
      title: a.title,
      body: a.body,
      product_names: a.productNames,
      batch_codes: a.batchCodes,
      nafdac_numbers: a.nrnKeys,
      state: a.state,
      published_at: a.publishedAt,
      reference: a.reference,
      link: a.link,
    })),
  );
}
