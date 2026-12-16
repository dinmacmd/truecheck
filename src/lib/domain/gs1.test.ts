import assert from "node:assert/strict";
import { test } from "node:test";
import { analyseBarcode, gtinCheckDigitOk } from "./gs1.ts";

test("valid check digits for each GTIN length", () => {
  for (const code of ["4006381333931", "5901234123457", "9780306406157", "036000291452", "96385074", "00012345600012"]) {
    assert.equal(gtinCheckDigitOk(code), true, code);
  }
});

test("a single wrong digit fails the check", () => {
  assert.equal(gtinCheckDigitOk("4006381333932"), false);
  assert.equal(gtinCheckDigitOk("5901234123447"), false);
});

test("non-GTIN lengths and non-digits are rejected", () => {
  assert.equal(gtinCheckDigitOk("12345"), false);
  assert.equal(gtinCheckDigitOk("40063813339a1"), false);
  assert.equal(analyseBarcode("123").format, null);
});

test("Nigerian prefix 615 is reported as the issuing office, with spaces ignored", () => {
  const a = analyseBarcode("6 150000 100017");
  assert.equal(a.format, "GTIN-13");
  assert.equal(a.prefix?.issuer, "GS1 Nigeria");
  assert.equal(a.prefix?.kind, "company");
});

test("special ranges are recognised", () => {
  assert.equal(analyseBarcode("9780306406157").prefix?.kind, "book");
  assert.equal(analyseBarcode("2001234567893").prefix?.kind, "restricted");
  assert.equal(analyseBarcode("036000291452").prefix?.issuer, "GS1 US");
  assert.equal(analyseBarcode("00012345600012").prefix?.issuer, "GS1 US");
  assert.equal(analyseBarcode("96385074").prefix?.kind, "gs1_global");
  assert.equal(analyseBarcode("02345673").prefix?.kind, "restricted");
});
