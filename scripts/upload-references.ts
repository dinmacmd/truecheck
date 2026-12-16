/**
 * Uploads the team's reference packaging photos for registered products to Supabase.
 *
 * Put photos in public/references/<product id>/<slot>.jpg, where <product id> is "gb-<Greenbook product id>"
 * (shown in the app's URLs) and <slot> is front, batch_code, seal or barcode. An optional notes.txt in the
 * same folder describes the genuine packaging for the evidence reader. Without Supabase, the app reads the
 * same folder directly.
 *
 *   npm run references:upload
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const root = path.join("public", "references");
const SLOTS = ["front", "batch_code", "seal", "barcode"] as const;

async function must<T>(label: string, p: PromiseLike<{ data: T; error: { message: string } | null }>) {
  const { data, error } = await p;
  if (error) throw new Error(`${label}: ${error.message}`);
  return data;
}

const folders = existsSync(root) ? readdirSync(root).filter((d) => /^gb-\d+$/.test(d)) : [];
if (!folders.length) console.log(`No product folders in ${root}/ yet.`);

for (const id of folders) {
  const greenbookId = Number(id.slice(3));
  const notesFile = path.join(root, id, "notes.txt");
  await must(
    `product ${id}`,
    db.from("products").upsert({
      id,
      greenbook_id: greenbookId,
      packaging_notes: existsSync(notesFile) ? readFileSync(notesFile, "utf8").trim() : "",
    }),
  );
  for (const slot of SLOTS) {
    const file = path.join(root, id, `${slot}.jpg`);
    if (!existsSync(file)) continue;
    const objectPath = `${id}/${slot}.jpg`;
    await must(
      `upload ${objectPath}`,
      db.storage.from("reference-images").upload(objectPath, readFileSync(file), { contentType: "image/jpeg", upsert: true }),
    );
    const { data } = db.storage.from("reference-images").getPublicUrl(objectPath);
    await must(
      `reference ${objectPath}`,
      db.from("reference_images").upsert(
        { product_id: id, slot, src: data.publicUrl, media_type: "image/jpeg" },
        { onConflict: "product_id,slot" },
      ),
    );
  }
  console.log(`Uploaded ${id}`);
}
