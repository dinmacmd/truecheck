"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireCompany } from "@/lib/auth";
import { companyDetails, REFERENCE_SLOTS } from "@/lib/business";
import { getRepo } from "@/lib/data/repo";
import { gtinCheckDigitOk } from "@/lib/domain/gs1";
import { holderMatches } from "@/lib/domain/holder";
import { checkFiles, filesFrom, sniff } from "@/lib/storage";
import { adminClient } from "@/lib/supabase/server";

export type ProductState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

/** The product, if it belongs to the person's company. */
async function ownProduct(productId: string) {
  const { company } = await requireCompany("/business/products");
  if (!/^gb-\d+$/.test(productId)) return null;
  const { data } = await adminClient().from("products").select("id, company_id").eq("id", productId).maybeSingle();
  return data && data.company_id === company.id ? { company, product: data } : null;
}

/* Figma: B-D05 · Register references (39:704), step 1: pick a registration held by the company. */
export async function claimProduct(_prev: ProductState, form: FormData): Promise<ProductState> {
  const { company } = await requireCompany("/business/products/new");
  const productId = String(form.get("product_id") ?? "");
  const product = /^gb-\d+$/.test(productId) ? await getRepo().getProduct(productId) : null;
  if (!product) return { ok: false, message: "That registration wasn't found in the current Greenbook snapshot." };
  const details = await companyDetails(company.id);
  if (!holderMatches(product.registration.holder, details?.registered_name)) {
    return { ok: false, message: `This product is registered to ${product.registration.holder ?? "another holder"}, not ${details?.registered_name}. Contact us if that's wrong.` };
  }
  const admin = adminClient();
  const { data: existing } = await admin.from("products").select("id, company_id").eq("id", product.id).maybeSingle();
  if (existing?.company_id && existing.company_id !== company.id) return { ok: false, message: "Another business account already manages this product. Contact us if that's wrong." };
  const row = { id: product.id, greenbook_id: product.registration.greenbookId, company_id: company.id, name: product.name, brand: product.brand, category: product.category };
  const { error } = existing ? await admin.from("products").update({ company_id: company.id }).eq("id", product.id) : await admin.from("products").insert(row);
  if (error) return { ok: false, message: "We couldn't add that product just now. Please try again." };
  redirect(`/business/products/${product.id}?added=1`);
}

export async function updateProductDetails(_prev: ProductState, form: FormData): Promise<ProductState> {
  const own = await ownProduct(String(form.get("product_id") ?? ""));
  if (!own) return { ok: false, message: "That product wasn't found." };
  const barcode = String(form.get("barcode") ?? "").replace(/\s+/g, "");
  if (barcode) {
    if (!gtinCheckDigitOk(barcode)) return { ok: false, message: "", errors: { barcode: "That barcode number isn't valid. Copy all the digits under the barcode." } };
  }
  const notes = String(form.get("packaging_notes") ?? "").trim().slice(0, 600);
  const admin = adminClient();
  if (barcode) {
    const { data: taken } = await admin.from("products").select("id").eq("barcode", barcode).neq("id", own.product.id).maybeSingle();
    if (taken) return { ok: false, message: "", errors: { barcode: "Another product already uses this barcode." } };
  }
  const { error } = await admin.from("products").update({ barcode: barcode || null, packaging_notes: notes, updated_at: new Date().toISOString() }).eq("id", own.product.id);
  if (error) return { ok: false, message: "We couldn't save that just now. Please try again." };
  refresh();
  return { ok: true, message: "Saved." };
}

const BUCKET = "reference-images";

/** Adds or replaces the reference photo for one side of the pack. The bucket is public: these show genuine packaging. */
export async function uploadReference(_prev: ProductState, form: FormData): Promise<ProductState> {
  const own = await ownProduct(String(form.get("product_id") ?? ""));
  if (!own) return { ok: false, message: "That product wasn't found." };
  const slot = String(form.get("slot") ?? "");
  if (!REFERENCE_SLOTS.some((s) => s.slot === slot)) return { ok: false, message: "Choose which side of the pack this is." };
  const files = filesFrom(form, "photo");
  if (files.length !== 1) return { ok: false, message: "Add one photo." };
  const problem = await checkFiles(files, { max: 1 });
  if (problem) return { ok: false, message: problem };
  const type = (await sniff(files[0])) as "image/jpeg" | "image/png" | "image/webp";
  const admin = adminClient();
  const path = `${own.company.id}/${own.product.id}/${slot}-${crypto.randomUUID().slice(0, 8)}.${type.split("/")[1].replace("jpeg", "jpg")}`;
  const { error: upErr } = await admin.storage.from(BUCKET).upload(path, files[0], { contentType: type, upsert: false });
  if (upErr) return { ok: false, message: "The photo didn't upload. Check your connection and try again." };
  const src = admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  const { data: old } = await admin.from("reference_images").select("src").eq("product_id", own.product.id).eq("slot", slot).maybeSingle();
  const { error } = await admin.from("reference_images").upsert({ product_id: own.product.id, slot, src, media_type: type }, { onConflict: "product_id,slot" });
  if (error) {
    await admin.storage.from(BUCKET).remove([path]);
    return { ok: false, message: "We couldn't save the photo just now. Please try again." };
  }
  const oldPath = old?.src ? storagePath(old.src) : null;
  if (oldPath && oldPath !== path) await admin.storage.from(BUCKET).remove([oldPath]);
  await admin.from("products").update({ updated_at: new Date().toISOString() }).eq("id", own.product.id);
  refresh();
  return { ok: true, message: "Photo saved." };
}

export async function removeReference(form: FormData): Promise<void> {
  const own = await ownProduct(String(form.get("product_id") ?? ""));
  if (!own) return;
  const slot = String(form.get("slot") ?? "");
  const admin = adminClient();
  const { data: old } = await admin.from("reference_images").select("src").eq("product_id", own.product.id).eq("slot", slot).maybeSingle();
  await admin.from("reference_images").delete().eq("product_id", own.product.id).eq("slot", slot);
  const oldPath = old?.src ? storagePath(old.src) : null;
  if (oldPath) await admin.storage.from(BUCKET).remove([oldPath]);
  refresh();
}

/** Stops managing a product. Its reference photos are removed, because nobody vouches for them any more. */
export async function releaseProduct(form: FormData): Promise<void> {
  const own = await ownProduct(String(form.get("product_id") ?? ""));
  if (!own || (own.company.role !== "owner" && own.company.role !== "admin")) return;
  const admin = adminClient();
  const { data: refs } = await admin.from("reference_images").select("src").eq("product_id", own.product.id);
  const paths = (refs ?? []).map((r) => storagePath(r.src as string)).filter((p): p is string => !!p);
  await admin.from("reference_images").delete().eq("product_id", own.product.id);
  if (paths.length) await admin.storage.from(BUCKET).remove(paths);
  await admin.from("products").update({ company_id: null, barcode: null, packaging_notes: "" }).eq("id", own.product.id);
  redirect("/business/products");
}

/** "https://…/storage/v1/object/public/reference-images/<path>" → "<path>", for photos in our bucket only. */
function storagePath(src: string): string | null {
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const i = src.indexOf(marker);
  return i >= 0 ? decodeURIComponent(src.slice(i + marker.length)) : null;
}
