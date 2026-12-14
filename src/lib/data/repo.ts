import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SEED_APPROVED_REPORTS, SEED_PRODUCTS } from "./seed";
import type { CheckRecord, NewCheckRecord, Product, ReferenceImage, RegistryRecord } from "./types";

export interface Repo {
  readonly kind: "supabase" | "memory";
  listProducts(): Promise<Product[]>;
  searchProducts(query: string): Promise<Product[]>;
  getProduct(id: string): Promise<Product | null>;
  getProductByBarcode(barcode: string): Promise<Product | null>;
  countApprovedReports(productId: string, batchCode: string): Promise<number>;
  createCheck(record: NewCheckRecord): Promise<CheckRecord>;
  getCheck(id: string): Promise<CheckRecord | null>;
}

const normalise = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export const normaliseBatch = (s: string) => s.toUpperCase().replace(/\s+/g, "").replace(/[–—]/g, "-");

function matchesQuery(p: Product, q: string) {
  const needle = normalise(q);
  if (normalise(`${p.name} ${p.brand}`).includes(needle)) return true;
  // Home search promises "Product name, barcode or NAFDAC no."
  if (p.barcode && p.barcode === q.trim()) return true;
  return !!p.registry && normalise(p.registry.registrationNumber).includes(needle);
}

/* ------------------------------------------------------------------ memory */

type MemoryStore = { checks: Map<string, CheckRecord> };
const g = globalThis as unknown as { __truecheckMemory?: MemoryStore };
const memory: MemoryStore = (g.__truecheckMemory ??= { checks: new Map() });

const memoryRepo: Repo = {
  kind: "memory",
  async listProducts() {
    return SEED_PRODUCTS;
  },
  async searchProducts(query) {
    return SEED_PRODUCTS.filter((p) => matchesQuery(p, query));
  },
  async getProduct(id) {
    return SEED_PRODUCTS.find((p) => p.id === id) ?? null;
  },
  async getProductByBarcode(barcode) {
    return SEED_PRODUCTS.find((p) => p.barcode === barcode.trim()) ?? null;
  },
  async countApprovedReports(_productId, batchCode) {
    return SEED_APPROVED_REPORTS[normaliseBatch(batchCode)] ?? 0;
  },
  async createCheck(record) {
    const check: CheckRecord = { ...record, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    memory.checks.set(check.id, check);
    return check;
  },
  async getCheck(id) {
    return memory.checks.get(id) ?? null;
  },
};

/* ---------------------------------------------------------------- supabase */

interface ProductRow {
  id: string;
  name: string;
  brand: string;
  category: Product["category"];
  barcode: string | null;
  packaging_notes: string;
  is_demo: boolean;
  reference_images: { slot: ReferenceImage["slot"]; src: string; media_type: ReferenceImage["mediaType"] }[];
  registry_records:
    | {
        registration_number: string;
        holder: string;
        status: RegistryRecord["status"];
        known_batches: string[];
        confirmed_counterfeit_batches: string[];
      }
    | null;
}

interface CheckRow {
  id: string;
  created_at: string;
  product_id: string | null;
  product_name: string;
  batch_code: string | null;
  outcome: CheckRecord["outcome"];
  reason: CheckRecord["reason"];
  evidence: CheckRecord["evidence"];
  photo_quality_ok: boolean;
  photo_quality_note: string;
  approved_reports_for_batch: number;
  used_sample_data: boolean;
  model: string;
}

const PRODUCT_SELECT =
  "id, name, brand, category, barcode, packaging_notes, is_demo, reference_images(slot, src, media_type), registry_records(registration_number, holder, status, known_batches, confirmed_counterfeit_batches)";

function toProduct(row: ProductRow): Product {
  const r = row.registry_records;
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    category: row.category,
    barcode: row.barcode,
    packagingNotes: row.packaging_notes,
    isDemo: row.is_demo,
    referenceImages: (row.reference_images ?? []).map((i) => ({ slot: i.slot, src: i.src, mediaType: i.media_type })),
    registry: r
      ? {
          registrationNumber: r.registration_number,
          holder: r.holder,
          status: r.status,
          knownBatches: r.known_batches,
          confirmedCounterfeitBatches: r.confirmed_counterfeit_batches,
          isSample: true,
        }
      : null,
  };
}

