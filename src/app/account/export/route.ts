import { getSessionUser } from "@/lib/auth";
import { userClient } from "@/lib/supabase/server";

/** Everything linked to the signed-in person, read with their own session (RLS), as a JSON download. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: { code: "signed_out", message: "Sign in to download your data." } }, { status: 401 });
  const db = await userClient();
  const own = <T,>(q: PromiseLike<{ data: T | null }>) => Promise.resolve(q).then((r) => r.data ?? []);
  const [profile, checks, reports, notifications, scans, expertRequests] = await Promise.all([
    own(db.from("profiles").select("display_name, state, language, notify_alerts, notify_reports, save_history, interests, created_at").eq("id", user.id)),
    own(db.from("checks").select("id, created_at, product_id, product_name, batch_code, outcome, reason, evidence, registry_source").eq("user_id", user.id).order("created_at")),
    own(db.from("reports").select("id, reference, created_at, kind, product_id, product_name, batch_code, nafdac_number, store_name, store_area, state, bought_on, description, status, reviewer_note, company_status, company_note").eq("user_id", user.id).order("created_at")),
    own(db.from("notifications").select("created_at, kind, title, body, href, read_at").eq("user_id", user.id).order("created_at")),
    own(db.from("agriscans").select("id, created_at, crop, result").eq("user_id", user.id).order("created_at")),
    own(db.from("expert_requests").select("created_at, scan_id, name, contact, state, message, status").eq("user_id", user.id).order("created_at")),
  ]);
  const body = {
    exportedAt: new Date().toISOString(),
    account: { email: user.email, ...((profile as Record<string, unknown>[])[0] ?? {}) },
    checks,
    reports,
    notifications,
    agriscanScans: scans,
    expertRequests,
    note: "Check photos are never stored. Report and AgriScan photos are kept privately and aren't included in this file.",
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="truecheck-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
