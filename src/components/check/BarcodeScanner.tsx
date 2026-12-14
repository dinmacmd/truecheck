"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { InputField } from "@/components/ui/InputField";
import { loadImage } from "@/lib/photo/quality";

/* Figma: C-D06 · Barcode or QR (62:645) · left card (62:697). */

// BarcodeDetector is not in TypeScript's DOM lib yet.
interface DetectedBarcode { rawValue: string }
interface BarcodeDetectorLike { detect(source: ImageBitmapSource): Promise<DetectedBarcode[]> }
type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => BarcodeDetectorLike;

const getDetector = (): BarcodeDetectorCtor | null =>
  (globalThis as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector ?? null;

const noopSubscribe = () => () => {};

/** Bar widths and gaps of the Figma barcode illustration (62:714), in px. */
const BARS = [2, 1, 2, 1, 2, 1, 2, 2, 3, 2, 1, 3, 1, 3, 2, 3, 1, 2, 2, 1, 2, 1, 1, 2, 2, 3, 1, 2];
const BAR_X = [8, 12, 14, 18, 22, 26, 30, 33, 36, 40, 44, 46, 52, 55, 59, 63, 67, 71, 74, 77, 81, 85, 89, 93, 96, 100, 105, 107];

export function BarcodeScanner({ initialCode }: { initialCode: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [manual, setManual] = useState(initialCode);
  const [status, setStatus] = useState<string | null>(null);
  const supported = useSyncExternalStore(noopSubscribe, () => getDetector() !== null, () => true);

  const go = (code: string) => router.push(`/scan?code=${encodeURIComponent(code)}`, { scroll: false });

  async function handleFile(file: File | undefined) {
    const Detector = getDetector();
    if (!file || !Detector) return;
    setStatus("Reading the code…");
    try {
      const img = await loadImage(file);
      const found = await new Detector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "qr_code", "code_128"] }).detect(img);
      const value = found[0]?.rawValue;
      if (!value) {
        setStatus("We couldn't find a code in that photo. Get closer, keep it flat, or type the digits above.");
        return;
      }
      const digits = value.replace(/\D/g, "");
      if (digits.length >= 8 && digits.length <= 14) {
        setStatus(null);
        setManual(digits);
        go(digits);
      } else {
        setStatus(`That code (“${value.slice(0, 40)}”) isn't a product barcode. Type the digits under the barcode instead.`);
      }
    } catch {
      setStatus("Something went wrong reading the photo. Type the digits above instead.");
    }
  }

  const manualDigits = manual.replace(/\D/g, "");
  const manualError = manual && (manualDigits.length < 8 || manualDigits.length > 14) ? "Barcodes have 8 to 14 digits. Check you typed them all." : undefined;

  return (
    <form
      className="flex flex-col gap-[18px] rounded-3xl bg-bg-surface p-6 shadow-elevation-1 md:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        if (!manualError && manualDigits) go(manualDigits);
      }}
    >
      <InputField
        label="Barcode number"
        inputMode="numeric"
        autoComplete="off"
        placeholder="6 150000 012345"
        value={manual}
        onChange={(e) => setManual(e.target.value)}
        hint="8 to 14 digits. Usually printed under the bars."
        error={manualError}
        icon={<FigmaIcon name="barcode-18" size={18} />}
      />

      <p className="text-sm leading-5 font-medium text-text-tertiary">or</p>

      <div
        className="flex flex-wrap items-center gap-4 rounded-[18px] border-[1.5px] border-dashed border-border-strong bg-bg-subtle p-5"
        onDragOver={(e) => supported && e.preventDefault()}
        onDrop={(e) => {
          if (!supported) return;
          e.preventDefault();
          void handleFile(e.dataTransfer.files[0]);
        }}
      >
        <div className="relative h-16 w-[120px] shrink-0 overflow-hidden rounded-md bg-white" aria-hidden>
          {BARS.map((w, i) => (
            <span key={i} className="absolute top-2 h-12 bg-text-primary" style={{ left: BAR_X[i], width: w }} />
          ))}
        </div>
        <div className="flex min-w-40 flex-1 flex-col gap-1">
          <p className="text-sm leading-5 font-semibold text-text-primary">Upload a photo of the barcode or QR</p>
          <p className="text-xs leading-4 text-text-secondary">
            {supported ? "We read the code on your device." : "Your browser can't read codes from photos. Type the digits above instead."}
          </p>
        </div>
        <Button type="button" variant="secondary" disabled={!supported} onClick={() => inputRef.current?.click()} icon={<FigmaIcon name="upload" size={18} />}>
          Browse
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            void handleFile(file);
          }}
        />
      </div>

      {status && (
        <p role="status" className="rounded-[14px] bg-bg-subtle px-4 py-3 text-sm text-text-primary">
          {status}
        </p>
      )}

      <Button type="submit" size="lg" full disabled={!manualDigits || !!manualError} icon={<FigmaIcon name="search-20-white" size={20} />}>
        Look up code
      </Button>
    </form>
  );
}
