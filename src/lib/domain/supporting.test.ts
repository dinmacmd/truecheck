import assert from "node:assert/strict";
import { test } from "node:test";
import { extractNrn } from "../data/greenbook.ts";
import type { Registration } from "../data/types";
import { barcodeEvidence, registrationEvidence } from "./supporting.ts";

const snapshot = { source: "NAFDAC Greenbook" as const, takenOn: "2026-12-14" };
const reg = (over: Partial<Registration> = {}): Registration => ({
  nrn: "A4-100160",
  greenbookId: 2,
  productName: "AG Spironolactone",
  activeIngredient: "Spironolactone",
  category: "Drugs",
  form: "Tablet",
  route: "Oral",
  strength: "25 mg",
  description: null,
  packSize: null,
  holder: "AnnyGod Pharmaceutical Company Ltd",
  approvalDate: "2021-12-17",
  expiryDate: "2026-12-16",
  status: "Active",
  snapshot,
  ...over,
});

test("registration: same number, active, is a match with source and Greenbook link", () => {
  const e = registrationEvidence({ selected: reg(), read: "a4 100160", found: [reg()], snapshot });
  assert.equal(e.result, "match");
  assert.equal(e.source, "NAFDAC Greenbook, snapshot 14 Dec 2026");
  assert.match(e.link?.href ?? "", /greenbook\.nafdac\.gov\.ng\/products\/details\/2$/);
});

test("registration: number belongs to another holder's product is a mismatch", () => {
  const other = reg({ nrn: "B4-1180", greenbookId: 9, productName: "Other Drug", holder: "Someone Else Ltd" });
  assert.equal(registrationEvidence({ selected: reg(), read: "B4-1180", found: [other], snapshot }).result, "mismatch");
});

test("registration: another product from the same holder is only a conflict", () => {
  const sibling = reg({ nrn: "A4-100161", greenbookId: 3, strength: "50 mg" });
  assert.equal(registrationEvidence({ selected: reg(), read: "A4-100161", found: [sibling], snapshot }).result, "conflict");
});

test("registration: not in snapshot or not read never counts against the product", () => {
  assert.equal(registrationEvidence({ selected: reg(), read: "Z9-0001", found: [], snapshot }).result, "unavailable");
  assert.equal(registrationEvidence({ selected: null, read: null, found: [], snapshot }).result, "unavailable");
});

test("registration: a status that isn't in force is a conflict", () => {
  const e = registrationEvidence({ selected: null, read: "A4-100160", found: [reg({ status: "Expired" })], snapshot });
  assert.equal(e.result, "conflict");
  assert.equal(e.label, "Expired");
});

test("NAFDAC numbers are pulled out of printed text", () => {
  assert.equal(extractNrn("NAFDAC Reg. No.: A4-100160"), "A4-100160");
  assert.equal(extractNrn("NAFDAC NO 04-1234"), "04-1234");
  assert.equal(extractNrn("no number here"), null);
});

test("barcode: valid number links to Verified by GS1 and names the issuing office", () => {
  const e = barcodeEvidence({ digits: "6150000100010", readOnDevice: true });
  assert.equal(e.result, "match");
  assert.match(e.detail, /GS1 Nigeria/);
  assert.match(e.link?.href ?? "", /verified-by-gs1/);
});

test("barcode: bad check digit, in-store and missing codes", () => {
  assert.equal(barcodeEvidence({ digits: "6150000100017", readOnDevice: false }).result, "conflict");
  assert.equal(barcodeEvidence({ digits: "2001234567893", readOnDevice: true }).label, "In-store code");
  assert.equal(barcodeEvidence({ digits: null, readOnDevice: false }).result, "unavailable");
});

test("Greenbook name markers are cleaned for display", async () => {
  const { cleanProductName, isDuplicateRecord } = await import("../data/greenbook.ts");
  assert.equal(cleanProductName("Apitol Caplets_"), "Apitol Caplets");
  assert.equal(cleanProductName("ALBEMOL SYRUP $2"), "ALBEMOL SYRUP");
  assert.equal(cleanProductName("Paracetamol Injection 300 mg/2 mL_"), "Paracetamol Injection 300 mg/2 mL");
  assert.equal(isDuplicateRecord("Hanmal Dispersible Tablet (duplicate)"), true);
});
