import "server-only";
import { after, NextResponse } from "next/server";
import { hashApiKey } from "./business";
import { adminClient, isSupabaseConfigured } from "./supabase/server";

/* The read-only business API. Keys are sent as `Authorization: Bearer tc_live_…` and stored only as hashes. */

const HEADERS = { "Cache-Control": "no-store" };

export function apiError(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers: HEADERS });
}

export function apiData(data: unknown, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ data, ...extra }, { headers: HEADERS });
}

/** The verified company that owns the key, or an error response. */
export async function authenticate(request: Request): Promise<{ companyId: string } | { error: NextResponse }> {
  if (!isSupabaseConfigured()) return { error: apiError(503, "unavailable", "The API isn't available on this server.") };
  const header = request.headers.get("authorization") ?? "";
  const key = header.match(/^Bearer\s+(tc_live_[A-Za-z0-9_-]{20,100})$/)?.[1];
  if (!key) return { error: apiError(401, "unauthorized", "Send your API key as: Authorization: Bearer tc_live_…") };
  const admin = adminClient();
  const { data } = await admin.from("api_keys").select("id, company_id, revoked_at, companies(status)").eq("key_hash", hashApiKey(key)).maybeSingle();
  const row = data as unknown as { id: string; company_id: string; revoked_at: string | null; companies: { status: string } | null } | null;
  if (!row || row.revoked_at) return { error: apiError(401, "unauthorized", "This API key isn't valid or was revoked.") };
  if (row.companies?.status !== "verified") return { error: apiError(403, "not_verified", "The API is available once your company is verified.") };
  after(async () => {
    await admin.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", row.id);
  });
  return { companyId: row.company_id };
}
