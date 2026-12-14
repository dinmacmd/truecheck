"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { InputField } from "@/components/ui/InputField";
import { loadImage } from "@/lib/photo/quality";

// BarcodeDetector is not in TypeScript's DOM lib yet.
interface DetectedBarcode { rawValue: string }
interface BarcodeDetectorLike { detect(source: ImageBitmapSource): Promise<DetectedBarcode[]> }
type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => BarcodeDetectorLike;

const getDetector = (): BarcodeDetectorCtor | null =>
  (globalThis as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector ?? null;

const noopSubscribe = () => () => {};

export function BarcodeScanner({ initialCode }: { initialCode: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [manual, setManual] = useState(initialCode);
  const [status, setStatus] = useState<string | null>(null);
  const supported = useSyncExternalStore(noopSubscribe, () => getDetector() !== null, () => true);

  const go = (code: string) => router.push(`/scan?code=${encodeURIComponent(code)}`);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    const Detector = getDetector();
    if (!file || !Detector) return;
    setStatus("Reading barcode…");
    try {
      const img = await loadImage(file);
      const found = await new Detector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "qr_code", "code_128"] }).detect(img);
      const value = found[0]?.rawValue;
      if (!value) {
        setStatus("We couldn't find a barcode in that photo. Get closer, keep it flat, or type the digits below.");
        return;
      }
      const digits = value.replace(/\D/g, "");
      if (digits.length >= 8) {
        setStatus(null);
        go(digits);
      } else {
        setStatus(`That code (“${value.slice(0, 40)}”) isn't a product barcode. Type the digits under the barcode instead.`);
      }
    } catch {
      setStatus("Something went wrong reading the photo. Type the digits below instead.");
    }
  }

  const manualDigits = manual.replace(/\D/g, "");
  const manualError = manual && (manualDigits.length < 8 || manualDigits.length > 14) ? "Barcodes have 8 to 14 digits." : undefined;

  return (
    <div className="space-y-4">
      <div className="rounded-card bg-bg-inverse p-6 text-white shadow-lift">
        <div className="mx-auto grid aspect-[3/2] max-w-sm place-items-center rounded-card-sm border-2 border-dashed border-brand-accent/60">
          <Icon name="barcode" size={56} className="text-brand-accent" />
        </div>
        {supported ? (
          <div className="mt-5 text-center">
            <Button variant="accent" size="lg" onClick={() => inputRef.current?.click()} icon={<Icon name="camera" size={20} />}>
              Photograph the barcode
            </Button>
            <p className="mt-3 text-sm text-white/70">Hold the phone flat, about a hand&apos;s length away.</p>
          </div>
        ) : (
          <p className="mt-5 text-center text-sm text-white/80">
            Your browser can&apos;t read barcodes from photos. Type the digits under the barcode instead.
          </p>
        )}
        {status && (
          <p role="status" className="mt-4 rounded-card-sm bg-white/10 p-3 text-center text-sm">
            {status}
          </p>
        )}
        <input ref={inputRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={handleFile} />
      </div>

      <form
        className="flex items-start gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!manualError && manualDigits) go(manualDigits);
        }}
      >
        <InputField
          className="flex-1"
          label="Or type the barcode digits"
          inputMode="numeric"
          placeholder="e.g. 6150000200014"
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          error={manualError}
        />
        <Button type="submit" size="md" className="mt-6 h-12" disabled={!manualDigits || !!manualError}>
          Look up
        </Button>
      </form>
    </div>
  );
}
