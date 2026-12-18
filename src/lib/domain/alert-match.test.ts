import { test } from "node:test";
import assert from "node:assert/strict";
import { alertNameNeedle, alertNamesProduct, matchAlerts, saysNumberIsFake, type AlertForMatch } from "./alert-match.ts";

// The two real alerts used in the demo (bodies shortened).
const fakeNumberAlert: AlertForMatch = {
  kind: "falsified",
  title: "Public Alert No. 042/2026-Alert on the Seizure of Suspected Substandard and Falsified BPPL Artemether/Lumefantrine 80mg/480mg",
  body: "Verification conducted by NAFDAC confirmed that the NAFDAC Registration Number 02-3457 displayed on the product is fake and does not exist in the Agency's registration database.",
  batchCodes: ["BP5203"],
  nrnKeys: ["023457"],
  productNames: ["BPPL Artemether/Lumefantrine 80mg/480mg"],
};
const substandardBatch: AlertForMatch = {
  kind: "substandard",
  title: "Updated Public Alert No. 030A/2025 – Sale of Confirmed Substandard ARTEMETRIN DS Tablets",
  body: "The ARTEMETRIN DS (Artemether/Lumefantrine) tablet (80mg/480mg) is registered product labelled as manufactured by A.C.",
  batchCodes: ["Q011G"],
  nrnKeys: ["A43164"],
  productNames: [],
};

test("strong match: a serious alert names the pack's number and batch", () => {
  const m = matchAlerts({ numbers: ["A4-3164"], batch: "q011g", productName: "Artemetrin DS Tablet", notInRegister: [], alerts: [substandardBatch] });
  assert.deepEqual(m.strong, [substandardBatch]);
  assert.equal(m.falsifiedNumber.length, 0);
  assert.equal(m.toCompare.length, 0);
});

test("same number, different batch: compare with the alert, no strong match", () => {
  const m = matchAlerts({ numbers: ["A4-3164"], batch: "X1234", productName: "Artemetrin DS Tablet", notInRegister: [], alerts: [substandardBatch] });
  assert.equal(m.strong.length, 0);
  assert.deepEqual(m.toCompare, [substandardBatch]);
});

test("batch alone, without the number, is never a strong match", () => {
  const m = matchAlerts({ numbers: ["A4-9999"], batch: "Q011G", productName: "Something Else", notInRegister: [], alerts: [substandardBatch] });
  assert.deepEqual(m, { strong: [], falsifiedNumber: [], toCompare: [] });
});

test("watchlist and other notices never make a strong match", () => {
  const watch = { ...substandardBatch, kind: "watchlist" };
  const m = matchAlerts({ numbers: ["A4-3164"], batch: "Q011G", productName: null, notInRegister: [], alerts: [watch] });
  assert.equal(m.strong.length, 0);
  assert.deepEqual(m.toCompare, [watch]);
});

test("falsified number: 02-3457 is flagged with or without a batch", () => {
  for (const batch of [null, "ZZZ999"]) {
    const m = matchAlerts({ numbers: ["02-3457"], batch, productName: null, notInRegister: ["02-3457"], alerts: [fakeNumberAlert] });
    assert.deepEqual(m.falsifiedNumber, [fakeNumberAlert], String(batch));
  }
  // With the alert's batch it's a strong match as well; either way the result is the same.
  const both = matchAlerts({ numbers: ["02-3457"], batch: "BP5203", productName: null, notInRegister: ["02-3457"], alerts: [fakeNumberAlert] });
  assert.deepEqual(both.strong, [fakeNumberAlert]);
});

test("falsified number from the alert text, even when the register lookup failed", () => {
  const m = matchAlerts({ numbers: ["023457"], batch: null, productName: null, notInRegister: [], alerts: [fakeNumberAlert] });
  assert.deepEqual(m.falsifiedNumber, [fakeNumberAlert]);
});

test("a falsified batch of a registered product doesn't flag every pack with its number", () => {
  const falsifiedBatch: AlertForMatch = {
    ...substandardBatch,
    kind: "falsified",
    body: "NAFDAC is notifying the public of a falsified batch of Artemetrin DS. The NAFDAC Registration Number on the falsified product is A4-3164.",
  };
  const m = matchAlerts({ numbers: ["A4-3164"], batch: "OTHER1", productName: null, notInRegister: [], alerts: [falsifiedBatch] });
  assert.equal(m.falsifiedNumber.length, 0);
  assert.deepEqual(m.toCompare, [falsifiedBatch]);
});

test("the text rule is only trusted for alerts about a single number", () => {
  const many = { ...fakeNumberAlert, nrnKeys: ["023457", "A41234"] };
  const m = matchAlerts({ numbers: ["A4-1234"], batch: null, productName: null, notInRegister: [], alerts: [many] });
  assert.equal(m.falsifiedNumber.length, 0);
});

test("saysNumberIsFake reads NAFDAC's wording", () => {
  const says = (body: string) => saysNumberIsFake({ title: "", body });
  assert.ok(says("NAFDAC Registration Number 02-3457 displayed on the product is fake"));
  assert.ok(says("NAFDAC Registration Number 02-3457 (Fake) Batch Number BP5203"));
  assert.ok(says("the NAFDAC Registration Number B4-8704 does not exist"));
  assert.ok(says("The registration number (NAFDAC Registration Number) is falsified"));
  assert.ok(says("NAFDAC Registration Number A4-1234 belongs to another product"));
  assert.ok(!says("The NAFDAC Registration Number on the falsified product is A4-1234"));
  assert.ok(!says("NAFDAC is alerting the public about a falsified product. Registration number A4-1234."));
});

test("name-only match: the alert names a product with this name", () => {
  const m = matchAlerts({ numbers: [], batch: "Q011G", productName: "Artemetrin DS Tablet 80/480mg", notInRegister: [], alerts: [substandardBatch] });
  assert.equal(m.strong.length, 0);
  assert.deepEqual(m.toCompare, [substandardBatch]);
});

test("name needles: whole words only, never too short", () => {
  assert.equal(alertNameNeedle("Artemetrin DS Tablet 80/480mg"), "artemetrin ds");
  assert.equal(alertNameNeedle("Paracetamol 500mg Tablets"), "paracetamol");
  assert.equal(alertNameNeedle("Ebu 400 Tablets"), null);
  assert.ok(!alertNamesProduct({ title: "Alert on falsified Coartemether", productNames: [] }, "coartem"));
  assert.ok(alertNamesProduct({ title: "Alert on falsified Coartem 20/120", productNames: [] }, "coartem"));
});

test("'not in the register' applies to the number the alert names, not to every number on the pack", () => {
  const aboutRegistered = { ...fakeNumberAlert, body: "A falsified batch.", nrnKeys: ["A43164"] };
  // The pack's printed number 02-3457 wasn't found, but the alert is about A4-3164, which is registered.
  const m = matchAlerts({ numbers: ["02-3457", "A4-3164"], batch: null, productName: null, notInRegister: ["02-3457"], alerts: [aboutRegistered] });
  assert.equal(m.falsifiedNumber.length, 0);
  assert.deepEqual(m.toCompare, [aboutRegistered]);
});
