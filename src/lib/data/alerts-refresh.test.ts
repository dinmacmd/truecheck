import assert from "node:assert/strict";
import { test } from "node:test";
import { cronAuthorized, htmlToText, refreshNafdacAlerts, type RefreshDeps } from "./alerts-refresh.ts";
import type { AlertRow } from "./nafdac-alerts.ts";

const POST = {
  id: 9001,
  date: "2026-12-17T09:00:00",
  link: "https://nafdac.gov.ng/public-alert-no-044-2026/",
  title: { rendered: "Public Alert No. 044/2026 &#8211; Alert on Falsified Test Tablets" },
  content: { rendered: "<p>NAFDAC Reg. No.: A4-4724 Batch No: BP5203</p>" },
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** A fake database keyed on external_id, like the alerts table's unique constraint. */
function fakeDb() {
  const stored = new Map<string, AlertRow>();
  return {
    stored,
    insertMissing: async (rows: AlertRow[]) => {
      let added = 0;
      for (const r of rows) {
        if (!stored.has(r.external_id)) {
          stored.set(r.external_id, r);
          added++;
        }
      }
      return added;
    },
  };
}

const deps = (fetchImpl: typeof fetch, db = fakeDb()): RefreshDeps & { db: ReturnType<typeof fakeDb> } => ({
  fetch: fetchImpl,
  insertMissing: db.insertMissing,
  today: () => "2026-12-18",
  db,
});

test("site down: skipped, nothing written", async () => {
  const d = deps(async () => {
    throw new TypeError("fetch failed");
  });
  const r = await refreshNafdacAlerts(d);
  assert.equal(r.status, "skipped");
  assert.equal(d.db.stored.size, 0);
});

test("error status, empty list or an HTML page instead of JSON: skipped, nothing written", async () => {
  for (const res of [
    () => json({ code: "internal_server_error" }, 500),
    () => json([]),
    () => json({ not: "a list" }),
    () => json([{ id: 1 }]), // malformed post
    () => new Response("<html>Maintenance</html>", { status: 200, headers: { "content-type": "text/html" } }),
  ]) {
    const d = deps(async () => res());
    const r = await refreshNafdacAlerts(d);
    assert.equal(r.status, "skipped");
    assert.equal(d.db.stored.size, 0);
  }
});

test("new posts are added with the facts pulled out", async () => {
  const d = deps(async () => json([POST]));
  const r = await refreshNafdacAlerts(d);
  assert.deepEqual(r, { status: "ok", fetched: 1, added: 1 });
  const row = d.db.stored.get("nafdac-9001")!;
  assert.equal(row.title, "Public Alert No. 044/2026 – Alert on Falsified Test Tablets");
  assert.deepEqual(row.nrn_keys, ["A44724"]);
  assert.ok(row.batch_codes.includes("BP5203"));
});

test("safe to run repeatedly: a second run adds nothing and changes nothing", async () => {
  const db = fakeDb();
  const first = await refreshNafdacAlerts(deps(async () => json([POST]), db));
  const before = JSON.stringify([...db.stored]);
  const second = await refreshNafdacAlerts(deps(async () => json([POST]), db));
  assert.deepEqual(first, { status: "ok", fetched: 1, added: 1 });
  assert.deepEqual(second, { status: "ok", fetched: 1, added: 0 });
  assert.equal(JSON.stringify([...db.stored]), before);
});

test("a database error is not swallowed (the route reports it)", async () => {
  await assert.rejects(
    refreshNafdacAlerts({
      fetch: async () => json([POST]),
      today: () => "2026-12-18",
      insertMissing: async () => {
        throw new Error("alerts insert failed: connection reset");
      },
    }),
    /connection reset/,
  );
});

test("cron requests need the configured secret", () => {
  const secret = "s3cret-value-long-enough";
  assert.equal(cronAuthorized(`Bearer ${secret}`, secret), true);
  assert.equal(cronAuthorized("Bearer wrong-value-long-enough", secret), false);
  assert.equal(cronAuthorized(null, secret), false);
  // No secret configured (or a weak one): nobody gets in.
  assert.equal(cronAuthorized("Bearer ", undefined), false);
  assert.equal(cronAuthorized("Bearer short", "short"), false);
});

test("HTML is turned into plain text like the snapshot script does", () => {
  assert.equal(htmlToText("<p>Batch&nbsp;No:</p><p>BP5203 &amp; BP5204</p>"), "Batch No: BP5203 & BP5204");
});
