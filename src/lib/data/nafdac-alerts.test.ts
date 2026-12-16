import assert from "node:assert/strict";
import { test } from "node:test";
import {
  alertFromPost,
  alertKind,
  alertReference,
  extractBatchCodes,
  extractNrns,
  extractState,
  productHint,
} from "./nafdac-alerts.ts";

test("alert references are normalised however the title writes them", () => {
  assert.equal(alertReference("Public Alert No. 042/2026-Alert on the Seizure of X"), "Public Alert No. 042/2026");
  assert.equal(alertReference("Public Alert No:0020/2019 – Alert On Frozen Raspberries"), "Public Alert No. 020/2019");
  assert.equal(alertReference("Public Alert: 019/2022 – Recall of All Batches"), "Public Alert No. 019/2022");
  assert.equal(alertReference("Public Alert No.7/2025 – Falsified"), "Public Alert No. 007/2025");
  assert.equal(alertReference("Alert on Circulation of Fake Coartem Tablets"), null);
});

test("alert kind: the most specific word in the title wins", () => {
  assert.equal(alertKind("Alert on the Seizure of Suspected Substandard and Falsified BPPL Artemether"), "falsified");
  assert.equal(alertKind("Alert on Confirmed Counterfeit of Mabthera 500mg"), "counterfeit");
  assert.equal(alertKind("Alert on Circulation of Fake Coartem Tablets"), "counterfeit");
  assert.equal(alertKind("Recall of Eva Premium Table Water 75cl"), "recall");
  assert.equal(alertKind("NAFDAC Places Products on Watchlist Pending Investigation"), "watchlist");
  assert.equal(alertKind("Sale of Unregistered Menofix"), "unregistered");
  assert.equal(alertKind("Safety Alert On Molipaxin 100 Mg Capsules"), "other");
});

test("batch numbers are kept only when labelled, and dates are not batch numbers", () => {
  assert.deepEqual(extractBatchCodes("NAFDAC Registration Number 02-3457 (Fake) Batch Number BP5203 Manufacturing Date 10/2024"), ["BP5203"]);
  assert.deepEqual(extractBatchCodes("affected batches: Batch Nos: 7261973A, 7261974A and are"), ["7261973A", "7261974A"]);
  assert.deepEqual(extractBatchCodes("Lot No. 20220112 was destroyed"), []);
  assert.deepEqual(extractBatchCodes("the batch number is not stated"), []);
  assert.deepEqual(extractBatchCodes("Batch: 2024 only"), []);
});

test("NAFDAC numbers are read next to 'NAFDAC Reg', including ones the notice calls fake", () => {
  assert.deepEqual(extractNrns("NAFDAC Registration Number 02-3457 (Fake) Batch Number BP5203"), ["02-3457"]);
  assert.deepEqual(extractNrns("NAFDAC Reg. No.: A4-4724 Batch 230701"), ["A4-4724"]);
  assert.deepEqual(extractNrns("call 0800-162-3322 for help"), []);
});

test("state: Nigerian states, not Niger Republic or Nigeria", () => {
  assert.equal(extractState("intercepted at the Coordinated Wholesale Centre (CWC), Kano State"), "Kano");
  assert.equal(extractState("Niger Republic Imposes Import Ban on rice"), null);
  assert.equal(extractState("found in Nigeria"), null);
  assert.equal(extractState("seized in Minna, Niger State"), "Niger");
  assert.equal(extractState("pharmacies in Abuja and Lagos"), "FCT");
});

test("product hint drops the alert wording", () => {
  assert.equal(productHint("Public Alert No. 016/2026 – Alert on Confirmed Counterfeit of Mabthera 500mg/ 50ml in Nigeria"), "Mabthera 500mg/ 50ml in Nigeria");
  assert.equal(productHint("Public Alert No. 033/2025 – Alert on the Sale of Counterfeit Cialis Tablet 20mg in Nigeria"), "Cialis Tablet 20mg in Nigeria");
});

test("a post becomes an alert row with a Lagos-time date and a short excerpt", () => {
  const row = alertFromPost(
    {
      postId: 22021,
      publishedAt: "2026-08-19T08:17:03",
      link: "https://nafdac.gov.ng/x/",
      title: "Public Alert No. 042/2026-Alert on the Seizure of Suspected Substandard and Falsified BPPL Artemether/Lumefantrine 80mg/480mg",
      text: "NAFDAC is notifying the public. Kano State. NAFDAC Registration Number 02-3457 (Fake) Batch Number BP5203. " + "More text. ".repeat(60),
    },
    "2026-12-16",
  );
  assert.equal(row.external_id, "nafdac-22021");
  assert.equal(row.kind, "falsified");
  assert.equal(row.severity, "danger");
  assert.equal(row.published_at, "2026-08-19T07:17:03.000Z");
  assert.deepEqual(row.batch_codes, ["BP5203"]);
  assert.deepEqual(row.nrn_keys, ["023457"]);
  assert.equal(row.state, "Kano");
  assert.ok(row.body.length <= 330);
});
