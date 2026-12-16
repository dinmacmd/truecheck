/**
 * One-time snapshot of the NAFDAC Greenbook (https://greenbook.nafdac.gov.ng).
 *
 * Reads the same public JSON the Greenbook's own search table loads, one page at a time with a pause
 * between requests, and keeps only factual registration fields. The output goes to data/greenbook/,
 * which is git-ignored: NAFDAC holds the rights, so the snapshot is imported into Supabase and never
 * committed or redistributed. Run with: npm run greenbook:fetch
 */
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = "https://greenbook.nafdac.gov.ng/";
const PAGE = 100;
const PAUSE_MS = 2000;
const UA = "Mozilla/5.0 (compatible; TrueCheck-snapshot/1.0; one-time import)";

interface RawRow {
  product_id: number;
  product_name: string;
  NAFDAC: string;
  strength: string | null;
  status: string | null;
  approval_date: string | null;
  expiry_date: string | null;
  product_description: string | null;
  pack_size: string | null;
  category_name?: string | null;
  ingredient_name?: string | null;
  form_name?: string | null;
  route_name?: string | null;
  applicant_name?: string | null;
}

export interface GreenbookRecord {
  greenbookId: number;
  nrn: string;
  productName: string;
  activeIngredient: string | null;
  category: string | null;
  form: string | null;
  route: string | null;
  strength: string | null;
  description: string | null;
  packSize: string | null;
  applicant: string | null;
  approvalDate: string | null;
  expiryDate: string | null;
  status: string | null;
}

const decode = (s: string | null | undefined) =>
  s == null ? null : s.replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/[#*]/g, "").replace(/\s+/g, " ").trim() || null;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function page(start: number, draw: number) {
  const url = `${BASE}?draw=${draw}&start=${start}&length=${PAGE}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA, "X-Requested-With": "XMLHttpRequest", Accept: "application/json" },
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as { recordsTotal: number; data: RawRow[] };
    } catch (err) {
      if (attempt >= 5) throw new Error(`Greenbook request failed for start=${start}: ${(err as Error).message}`);
      console.warn(`\nRetrying start=${start} after: ${(err as Error).message}`);
      await sleep(PAUSE_MS * attempt * 3);
    }
  }
}

const records: GreenbookRecord[] = [];
let total = Infinity;
for (let start = 0, draw = 1; start < total; start += PAGE, draw++) {
  const json = await page(start, draw);
  total = json.recordsTotal;
  for (const r of json.data) {
    if (!r.NAFDAC) continue;
    records.push({
      greenbookId: r.product_id,
      nrn: r.NAFDAC.trim(),
      productName: decode(r.product_name) ?? "",
      activeIngredient: decode(r.ingredient_name),
      category: decode(r.category_name),
      form: decode(r.form_name),
      route: decode(r.route_name),
      strength: decode(r.strength),
      description: decode(r.product_description),
      packSize: decode(r.pack_size),
      applicant: decode(r.applicant_name),
      approvalDate: r.approval_date,
      expiryDate: r.expiry_date,
      status: decode(r.status),
    });
  }
  process.stdout.write(`\r${Math.min(start + PAGE, total)} / ${total}`);
  await sleep(PAUSE_MS);
}

const takenOn = new Date().toISOString().slice(0, 10);
mkdirSync("data/greenbook", { recursive: true });
const file = `data/greenbook/snapshot-${takenOn}.json`;
writeFileSync(file, JSON.stringify({ source: "NAFDAC Greenbook", url: BASE, takenOn, count: records.length, records }));
console.log(`\nSaved ${records.length} records to ${file}`);
