/**
 * Seeds Supabase with the demo products (labelled as demo/sample data) and uploads
 * reference photos from public/seed/ to the "reference-images" storage bucket.
 *
 *   node --env-file=.env.local scripts/seed.ts
 */
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { SEED_APPROVED_REPORTS, SEED_PRODUCTS } from "../src/lib/data/seed.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

async function must<T>(label: string, p: PromiseLike<{ data: T; error: { message: string } | null }>) {
  const { data, error } = await p;
  if (error) throw new Error(`${label}: ${error.message}`);
  return data;
}

for (const p of SEED_PRODUCTS) {
  await must(
    `product ${p.id}`,
    db.from("products").upsert({
      id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      barcode: p.barcode,
      packaging_notes: p.packagingNotes,
      is_demo: p.isDemo,
    }),
  );

  for (const img of p.referenceImages) {
    const local = path.join("public", img.src);
    if (!existsSync(local)) {
      console.warn(`  skip ${img.src} (no file yet)`);
      continue;
    }
    const objectPath = `${p.id}/${path.basename(img.src)}`;
    await must(
      `upload ${objectPath}`,
      db.storage.from("reference-images").upload(objectPath, await readFile(local), {
        contentType: img.mediaType,
        upsert: true,
      }),
    );
    const publicUrl = db.storage.from("reference-images").getPublicUrl(objectPath).data.publicUrl;
    await must(
      `reference ${objectPath}`,
      db.from("reference_images").upsert(
        { product_id: p.id, slot: img.slot, src: publicUrl, media_type: img.mediaType },
        { onConflict: "product_id,slot" },
      ),
    );
  }

  if (p.registry) {
    await must(
      `registry ${p.id}`,
      db.from("registry_records").upsert({
        product_id: p.id,
        registration_number: p.registry.registrationNumber,
        holder: p.registry.holder,
        status: p.registry.status,
        known_batches: p.registry.knownBatches,
        confirmed_counterfeit_batches: p.registry.confirmedCounterfeitBatches,
        is_sample: true,
      }),
    );
  }
  console.log(`seeded ${p.id}`);
}

// Demo approved reports so the "3+ reports" rule can be shown.
for (const [batch, n] of Object.entries(SEED_APPROVED_REPORTS)) {
  const product = SEED_PRODUCTS.find((p) => p.registry?.knownBatches.includes(batch));
  if (!product) continue;
  await must(`clear reports ${batch}`, db.from("reports").delete().eq("batch_code", batch).like("description", "[DEMO]%"));
  const rows = Array.from({ length: n }, (_, i) => ({
    product_id: product.id,
    product_name: `${product.brand} ${product.name}`,
    batch_code: batch,
    description: `[DEMO] Seeded sample report ${i + 1} for batch ${batch}.`,
    status: "approved",
    reviewed_at: new Date().toISOString(),
  }));
  await must(`reports ${batch}`, db.from("reports").insert(rows));
  console.log(`seeded ${n} demo reports for ${batch}`);
}
