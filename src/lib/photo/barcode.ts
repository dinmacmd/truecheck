/**
 * Reads a product barcode from a photo, on the shopper's device. Nothing is uploaded.
 * Uses the browser's BarcodeDetector where it exists (Chrome on Android and macOS, recent Safari),
 * otherwise zxing-wasm, whose decoder is served from /zxing/ (copied there by `npm install`).
 */

import { gtinCheckDigitOk } from "@/lib/domain/gs1";

// BarcodeDetector is not in TypeScript's DOM lib yet.
interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<{ rawValue: string }[]>;
}
type BarcodeDetectorCtor = (new (opts?: { formats?: string[] }) => BarcodeDetectorLike) & {
  getSupportedFormats?: () => Promise<string[]>;
};

const NATIVE_FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "itf", "code_128", "qr_code", "data_matrix"];

async function nativeDetect(blob: Blob): Promise<string[] | null> {
  const Detector = (globalThis as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  if (!Detector) return null;
  try {
    const supported = (await Detector.getSupportedFormats?.()) ?? NATIVE_FORMATS;
    const formats = NATIVE_FORMATS.filter((f) => supported.includes(f));
    if (!formats.length) return null;
    const bitmap = await createImageBitmap(blob);
    try {
      return (await new Detector({ formats }).detect(bitmap)).map((r) => r.rawValue);
    } finally {
      bitmap.close();
    }
  } catch {
    return null; // fall back to zxing
  }
}

let zxingReady = false;

async function zxingDetect(blob: Blob): Promise<string[]> {
  const { prepareZXingModule, readBarcodes } = await import("zxing-wasm/reader");
  if (!zxingReady) {
    prepareZXingModule({
      overrides: { locateFile: (file: string, prefix: string) => (file.endsWith(".wasm") ? `/zxing/${file}` : prefix + file) },
    });
    zxingReady = true;
  }
  const results = await readBarcodes(blob, {
    formats: ["EAN13", "EAN8", "UPCA", "UPCE", "ITF", "Code128", "DataBar", "QRCode", "DataMatrix"],
    tryHarder: true,
    maxNumberOfSymbols: 4,
  });
  return results.filter((r) => r.isValid).map((r) => r.text);
}

/** A GS1 product number (8 to 14 digits) found in decoded text, including GS1 Digital Link and (01) element strings. */
export function gtinFromText(text: string): string | null {
  const digitalLink = text.match(/\/01\/(\d{8,14})(?:[/?#]|$)/);
  if (digitalLink) return digitalLink[1];
  const elementString = text.match(/^(?:\(01\)|01)(\d{14})/);
  if (elementString) return elementString[1];
  const digits = text.replace(/\s/g, "");
  return /^\d{8,14}$/.test(digits) ? digits : null;
}

export interface DecodeResult {
  /** The product number, if one was found. */
  gtin: string | null;
  /** Everything decoded, for messages when no product number was found. */
  raw: string[];
}

export async function decodeBarcode(image: Blob): Promise<DecodeResult> {
  const pick = (raw: string[]) => raw.map(gtinFromText).find((g): g is string => g !== null) ?? null;
  const native = await nativeDetect(image);
  if (native) {
    const gtin = pick(native);
    if (gtin) return { gtin, raw: native };
  }
  // The native detector found nothing usable (or isn't there): zxing tries harder, rotations included.
  const raw = await zxingDetect(image).catch(() => [] as string[]);
  return { gtin: pick(raw), raw: [...(native ?? []), ...raw] };
}

/**
 * The product barcode in a photo, read on the device and passing the GS1 check digit, or null.
 * Give it the full-resolution original: thin bars are lost when a photo is made smaller.
 * Stops waiting after `timeoutMs` so a slow phone never holds up the check.
 */
export async function readProductBarcode(image: Blob, timeoutMs = 8000): Promise<string | null> {
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs));
  const read = decodeBarcode(image)
    .then((r) => (r.gtin && gtinCheckDigitOk(r.gtin) ? r.gtin : null))
    .catch(() => null);
  return Promise.race([read, timeout]);
}

/** For photos kept as data URLs in the check draft. */
export async function decodeBarcodeFromDataUrl(dataUrl: string): Promise<DecodeResult> {
  return decodeBarcode(await (await fetch(dataUrl)).blob());
}
