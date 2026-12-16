/**
 * One-time snapshot of NAFDAC's "Recalls and Safety Alerts" (https://nafdac.gov.ng/category/recalls-and-alerts/).
 *
 * Reads the site's public WordPress JSON (robots.txt only disallows /wp-admin/), 100 posts a page with a
 * pause between requests, and keeps the title, date, link and plain text of each post. The output goes to
 * data/nafdac-alerts/, which is git-ignored: NAFDAC holds the rights, so the app shows only the title,
 * the facts it pulls out (batch numbers, NAFDAC numbers, state) and a link to the full notice.
 * Run with: npm run alerts:fetch
 */
import { mkdirSync, writeFileSync } from "node:fs";

const API = "https://nafdac.gov.ng/wp-json/wp/v2/posts";
const CATEGORY = 29; // "Recalls and Safety Alerts"
const PAGE = 100;
const PAUSE_MS = 2000;
const UA = "Mozilla/5.0 (compatible; TrueCheck-snapshot/1.0; one-time import)";

interface RawPost {
  id: number;
  date: string;
  link: string;
  title: { rendered: string };
  content: { rendered: string };
}

export interface NafdacAlertPost {
  postId: number;
  publishedAt: string;
  link: string;
  title: string;
  text: string;
}

const entities: Record<string, string> = { amp: "&", quot: '"', lt: "<", gt: ">", nbsp: " ", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', ndash: "–", mdash: "—", hellip: "…" };
const decode = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => entities[n.toLowerCase()] ?? m);
const plain = (html: string) =>
  decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<\/(p|td|th|tr|li|h\d)>/gi, "$& ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function page(n: number): Promise<{ posts: RawPost[]; totalPages: number }> {
  const url = `${API}?categories=${CATEGORY}&per_page=${PAGE}&page=${n}&_fields=id,date,link,title,content`;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(90_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { posts: (await res.json()) as RawPost[], totalPages: Number(res.headers.get("x-wp-totalpages") ?? "1") };
    } catch (err) {
      if (attempt >= 5) throw err;
      console.warn(`page ${n}: ${(err as Error).message}, retrying`);
      await sleep(PAUSE_MS * attempt * 2);
    }
  }
}

const posts: NafdacAlertPost[] = [];
let total = 1;
for (let n = 1; n <= total; n++) {
  const res = await page(n);
  total = res.totalPages;
  for (const p of res.posts) {
    posts.push({ postId: p.id, publishedAt: p.date, link: p.link, title: plain(p.title.rendered), text: plain(p.content.rendered) });
  }
  console.log(`page ${n}/${total}: ${posts.length} posts`);
  if (n < total) await sleep(PAUSE_MS);
}

const takenOn = new Date().toISOString().slice(0, 10);
mkdirSync("data/nafdac-alerts", { recursive: true });
const file = `data/nafdac-alerts/snapshot-${takenOn}.json`;
writeFileSync(
  file,
  JSON.stringify({ source: "NAFDAC public alerts", url: "https://nafdac.gov.ng/category/recalls-and-alerts/", takenOn, count: posts.length, posts }),
);
console.log(`Saved ${posts.length} alerts to ${file}`);
