import "server-only";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  cleanProductName,
  parseNrnInput,
  isDuplicateRecord,
  nrnKey,
  productFromRegistration,
  registrationFromRecord,
  type GreenbookSnapshotFile,
} from "./greenbook";
import { rankSuggestions, type Candidate, type Suggestion } from "../search/suggest.ts";
import type { CheckRecord, CheckUpdate, NewCheckRecord, Product, ReferenceImage, Registration, RegistrySnapshot } from "./types";

export interface ProductQuery {
  /** Greenbook product class, e.g. "Drugs". */
  category?: string;
  limit?: number;
}

export interface Repo {
  readonly kind: "supabase" | "memory";
  /** The registry snapshot in use, or null when none has been imported. */
  getSnapshot(): Promise<RegistrySnapshot | null>;
  /** Most recently approved registrations, for browsing. */
  listRecentProducts(opts?: ProductQuery): Promise<Product[]>;
  /** Name, active ingredient, holder or NAFDAC number. */
  searchProducts(query: string, opts?: ProductQuery): Promise<Product[]>;
  /** Search-as-you-type: names by prefix and similarity, NAFDAC numbers by prefix. Inputs come from lib/search/suggest. */
  suggestProducts(input: { name: string; nrnPrefix: string | null; limit: number }): Promise<Suggestion[]>;
  getProduct(id: string): Promise<Product | null>;
  /** Every registration listed under this NAFDAC number (a few numbers appear on more than one record). */
  findRegistrations(nrn: string): Promise<Registration[]>;
  countApprovedReports(productId: string, batchCode: string): Promise<number>;
  /** A verified manufacturer has confirmed this batch as counterfeit (counterfeit_confirmations). */
  isConfirmedCounterfeit(productId: string, batchCode: string): Promise<boolean>;
  createCheck(record: NewCheckRecord): Promise<CheckRecord>;
  getCheck(id: string): Promise<CheckRecord | null>;
  /** Re-decided after the shopper typed the NAFDAC number we couldn't read. */
  updateCheck(id: string, patch: CheckUpdate): Promise<CheckRecord>;
}

/** Greenbook product classes, in the order the search filter shows them. */
export const REGISTRY_CATEGORIES = [
  "Drugs",
  "Vaccines and Biologics",
  "Herbals and Nutraceuticals",
  "Medical devices",
  "Veterinary",
  "Disinfectants",
] as const;

const DEFAULT_LIMIT = 30;

const normalise = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export const normaliseBatch = (s: string) => s.toUpperCase().replace(/\s+/g, "").replace(/[–—]/g, "-");

const byNewest = (a: Registration, b: Registration) => (b.approvalDate ?? "").localeCompare(a.approvalDate ?? "");

/* ------------------------------------------------------------------ memory */

/**
 * Without Supabase the app reads the newest local snapshot from data/greenbook/ (git-ignored).
 * If there is none, the catalogue is empty and checks run without registry data.
 */
type MemoryStore = {
  checks: Map<string, CheckRecord>;
  /** registrations: every record; listed: without the Greenbook's own "(duplicate)" records. */
  snapshotCache?: Promise<{ snapshot: RegistrySnapshot; registrations: Registration[]; listed: Registration[] } | null>;
};
const g = globalThis as unknown as { __truecheckMemory?: MemoryStore };
const memory: MemoryStore = (g.__truecheckMemory ??= { checks: new Map() });

