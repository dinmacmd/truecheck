/**
 * Imports the newest NAFDAC public alerts snapshot (data/nafdac-alerts/) into the alerts table.
 * Re-running replaces the NAFDAC rows; community and manufacturer alerts are left alone.
 * Run with: npm run alerts:import
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { alertFromPost, type NafdacAlertSnapshotFile } from "../src/lib/data/nafdac-alerts.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const dir = path.join("data", "nafdac-alerts");
const latest = readdirSync(dir).filter((f) => /^snapshot-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1);
if (!latest) {
  console.error("No snapshot in data/nafdac-alerts/. Run npm run alerts:fetch first.");
  process.exit(1);
}
const file = JSON.parse(readFileSync(path.join(dir, latest), "utf8")) as NafdacAlertSnapshotFile;
const rows = file.posts.map((p) => alertFromPost(p, file.takenOn));

const db = createClient(url, key, { auth: { persistSession: false } });

for (let i = 0; i < rows.length; i += 200) {
  const { error } = await db.from("alerts").upsert(rows.slice(i, i + 200), { onConflict: "external_id" });
  if (error) throw new Error(`upsert failed: ${error.message}`);
  process.stdout.write(`${Math.min(i + 200, rows.length)} / ${rows.length}\r`);
}

// Notices removed from NAFDAC's list since an earlier snapshot.
const keep = new Set(rows.map((r) => r.external_id));
const { data: existing, error: listError } = await db.from("alerts").select("id, external_id").eq("source", "nafdac");
if (listError) throw new Error(listError.message);
const stale = (existing ?? []).filter((r) => r.external_id && !keep.has(r.external_id)).map((r) => r.id);
if (stale.length) {
  const { error } = await db.from("alerts").delete().in("id", stale);
  if (error) throw new Error(error.message);
}

console.log(`\nImported ${rows.length} NAFDAC alerts from snapshot ${file.takenOn}${stale.length ? `, removed ${stale.length} old ones` : ""}`);
