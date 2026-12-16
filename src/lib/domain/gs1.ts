/**
 * GS1 barcode checks (GTIN-8, GTIN-12/UPC-A, GTIN-13/EAN-13, GTIN-14).
 *
 * Pure code with no imports, so it can run in the browser, on the server and under `node --test`.
 * A valid number only means the digits are well formed. It says nothing about whether the item is genuine,
 * and the prefix shows which GS1 office issued the number, not where the product was made.
 */

export type GtinFormat = "GTIN-8" | "GTIN-12" | "GTIN-13" | "GTIN-14";

export type PrefixKind =
  | "company" // issued to a company by a GS1 member organisation
  | "restricted" // in-store / variable-measure codes, never on branded goods
  | "coupon"
  | "book" // ISBN / ISMN
  | "serial" // ISSN
  | "gs1_global"; // GS1 Global Office ranges

export interface PrefixInfo {
  prefix: string;
  kind: PrefixKind;
  /** e.g. "GS1 Nigeria", "Restricted (in-store use)". */
  issuer: string;
}

export interface BarcodeAnalysis {
  digits: string;
  format: GtinFormat | null;
  checkDigitOk: boolean;
  prefix: PrefixInfo | null;
}

/** Verified by GS1 public lookup. Free, limited to 30 lookups a day, so the shopper opens it themselves. */
export const VERIFIED_BY_GS1_URL = "https://www.gs1.org/services/verified-by-gs1";

const FORMATS: Record<number, GtinFormat> = { 8: "GTIN-8", 12: "GTIN-12", 13: "GTIN-13", 14: "GTIN-14" };

/** Standard GS1 mod-10 check: weights 3,1,3,1… from the right, excluding the check digit. */
export function gtinCheckDigitOk(digits: string): boolean {
  if (!/^\d+$/.test(digits) || !FORMATS[digits.length]) return false;
  const body = digits.slice(0, -1);
  let sum = 0;
  for (let i = 0; i < body.length; i++) {
    const d = body.charCodeAt(body.length - 1 - i) - 48;
    sum += i % 2 === 0 ? d * 3 : d;
  }
  return (10 - (sum % 10)) % 10 === Number(digits.at(-1));
}

type Range = [from: number, to: number, kind: PrefixKind, issuer: string];

const country = (from: number, to: number, name: string): Range => [from, to, "company", `GS1 ${name}`];

