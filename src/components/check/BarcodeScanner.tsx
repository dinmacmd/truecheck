"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { InputField } from "@/components/ui/InputField";
import { decodeBarcode } from "@/lib/photo/barcode";

/* Figma: C-D06 · Barcode or QR (62:645) · left card (62:697). Reading from a photo comes first: typing is optional. */

/** Bar widths and positions of the Figma barcode illustration (62:714), in px. */
const BARS = [2, 1, 2, 1, 2, 1, 2, 2, 3, 2, 1, 3, 1, 3, 2, 3, 1, 2, 2, 1, 2, 1, 1, 2, 2, 3, 1, 2];
const BAR_X = [8, 12, 14, 18, 22, 26, 30, 33, 36, 40, 44, 46, 52, 55, 59, 63, 67, 71, 74, 77, 81, 85, 89, 93, 96, 100, 105, 107];

export function BarcodeScanner({ initialCode }: { initialCode: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [manual, setManual] = useState(initialCode);
  const [status, setStatus] = useState<string | null>(null);
  const [reading, setReading] = useState(false);

  const go = (code: string) => router.push(`/scan?code=${encodeURIComponent(code)}`, { scroll: false });

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setReading(true);
    setStatus("Reading the code on your device…");
    try {
      const { gtin, raw } = await decodeBarcode(file);
      if (gtin) {
        setStatus(null);
        setManual(gtin);
        go(gtin);
      } else if (raw.length) {
        setStatus(`That code (“${raw[0].slice(0, 40)}”) isn't a product barcode. Try the barcode with numbers under it.`);
      } else {
        setStatus("We couldn't find a barcode in that photo. Get closer, keep the barcode flat and in focus, and try again.");
      }
    } catch {
      setStatus("Something went wrong reading the photo. Try another photo.");
    } finally {
      setReading(false);
    }
  }

  const manualDigits = manual.replace(/\D/g, "");
  const manualError = manual && (manualDigits.length < 8 || manualDigits.length > 14) ? "Barcodes have 8 to 14 digits. Check you typed them all." : undefined;

  return (
    <div className="flex flex-col gap-[18px] rounded-3xl bg-bg-surface p-6 shadow-elevation-1 md:p-7">
      <div
        className="flex flex-wrap items-center gap-4 rounded-[18px] border-[1.5px] border-dashed border-border-strong bg-bg-subtle p-5"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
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
          <p className="text-sm leading-5 font-semibold text-text-primary">Photograph or upload the barcode</p>
          <p className="text-xs leading-4 text-text-secondary">We read the code on your device. Nothing is uploaded.</p>
        </div>
        <Button type="button" variant="secondary" disabled={reading} onClick={() => inputRef.current?.click()} icon={<FigmaIcon name="upload" size={18} />}>
          {reading ? "Reading…" : "Browse"}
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

      <p className="text-sm leading-5 font-medium text-text-tertiary">or, if the photo won&apos;t read</p>

      <form
        className="flex flex-col gap-[18px]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!manualError && manualDigits) go(manualDigits);
        }}
      >
        <InputField
          label="Type the barcode number (optional)"
          inputMode="numeric"
          autoComplete="off"
          placeholder="6 150000 012345"
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          hint="8 to 14 digits, printed under the bars."
          error={manualError}
          icon={<FigmaIcon name="barcode-18" size={18} />}
        />
        <Button type="submit" variant="secondary" size="lg" full disabled={!manualDigits || !!manualError} icon={<FigmaIcon name="search-18" size={18} />}>
          Check this number
        </Button>
      </form>
    </div>
  );
}
