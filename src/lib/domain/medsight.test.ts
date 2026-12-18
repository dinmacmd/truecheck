import assert from "node:assert/strict";
import { test } from "node:test";
import { decideMedsight, expiryState } from "./medsight.ts";

const today = new Date("2026-12-16T10:00:00Z");

test("expiry: end of the printed month counts as in date", () => {
  assert.equal(expiryState("2026-12", today).state, "soon");
  assert.equal(expiryState("2026-11", today).state, "expired");
  assert.equal(expiryState("2027-02", today).state, "soon"); // 2 months left
  assert.equal(expiryState("2027-03", today).state, "ok"); // 3 months left
  assert.equal(expiryState(null, today).state, "not_given");
  assert.equal(expiryState("2026-13", today).state, "invalid");
  assert.equal(expiryState("26-08", today).state, "invalid");
});

const reg = [{ productName: "Paracetamol 500 mg", status: "Active" }];

test("an alert naming the batch outranks everything", () => {
  const out = decideMedsight({ registryAvailable: true, registrations: reg, expiry: "ok", batch: "amx 2210", alerts: [{ kind: "recall", batchCodes: ["AMX2210"] }] });
  assert.equal(out, "batch_alert");
});

test("an alert for another batch is something to read, not a verdict", () => {
  const out = decideMedsight({ registryAvailable: true, registrations: reg, expiry: "ok", batch: "B1", alerts: [{ kind: "recall", batchCodes: ["B2"] }] });
  assert.equal(out, "alerts_to_read");
});

test("watchlist notices naming the batch don't count as a batch alert", () => {
  const out = decideMedsight({ registryAvailable: true, registrations: reg, expiry: "ok", batch: "B1", alerts: [{ kind: "watchlist", batchCodes: ["B1"] }] });
  assert.equal(out, "alerts_to_read");
});

test("expired beats registration status", () => {
  assert.equal(decideMedsight({ registryAvailable: true, registrations: [], expiry: "expired", batch: null, alerts: [] }), "expired");
});

test("no registration found, lookup down, lapsed, soon, fine", () => {
  assert.equal(decideMedsight({ registryAvailable: true, registrations: [], expiry: "ok", batch: null, alerts: [] }), "not_found");
  assert.equal(decideMedsight({ registryAvailable: false, registrations: [], expiry: "ok", batch: null, alerts: [] }), "lookup_unavailable");
  assert.equal(decideMedsight({ registryAvailable: true, registrations: [{ productName: "X", status: "Expired" }], expiry: "ok", batch: null, alerts: [] }), "registration_lapsed");
  assert.equal(decideMedsight({ registryAvailable: true, registrations: reg, expiry: "soon", batch: null, alerts: [] }), "expires_soon");
  assert.equal(decideMedsight({ registryAvailable: true, registrations: reg, expiry: "not_given", batch: null, alerts: [] }), "registered");
});

test("a number NAFDAC says is fake: warned, with or without a batch; a batch alert still comes first", () => {
  const fake = [{ kind: "falsified", batchCodes: ["BP5203"] }];
  const base = { registryAvailable: true, registrations: [], expiry: "not_given" as const, alerts: fake };
  assert.equal(decideMedsight({ ...base, batch: null, numberFalsified: true }), "number_falsified");
  assert.equal(decideMedsight({ ...base, batch: "X1", numberFalsified: true }), "number_falsified");
  assert.equal(decideMedsight({ ...base, batch: "BP5203", numberFalsified: true }), "batch_alert");
  // Without the flag nothing changes: an unknown number is still "not found".
  assert.equal(decideMedsight({ ...base, batch: null }), "not_found");
});