async function loadLocalSnapshot() {
  const dir = path.join(process.cwd(), "data", "greenbook");
  try {
    const files = (await readdir(dir)).filter((f) => /^snapshot-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
    const latest = files.at(-1);
    if (!latest) return null;
    const file = JSON.parse(await readFile(path.join(dir, latest), "utf8")) as GreenbookSnapshotFile;
    const snapshot: RegistrySnapshot = { source: "NAFDAC Greenbook", takenOn: file.takenOn, recordCount: file.records.length };
    const registrations = file.records.map((r) => registrationFromRecord(r, snapshot)).sort(byNewest);
    return { snapshot, registrations, listed: registrations.filter((r) => !isDuplicateRecord(r.productName)) };
  } catch {
    return null;
  }
}

async function localRegistry() {
  const loaded = await (memory.snapshotCache ??= loadLocalSnapshot());
  if (!loaded) memory.snapshotCache = undefined; // not downloaded yet: look again next time
  return loaded;
}

const SLOTS: ReferenceImage["slot"][] = ["front", "batch_code", "seal", "barcode"];

/** Reference photos the team has added locally as public/references/<product id>/<slot>.jpg. */
function localProduct(r: Registration): Product {
  const id = `gb-${r.greenbookId}`;
  const referenceImages = SLOTS.filter((slot) => existsSync(path.join(process.cwd(), "public", "references", id, `${slot}.jpg`))).map(
    (slot): ReferenceImage => ({ slot, src: `/references/${id}/${slot}.jpg`, mediaType: "image/jpeg" }),
  );
  return productFromRegistration(r, { referenceImages, referenceSource: "truecheck" });
}

function matches(r: Registration, needle: string, key: string | null) {
  if (key && nrnKey(r.nrn) === key) return true;
  return normalise(`${r.productName} ${r.activeIngredient ?? ""} ${r.holder ?? ""} ${r.nrn}`).includes(needle);
}

const memoryRepo: Repo = {
  kind: "memory",
  async getSnapshot() {
    return (await localRegistry())?.snapshot ?? null;
  },
  async listRecentProducts({ category, limit = DEFAULT_LIMIT } = {}) {
    const all = (await localRegistry())?.listed ?? [];
    return all
      .filter((r) => !category || r.category === category)
      .slice(0, limit)
      .map(localProduct);
  },
  async searchProducts(query, { category, limit = DEFAULT_LIMIT } = {}) {
    const all = (await localRegistry())?.listed ?? [];
    const needle = normalise(query);
    if (needle.length < 2) return [];
    const nrn = parseNrnInput(query);
    const key = nrn ? nrnKey(nrn) : null;
    const hits = all.filter((r) => (!category || r.category === category) && matches(r, needle, key));
    // Exact number first, then names that start with the query.
    const rank = (r: Registration) => (key && nrnKey(r.nrn) === key ? 0 : normalise(r.productName).startsWith(needle) ? 1 : 2);
    return hits
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, limit)
      .map(localProduct);
  },
  async suggestProducts({ name, nrnPrefix, limit }) {
    const all = (await localRegistry())?.listed ?? [];
    if (name.length < 2) return [];
    const candidates: Candidate[] = all
      .filter((r) => {
        const n = normalise(r.productName);
        return (nrnPrefix && nrnKey(r.nrn).startsWith(nrnPrefix)) || n.startsWith(name) || [" ", "-", "("].some((sep) => n.includes(sep + name));
      })
      .slice(0, 300)
      .map((r) => ({ id: `gb-${r.greenbookId}`, name: r.productName, nrn: r.nrn, maker: r.holder, ingredient: r.activeIngredient }));
    return rankSuggestions(name, nrnPrefix, candidates, limit);
  },
  async getProduct(id) {
    const m = /^gb-(\d+)$/.exec(id);
    if (!m) return null;
    const r = (await localRegistry())?.registrations.find((x) => x.greenbookId === Number(m[1]));
    return r ? localProduct(r) : null;
  },
  async findRegistrations(nrn) {
    const key = nrnKey(nrn);
    const hits = (await localRegistry())?.registrations.filter((r) => nrnKey(r.nrn) === key) ?? [];
    return hits.sort((a, b) => Number(isDuplicateRecord(a.productName)) - Number(isDuplicateRecord(b.productName)));
  },
  async countApprovedReports() {
    return 0; // Reports need the database.
  },
  async isConfirmedCounterfeit() {
    return false; // Manufacturer confirmations need the database.
  },
  async createCheck(record) {
    const check: CheckRecord = { ...record, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    memory.checks.set(check.id, check);
    return check;
  },
  async getCheck(id) {
    return memory.checks.get(id) ?? null;
  },
  async updateCheck(id, patch) {
    const check = memory.checks.get(id);
    if (!check) throw new Error(`updateCheck: no check ${id}`);
    const next = { ...check, ...patch };
    memory.checks.set(id, next);
    return next;
  },
};

/* ---------------------------------------------------------------- supabase */

interface RegistrationRow {
  greenbook_id: number;
  nrn: string;
  product_name: string;
  active_ingredient: string | null;
  category: string | null;
  form: string | null;
  route: string | null;
  strength: string | null;
  description: string | null;
  pack_size: string | null;
  holder: string | null;
  approval_date: string | null;
  expiry_date: string | null;
  status: string | null;
}

interface ExtrasRow {
  greenbook_id: number;
  barcode: string | null;
  packaging_notes: string | null;
  company_id: string | null;
  companies: { status: string } | null;
  reference_images: { slot: ReferenceImage["slot"]; src: string; media_type: ReferenceImage["mediaType"] }[];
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
  registry_source: string | null;
  model: string;
  user_id: string | null;
}

const REGISTRATION_COLUMNS =
  "greenbook_id, nrn, product_name, active_ingredient, category, form, route, strength, description, pack_size, holder, approval_date, expiry_date, status";

const toRegistration = (row: RegistrationRow, snapshot: RegistrySnapshot): Registration =>
  registrationFromRecord(
    {
      greenbookId: row.greenbook_id,
      nrn: row.nrn,
      productName: row.product_name,
      activeIngredient: row.active_ingredient,
      category: row.category,
      form: row.form,
      route: row.route,
      strength: row.strength,
      description: row.description,
      packSize: row.pack_size,
      applicant: row.holder,
      approvalDate: row.approval_date,
      expiryDate: row.expiry_date,
      status: row.status,
    },
    snapshot,
  );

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
    registrySource: row.registry_source,
    model: row.model,
    userId: row.user_id,
  };
}

