import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { cronAuthorized, refreshNafdacAlerts } from "@/lib/data/alerts-refresh";
import { adminClient, isSupabaseConfigured } from "@/lib/supabase/server";

/**
 * GET /api/cron/alerts: daily import of new NAFDAC public alerts, run by Vercel Cron (vercel.json).
 * Needs CRON_SECRET; Vercel sends it as a bearer token. Safe to repeat: only alerts not stored yet are added.
 * If NAFDAC's site is down, it changes nothing and still answers 200, so the job isn't retried in a loop.
 */
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  if (!cronAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    if (!process.env.CRON_SECRET) console.error("[cron/alerts] CRON_SECRET is not set; the alerts refresh can't run.");
    return Response.json({ status: "unauthorized" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    console.error("[cron/alerts] the database is not configured");
    return Response.json({ status: "error", reason: "database not configured" }, { status: 500 });
  }
  const db = adminClient();
  try {
    const result = await refreshNafdacAlerts({
      fetch,
      today: () => new Date().toISOString().slice(0, 10),
      insertMissing: async (rows) => {
        const { data, error } = await db.from("alerts").upsert(rows, { onConflict: "external_id", ignoreDuplicates: true }).select("id");
        if (error) throw new Error(`alerts insert failed: ${error.message}`);
        return data?.length ?? 0;
      },
    });
    if (result.status === "skipped") console.warn(`[cron/alerts] skipped: ${result.reason}`);
    else {
      console.log(`[cron/alerts] checked ${result.fetched} recent NAFDAC posts, added ${result.added}`);
      if (result.added > 0) revalidateTag("alerts", "max");
    }
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[cron/alerts] failed", err);
    return Response.json({ status: "error" }, { status: 500 });
  }
}