/** GS1 company prefixes (first three digits of a GTIN-13). Source: GS1 prefix list. */
const RANGES: Range[] = [
  country(0, 19, "US"),
  [20, 29, "restricted", "Restricted (in-store use)"],
  country(30, 39, "US"),
  [40, 49, "restricted", "Restricted (in-store use)"],
  [50, 59, "coupon", "GS1 US coupons"],
  country(60, 139, "US"),
  [200, 299, "restricted", "Restricted (in-store use)"],
  country(300, 379, "France"),
  country(380, 380, "Bulgaria"),
  country(383, 383, "Slovenia"),
  country(385, 385, "Croatia"),
  country(387, 387, "Bosnia and Herzegovina"),
  country(389, 389, "Montenegro"),
  country(390, 390, "Kosovo"),
  country(400, 440, "Germany"),
  country(450, 459, "Japan"),
  country(460, 469, "Russia"),
  country(470, 470, "Kyrgyzstan"),
  country(471, 471, "Taiwan"),
  country(474, 474, "Estonia"),
  country(475, 475, "Latvia"),
  country(476, 476, "Azerbaijan"),
  country(477, 477, "Lithuania"),
  country(478, 478, "Uzbekistan"),
  country(479, 479, "Sri Lanka"),
  country(480, 480, "Philippines"),
  country(481, 481, "Belarus"),
  country(482, 482, "Ukraine"),
  country(483, 483, "Turkmenistan"),
  country(484, 484, "Moldova"),
  country(485, 485, "Armenia"),
  country(486, 486, "Georgia"),
  country(487, 487, "Kazakhstan"),
  country(488, 488, "Tajikistan"),
  country(489, 489, "Hong Kong"),
  country(490, 499, "Japan"),
  country(500, 509, "UK"),
  country(520, 521, "Greece"),
  country(528, 528, "Lebanon"),
  country(529, 529, "Cyprus"),
  country(530, 530, "Albania"),
  country(531, 531, "North Macedonia"),
  country(535, 535, "Malta"),
  country(539, 539, "Ireland"),
  country(540, 549, "Belgium and Luxembourg"),
  country(560, 560, "Portugal"),
  country(569, 569, "Iceland"),
  country(570, 579, "Denmark"),
  country(590, 590, "Poland"),
  country(594, 594, "Romania"),
  country(599, 599, "Hungary"),
  country(600, 601, "South Africa"),
  country(603, 603, "Ghana"),
  country(604, 604, "Senegal"),
  country(605, 605, "Uganda"),
  country(606, 606, "Angola"),
  country(607, 607, "Oman"),
  country(608, 608, "Bahrain"),
  country(609, 609, "Mauritius"),
  country(611, 611, "Morocco"),
  country(613, 613, "Algeria"),
  country(615, 615, "Nigeria"),
  country(616, 616, "Kenya"),
  country(617, 617, "Cameroon"),
  country(618, 618, "Côte d'Ivoire"),
  country(619, 619, "Tunisia"),
  country(620, 620, "Tanzania"),
  country(621, 621, "Syria"),
  country(622, 622, "Egypt"),
  country(623, 623, "Brunei"),
  country(624, 624, "Libya"),
  country(625, 625, "Jordan"),
  country(626, 626, "Iran"),
  country(627, 627, "Kuwait"),
  country(628, 628, "Saudi Arabia"),
  country(629, 629, "United Arab Emirates"),
  country(630, 630, "Qatar"),
  country(631, 631, "Namibia"),
  country(632, 632, "Rwanda"),
  country(640, 649, "Finland"),
  country(680, 681, "China"),
  country(690, 699, "China"),
  country(700, 709, "Norway"),
  country(729, 729, "Israel"),
  country(730, 739, "Sweden"),
  country(740, 740, "Guatemala"),
  country(741, 741, "El Salvador"),
  country(742, 742, "Honduras"),
  country(743, 743, "Nicaragua"),
  country(744, 744, "Costa Rica"),
  country(745, 745, "Panama"),
  country(746, 746, "Dominican Republic"),
  country(750, 750, "Mexico"),
  country(754, 755, "Canada"),
  country(759, 759, "Venezuela"),
  country(760, 769, "Switzerland"),
  country(770, 771, "Colombia"),
  country(773, 773, "Uruguay"),
  country(775, 775, "Peru"),
  country(777, 777, "Bolivia"),
  country(778, 779, "Argentina"),
  country(780, 780, "Chile"),
  country(784, 784, "Paraguay"),
  country(786, 786, "Ecuador"),
  country(789, 790, "Brazil"),
  country(800, 839, "Italy"),
  country(840, 849, "Spain"),
  country(850, 850, "Cuba"),
  country(858, 858, "Slovakia"),
  country(859, 859, "Czechia"),
  country(860, 860, "Serbia"),
  country(865, 865, "Mongolia"),
  country(867, 867, "North Korea"),
  country(868, 869, "Türkiye"),
  country(870, 879, "Netherlands"),
  country(880, 881, "South Korea"),
  country(883, 883, "Myanmar"),
  country(884, 884, "Cambodia"),
  country(885, 885, "Thailand"),
  country(888, 888, "Singapore"),
  country(890, 890, "India"),
  country(893, 893, "Vietnam"),
  country(894, 894, "Bangladesh"),
  country(896, 896, "Pakistan"),
  country(899, 899, "Indonesia"),
  country(900, 919, "Austria"),
  country(930, 939, "Australia"),
  country(940, 949, "New Zealand"),
  [950, 952, "gs1_global", "GS1 Global Office"],
  country(955, 955, "Malaysia"),
  country(958, 958, "Macau"),
  [960, 969, "gs1_global", "GS1 Global Office"],
  [977, 977, "serial", "ISSN (magazines and periodicals)"],
  [978, 979, "book", "ISBN (books) or ISMN (sheet music)"],
  [980, 980, "coupon", "Refund receipts"],
  [981, 984, "coupon", "Coupons"],
  [990, 999, "coupon", "Coupons"],
];

/** Looks up the three-digit GS1 prefix of a GTIN-13 (or GTIN-12/-14 converted to the same layout). */
export function gs1Prefix(gtin13: string): PrefixInfo | null {
  if (!/^\d{13}$/.test(gtin13)) return null;
  const prefix = gtin13.slice(0, 3);
  const n = Number(prefix);
  const hit = RANGES.find(([from, to]) => n >= from && n <= to);
  return hit ? { prefix, kind: hit[2], issuer: hit[3] } : null;
}

/** Cleans a scanned or read code and runs every check. */
export function analyseBarcode(raw: string): BarcodeAnalysis {
  const digits = raw.replace(/\D/g, "");
  const format = FORMATS[digits.length] ?? null;
  if (!format) return { digits, format: null, checkDigitOk: false, prefix: null };
  const checkDigitOk = gtinCheckDigitOk(digits);
  let prefix: PrefixInfo | null;
  if (format === "GTIN-8") {
    // GTIN-8 numbers starting 0 or 2 are restricted; the rest use the same three-digit prefixes.
    prefix = /^[02]/.test(digits)
      ? { prefix: digits.slice(0, 3), kind: "restricted", issuer: "Restricted (in-store use)" }
      : gs1Prefix(`${digits.slice(0, 3)}0000000000`);
    if (prefix) prefix = { ...prefix, prefix: digits.slice(0, 3) };
  } else if (format === "GTIN-12") {
    prefix = gs1Prefix(`0${digits}`);
  } else if (format === "GTIN-14") {
    prefix = gs1Prefix(digits.slice(1));
  } else {
    prefix = gs1Prefix(digits);
  }
  return { digits, format, checkDigitOk, prefix };
}