function supabaseRepo(db: SupabaseClient): Repo {
  const fail = (what: string, error: { message: string }): never => {
    throw new Error(`Database error (${what}): ${error.message}`);
  };

  // The current snapshot is cached for a few minutes per server instance. A failed lookup is never cached:
  // before, one temporary database error was kept for the life of the instance, and search said the
  // register wasn't loaded until the instance was replaced.
  const SNAPSHOT_TTL_MS = 5 * 60_000;
  let current: { at: number; value: Promise<{ id: string; snapshot: RegistrySnapshot } | null> } | null = null;
  const currentSnapshot = () => {
    if (current && performance.now() - current.at < SNAPSHOT_TTL_MS) return current.value;
    const value = (async () => {
      const { data, error } = await db
        .from("registry_snapshots")
        .select("id, source, taken_on, record_count")
        .eq("is_current", true)
        .maybeSingle();
      if (error) fail("getSnapshot", error);
      if (!data) return null;
      return { id: data.id as string, snapshot: { source: "NAFDAC Greenbook" as const, takenOn: data.taken_on as string, recordCount: data.record_count as number } };
    })();
    const entry = { at: performance.now(), value }; // a monotonic clock; Date.now() is not allowed while prerendering
    current = entry;
    // Forget failures and "nothing imported yet", so the next request asks the database again.
    value.then(
      (v) => {
        if (!v && current === entry) current = null;
      },
      () => {
        if (current === entry) current = null;
      },
    );
    return value;
  };

  /** Adds the team's own barcode, packaging notes and reference photos, where they exist. */
  async function withExtras(rows: RegistrationRow[], snapshot: RegistrySnapshot): Promise<Product[]> {
    if (!rows.length) return [];
    const { data, error } = await db
      .from("products")
      .select("greenbook_id, barcode, packaging_notes, company_id, companies(status), reference_images(slot, src, media_type)")
      .in("greenbook_id", rows.map((r) => r.greenbook_id));
    if (error) fail("productExtras", error);
    // A company's photos and notes are only used once TrueCheck has verified the company.
    const trusted = (data as unknown as ExtrasRow[]).filter((e) => !e.company_id || e.companies?.status === "verified");
    const extras = new Map(trusted.map((e) => [e.greenbook_id, e]));
    return rows.map((row) => {
      const e = extras.get(row.greenbook_id);
      const product = productFromRegistration(toRegistration(row, snapshot), {
        barcode: e?.barcode ?? null,
        referenceImages: (e?.reference_images ?? []).map((i) => ({ slot: i.slot, src: i.src, mediaType: i.media_type })),
        referenceSource: e?.company_id ? "brand" : "truecheck",
      });
      return e?.packaging_notes ? { ...product, packagingNotes: `${e.packaging_notes} ${product.packagingNotes}`.trim() } : product;
    });
  }

  return {
    kind: "supabase",
    async getSnapshot() {
      return (await currentSnapshot())?.snapshot ?? null;
    },
    async listRecentProducts({ category, limit = DEFAULT_LIMIT } = {}) {
      const cur = await currentSnapshot();
      if (!cur) return [];
      let q = db.from("registrations").select(REGISTRATION_COLUMNS).eq("snapshot_id", cur.id).not("product_name", "ilike", "%(duplicate)%");
      if (category) q = q.eq("category", category);
      const { data, error } = await q.order("approval_date", { ascending: false, nullsFirst: false }).limit(limit);
      if (error) fail("listRecentProducts", error);
      return withExtras(data as RegistrationRow[], cur.snapshot);
    },
    async searchProducts(query, { category, limit = DEFAULT_LIMIT } = {}) {
      const cur = await currentSnapshot();
      const needle = normalise(query).replace(/[%_,()"\\]/g, " ").trim();
      if (!cur || needle.length < 2) return [];
      const nrn = parseNrnInput(query);
      const filters = [`search.ilike.%${needle}%`];
      if (nrn) filters.push(`nrn_key.eq.${nrnKey(nrn)}`);
      let q = db
        .from("registrations")
        .select(REGISTRATION_COLUMNS)
        .eq("snapshot_id", cur.id)
        .not("product_name", "ilike", "%(duplicate)%")
        .or(filters.join(","));
      if (category) q = q.eq("category", category);
      const { data, error } = await q.order("approval_date", { ascending: false, nullsFirst: false }).limit(limit);
      if (error) fail("searchProducts", error);
      return withExtras(data as RegistrationRow[], cur.snapshot);
    },
    async suggestProducts({ name, nrnPrefix, limit }) {
      if (name.length < 2) return [];
      type Row = { greenbook_id: number; product_name: string; nrn: string; holder: string | null; active_ingredient?: string | null };
      // Candidates with their ingredient (migration 0007), ranked here. Until 0007 is applied, fall back to
      // the database's own ranking (0006), so suggestions keep working.
      const ranked = await db.rpc("suggest_candidates", { name_query: name, nrn_prefix: nrnPrefix, max_results: 200 });
      const missing = ranked.error?.code === "PGRST202";
      if (ranked.error && !missing) fail("suggestProducts", ranked.error);
      if (!missing) {
        const candidates = (ranked.data as Row[]).map((r) => ({
          id: `gb-${r.greenbook_id}`,
          name: cleanProductName(r.product_name),
          nrn: r.nrn,
          maker: r.holder,
          ingredient: r.active_ingredient ?? null,
        }));
        return rankSuggestions(name, nrnPrefix, candidates, limit);
      }
      const { data, error } = await db.rpc("suggest_registrations", { name_query: name, nrn_prefix: nrnPrefix, max_results: limit });
      if (error) fail("suggestProducts", error);
      return (data as Row[]).map((r) => ({ id: `gb-${r.greenbook_id}`, name: cleanProductName(r.product_name), nrn: r.nrn, maker: r.holder }));
    },
    async getProduct(id) {
      const m = /^gb-(\d+)$/.exec(id);
      const cur = await currentSnapshot();
      if (!m || !cur) return null;
      const { data, error } = await db
        .from("registrations")
        .select(REGISTRATION_COLUMNS)
        .eq("snapshot_id", cur.id)
        .eq("greenbook_id", Number(m[1]))
        .maybeSingle();
      if (error) fail("getProduct", error);
      return data ? ((await withExtras([data as RegistrationRow], cur.snapshot))[0] ?? null) : null;
    },
    async findRegistrations(nrn) {
      const cur = await currentSnapshot();
      if (!cur) return [];
      const { data, error } = await db
        .from("registrations")
        .select(REGISTRATION_COLUMNS)
        .eq("snapshot_id", cur.id)
        .eq("nrn_key", nrnKey(nrn))
        .order("approval_date", { ascending: false, nullsFirst: false })
        .limit(10);
      if (error) fail("findRegistrations", error);
      return (data as RegistrationRow[])
        .map((row) => toRegistration(row, cur.snapshot))
        .sort((a, b) => Number(isDuplicateRecord(a.productName)) - Number(isDuplicateRecord(b.productName)));
    },
    async countApprovedReports(productId, batchCode) {
      const { count, error } = await db
        .from("reports")
        .select("id", { count: "exact", head: true })
        .eq("product_id", productId)
        .eq("batch_key", normaliseBatch(batchCode))
        .eq("status", "approved");
      if (error) fail("countApprovedReports", error);
      return count ?? 0;
    },
    async isConfirmedCounterfeit(productId, batchCode) {
      const { count, error } = await db
        .from("counterfeit_confirmations")
        .select("id", { count: "exact", head: true })
        .eq("product_id", productId)
        .eq("batch_code", normaliseBatch(batchCode))
        .is("revoked_at", null);
      if (error) fail("isConfirmedCounterfeit", error);
      return (count ?? 0) > 0;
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
          registry_source: record.registrySource,
          model: record.model,
          user_id: record.userId,
          batch_key: record.batchCode ? normaliseBatch(record.batchCode) : null,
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
    async updateCheck(id, patch) {
      const { data, error } = await db
        .from("checks")
        .update({
          product_id: patch.productId,
          product_name: patch.productName,
          outcome: patch.outcome,
          reason: patch.reason,
          evidence: patch.evidence,
          approved_reports_for_batch: patch.approvedReportsForBatch,
        })
        .eq("id", id)
        .select("*")
        .single();
      if (error) fail("updateCheck", error);
      return toCheck(data as CheckRow);
    },
  };
}

let cached: Repo | null = null;

/** Server-side only. Uses the service role key, which never reaches the browser. */
export function getRepo(): Repo {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if ((!url || !key) && process.env.VERCEL) {
    // On Vercel the database must be configured. Say so in the logs instead of quietly running without it.
    console.error(`[repo] ${!url ? "NEXT_PUBLIC_SUPABASE_URL" : "SUPABASE_SERVICE_ROLE_KEY"} is not set for this ${process.env.VERCEL_ENV ?? "Vercel"} deployment; the registry is unavailable.`);
  }
  cached =
    url && key
      ? supabaseRepo(createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }))
      : memoryRepo;
  return cached;
}
