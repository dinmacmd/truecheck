import { apiData, apiError, authenticate } from "@/lib/api-v1";
import { adminClient } from "@/lib/supabase/server";

const STATUSES = {
  open: ["new", "investigating"],
  resolved: ["confirmed_counterfeit", "genuine", "closed"],
  all: ["new", "investigating", "confirmed_counterfeit", "genuine", "closed"],
} as const;

/**
 * GET /api/v1/reports?status=open|resolved|all&since=<ISO date>&limit=<1-200>
 * Moderator-approved consumer reports about your products. Reporters stay anonymous; photos are not included.
 */
export async function GET(request: Request) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const params = new URL(request.url).searchParams;
  const status = (params.get("status") ?? "open") as keyof typeof STATUSES;
  if (!(status in STATUSES)) return apiError(400, "bad_request", "status must be open, resolved or all.");
  const since = params.get("since");
  if (since && Number.isNaN(Date.parse(since))) return apiError(400, "bad_request", "since must be a date, e.g. 2026-12-01.");
  const limit = Math.min(200, Math.max(1, Number(params.get("limit") ?? 50) || 50));
  let query = adminClient()
    .from("reports")
    .select("id, reference, kind, product_id, product_name, batch_code, nafdac_number, store_area, state, bought_on, company_status, created_at, updated_at")
    .eq("company_id", auth.companyId)
    .eq("status", "approved")
    .in("company_status", [...STATUSES[status]])
    .order("created_at", { ascending: false })
    .limit(limit);
  if (since) query = query.gte("created_at", new Date(since).toISOString());
  const { data, error } = await query;
  if (error) return apiError(500, "server_error", "Something went wrong. Try again.");
  return apiData(data ?? []);
}