function toCheck(row: CheckRow): CheckRecord {
  return {
    id: row.id,
    createdAt: row.created_at,
    productId: row.product_id,
    productName: row.product_name,
    batchCode: row.batch_code,
    outcome: row.outcome,
    reason: row.reason,
    evidence: row.evidence,
    photoQualityOk: row.photo_quality_ok,
    photoQualityNote: row.photo_quality_note,
    approvedReportsForBatch: row.approved_reports_for_batch,
    usedSampleData: row.used_sample_data,
    model: row.model,
  };
}

function supabaseRepo(db: SupabaseClient): Repo {
  const fail = (what: string, error: { message: string }) => {
    throw new Error(`Database error (${what}): ${error.message}`);
  };
  return {
    kind: "supabase",
    async listProducts() {
      const { data, error } = await db.from("products").select(PRODUCT_SELECT).order("name");
      if (error) fail("listProducts", error);
      return (data as unknown as ProductRow[]).map(toProduct);
    },
    async searchProducts(query) {
      const q = query.replace(/[%_,()"\\]/g, " ").trim();
      if (!q) return [];
      // Also match an exact barcode, or a registration number (NAFDAC no.) on the registry record.
      const { data: regs, error: regError } = await db
        .from("registry_records")
        .select("product_id")
        .ilike("registration_number", `%${q}%`)
        .limit(20);
      if (regError) fail("searchProducts", regError);
      const ids = (regs ?? []).map((r: { product_id: string }) => r.product_id);
      const filters = [`name.ilike.%${q}%`, `brand.ilike.%${q}%`];
      if (/^\d{6,14}$/.test(q)) filters.push(`barcode.eq.${q}`);
      if (ids.length) filters.push(`id.in.(${ids.map((id) => `"${id}"`).join(",")})`);
      const { data, error } = await db.from("products").select(PRODUCT_SELECT).or(filters.join(",")).limit(20);
      if (error) fail("searchProducts", error);
      return (data as unknown as ProductRow[]).map(toProduct);
    },
    async getProduct(id) {
      const { data, error } = await db.from("products").select(PRODUCT_SELECT).eq("id", id).maybeSingle();
      if (error) fail("getProduct", error);
      return data ? toProduct(data as unknown as ProductRow) : null;
    },
    async getProductByBarcode(barcode) {
      const { data, error } = await db
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("barcode", barcode.trim())
        .maybeSingle();
      if (error) fail("getProductByBarcode", error);
      return data ? toProduct(data as unknown as ProductRow) : null;
    },
    async countApprovedReports(productId, batchCode) {
      const { count, error } = await db
        .from("reports")
        .select("id", { count: "exact", head: true })
        .eq("product_id", productId)
        .eq("batch_code", normaliseBatch(batchCode))
        .eq("status", "approved");
      if (error) fail("countApprovedReports", error);
      return count ?? 0;
    },
    async createCheck(record) {
      const { data, error } = await db
        .from("checks")
        .insert({
          product_id: record.productId,
          product_name: record.productName,
          batch_code: record.batchCode,
          outcome: record.outcome,
          reason: record.reason,
          evidence: record.evidence,
          photo_quality_ok: record.photoQualityOk,
          photo_quality_note: record.photoQualityNote,
          approved_reports_for_batch: record.approvedReportsForBatch,
          used_sample_data: record.usedSampleData,
          model: record.model,
        })
        .select("*")
        .single();
      if (error) fail("createCheck", error);
      return toCheck(data as CheckRow);
    },
    async getCheck(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const { data, error } = await db.from("checks").select("*").eq("id", id).maybeSingle();
      if (error) fail("getCheck", error);
      return data ? toCheck(data as CheckRow) : null;
    },
  };
}

let cached: Repo | null = null;

/** Server-side only. Uses the service role key, which never reaches the browser. */
export function getRepo(): Repo {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  cached =
    url && key
      ? supabaseRepo(createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }))
      : memoryRepo;
  return cached;
}
