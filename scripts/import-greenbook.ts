/**
 * Imports a NAFDAC Greenbook snapshot (from scripts/fetch-greenbook.ts) into Supabase and makes it current.
 *
 *   npm run greenbook:import                       newest file in data/greenbook/
 *   npm run greenbook:import -- data/greenbook/snapshot-2026-12-14.json
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { nrnKey, type GreenbookSnapshotFile } from "../src/lib/data/greenbook.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const dir = "data/greenbook";
const file =
  process.argv[2] ??
  path.join(dir, readdirSync(dir).filter((f) => /^snapshot-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1) ?? "");
const snap = JSON.parse(readFileSync(file, "utf8")) as GreenbookSnapshotFile;
const snapshotId = `greenbook-${snap.takenOn}`;
const db = createClient(url, key, { auth: { persistSession: false } });

async function must(label: string, p: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await p;
  if (error) throw new Error(`${label}: ${error.message}`);
}

await must(
  "snapshot",
  db.from("registry_snapshots").upsert({
    id: snapshotId,
    source: snap.source,
    source_url: snap.url,
    taken_on: snap.takenOn,
    record_count: snap.count,
    is_current: false,
  }),
);

const rows = snap.records.map((r) => ({
  greenbook_id: r.greenbookId,
  snapshot_id: snapshotId,
  nrn: r.nrn,
  nrn_key: nrnKey(r.nrn),
  product_name: r.productName,
  active_ingredient: r.activeIngredient,
  category: r.category,
  form: r.form,
  route: r.route,
  strength: r.strength,
  description: r.description,
  pack_size: r.packSize,
  holder: r.applicant,
  approval_date: r.approvalDate,
  expiry_date: r.expiryDate,
  status: r.status,
}));

for (let i = 0; i < rows.length; i += 500) {
  await must(`registrations ${i}`, db.from("registrations").upsert(rows.slice(i, i + 500)));
  process.stdout.write(`\r${Math.min(i + 500, rows.length)} / ${rows.length}`);
}

// Drop registrations that are no longer in the Greenbook, then switch the current snapshot.
await must("remove old rows", db.from("registrations").delete().neq("snapshot_id", snapshotId));
await must("clear current", db.from("registry_snapshots").update({ is_current: false }).neq("id", snapshotId));
await must("set current", db.from("registry_snapshots").update({ is_current: true }).eq("id", snapshotId));
await must("remove old snapshots", db.from("registry_snapshots").delete().neq("id", snapshotId));
console.log(`\nImported ${rows.length} registrations as ${snapshotId}`);
