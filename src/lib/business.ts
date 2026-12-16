import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { holderMatches } from "./domain/holder";
import { adminClient } from "./supabase/server";

/* Business dashboard data. Callers check membership first (requireCompany); these then read with the secret key. */

export const newApiKey = () => `tc_live_${randomBytes(24).toString("base64url")}`;
export const hashApiKey = (key: string) => createHash("sha256").update(key).digest("hex");

export interface CompanyDetails {
  id: string;
  name: string;
  registered_name: string | null;
  rc_number: string | null;
  website: string | null;
  contact_email: string | null;
  phone: string | null;
  address: string | null;
  role_in_supply: "manufacturer" | "importer" | "distributor" | "brand_owner" | null;
  documents: string[];
  status: "unverified" | "pending" | "verified" | "rejected";
  status_note: string | null;
  submitted_at: string | null;
  verified_at: string | null;
  plan: "starter" | "growth" | "enterprise";
  created_at: string;
}

export async function companyDetails(companyId: string): Promise<CompanyDetails | null> {
  const { data } = await adminClient().from("companies").select("*").eq("id", companyId).maybeSingle<CompanyDetails>();
  return data;
}

export const ROLE_IN_SUPPLY: Record<NonNullable<CompanyDetails["role_in_supply"]>, string> = {
  manufacturer: "Manufacturer",
  brand_owner: "Brand owner",
  importer: "Importer",
  distributor: "Distributor",
};

export interface CompanyProduct {
  id: string; // gb-<greenbook id>
  greenbookId: number;
  name: string;
  nrn: string;
  category: string | null;
  barcode: string | null;
  packagingNotes: string;
  references: { slot: string; src: string }[];
  checks30: number;
  suspicious30: number;
}

export const REFERENCE_SLOTS = [
  { slot: "front", label: "Front", hint: "The whole front of the pack" },
  { slot: "batch_code", label: "Batch and expiry", hint: "Where the batch code and dates are printed" },
  { slot: "seal", label: "Seal", hint: "Tamper seal, cap, shrink-wrap or blister foil" },
  { slot: "barcode", label: "Barcode", hint: "The barcode and the digits under it" },
] as const;

export const since = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

/** The company's claimed products, with how often consumers checked them in the last 30 days. */
export async function companyProducts(companyId: string): Promise<CompanyProduct[]> {
  const admin = adminClient();
  const { data } = await admin
    .from("products")
    .select("id, greenbook_id, barcode, packaging_notes, reference_images(slot, src), registrations(product_name, nrn, category)")
    .eq("company_id", companyId)
    .order("updated_at", { ascending: false });
  type Row = {
    id: string;
    greenbook_id: number;
    barcode: string | null;
    packaging_notes: string | null;
    reference_images: { slot: string; src: string }[];
    registrations: { product_name: string; nrn: string; category: string | null } | null;
  };
  const rows = (data ?? []) as unknown as Row[];
  if (!rows.length) return [];
  const { data: checks } = await admin.from("checks").select("product_id, outcome").in("product_id", rows.map((r) => r.id)).gte("created_at", since(30)).limit(50000);
  const counts = new Map<string, { all: number; sus: number }>();
  for (const c of checks ?? []) {
    const k = c.product_id as string;
    const v = counts.get(k) ?? { all: 0, sus: 0 };
    v.all++;
    if (c.outcome === "suspicious" || c.outcome === "confirmed_counterfeit") v.sus++;
    counts.set(k, v);
  }
  return rows.map((r) => ({
    id: r.id,
    greenbookId: r.greenbook_id,
    name: r.registrations?.product_name ?? r.id,
    nrn: r.registrations?.nrn ?? "",
    category: r.registrations?.category ?? null,
    barcode: r.barcode,
    packagingNotes: r.packaging_notes ?? "",
    references: r.reference_images ?? [],
    checks30: counts.get(r.id)?.all ?? 0,
    suspicious30: counts.get(r.id)?.sus ?? 0,
  }));
}

/** A reported product belongs to the company only through a claimed product. */
export async function companyProductIds(companyId: string): Promise<string[]> {
  const { data } = await adminClient().from("products").select("id").eq("company_id", companyId);
  return (data ?? []).map((p) => p.id as string);
}

/** Emails of the company's members, from Supabase Auth (members are few). */
export async function memberEmails(userIds: string[]): Promise<Map<string, string>> {
  const admin = adminClient();
  const out = new Map<string, string>();
  await Promise.all(
    userIds.map(async (id) => {
      const { data } = await admin.auth.admin.getUserById(id);
      if (data.user?.email) out.set(id, data.user.email.toLowerCase());
    }),
  );
  return out;
}

/**
 * Releases the company's products whose Greenbook holder no longer matches its registered name (after the name
 * changes, or when an admin corrects it at verification). Their reference photos go too: nobody vouches for them.
 */
export async function releaseMismatchedProducts(companyId: string, registeredName: string | null): Promise<number> {
  const admin = adminClient();
  const { data } = await admin.from("products").select("id, registrations(holder)").eq("company_id", companyId);
  const rows = (data ?? []) as unknown as { id: string; registrations: { holder: string | null } | null }[];
  const stale = rows.filter((r) => !holderMatches(r.registrations?.holder ?? null, registeredName)).map((r) => r.id);
  if (!stale.length) return 0;
  const { data: refs } = await admin.from("reference_images").select("src").in("product_id", stale);
  const marker = "/storage/v1/object/public/reference-images/";
  const paths = (refs ?? []).map((r) => String(r.src)).filter((s) => s.includes(marker)).map((s) => decodeURIComponent(s.slice(s.indexOf(marker) + marker.length)));
  await admin.from("reference_images").delete().in("product_id", stale);
  if (paths.length) await admin.storage.from("reference-images").remove(paths);
  await admin.from("products").update({ company_id: null, barcode: null, packaging_notes: "" }).in("id", stale);
  return stale.length;
}
