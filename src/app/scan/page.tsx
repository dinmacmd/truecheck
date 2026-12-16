import Link from "next/link";
import { Page, PageTitle } from "@/components/layout/AppShell";
import { BarcodeScanner } from "@/components/check/BarcodeScanner";
import { StartCheckButton } from "@/components/check/StartCheckButton";
import { buttonClasses } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { Notice } from "@/components/ui/Notice";
import { analyseBarcode, VERIFIED_BY_GS1_URL } from "@/lib/domain/gs1";

/* Figma: C-D06 · Barcode or QR (62:645, body 62:686). */

// Reads search params, so it renders per request.
export const instant = false;

export default async function ScanPage({ searchParams }: PageProps<"/scan">) {
  const { code: rawCode } = await searchParams;
  const code = typeof rawCode === "string" ? rawCode.replace(/\D/g, "").slice(0, 14) : "";
  const a = code.length >= 8 ? analyseBarcode(code) : null;
  const valid = !!a?.format && a.checkDigitOk;
  const special = a?.prefix && a.prefix.kind !== "company" && a.prefix.kind !== "gs1_global";

  return (
    <Page>
      <PageTitle back={{ href: "/check", label: "Start a check" }} title="Check a barcode">
        Photograph the barcode and we&apos;ll check its number. A barcode can&apos;t prove an item is genuine, so photos of the pack come next.
      </PageTitle>

      <div className="mt-6 flex flex-col items-start gap-5 lg:flex-row">
        <div className="w-full min-w-0 flex-1">
          <BarcodeScanner initialCode={code} />
        </div>

        <div className="flex w-full flex-col gap-4 lg:w-[420px] lg:shrink-0" aria-live="polite">
          {a && (
            <section className="flex flex-col gap-3 rounded-3xl bg-bg-surface p-6 shadow-elevation-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base leading-6 tracking-[-0.16px]">{valid ? "Valid barcode number" : "This number doesn't check out"}</h2>
                <span className="font-mono text-[13px] leading-[18px] font-medium text-text-primary">{a.digits}</span>
              </div>

              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm leading-5">
                <dt className="text-text-secondary">Format</dt>
                <dd className="font-medium text-text-primary">{a.format ?? "Not a product barcode length"}</dd>
                {a.format && (
                  <>
                    <dt className="text-text-secondary">Check digit</dt>
                    <dd className={`font-medium ${a.checkDigitOk ? "text-verified" : "text-suspicious"}`}>
                      {a.checkDigitOk ? "Correct" : "Doesn't fit the other digits"}
                    </dd>
                  </>
                )}
                {a.prefix && (
                  <>
                    <dt className="text-text-secondary">Issued through</dt>
                    <dd className="font-medium text-text-primary">{a.prefix.issuer}</dd>
                  </>
                )}
              </dl>

              {!a.format || !a.checkDigitOk ? (
                <Notice tone="warning" title="Check the number">
                  It may have been misread or mistyped. Every genuine barcode passes this check, so try another photo before drawing conclusions.
                </Notice>
              ) : special ? (
                <Notice tone="warning" title="Not a manufacturer's barcode">
                  This is {a.prefix?.kind === "restricted" ? "an in-store code" : `a ${a.prefix?.issuer} number`}. Branded products normally carry a GS1 barcode.
                </Notice>
              ) : (
                <>
                  <p className="text-xs leading-4 text-text-secondary">
                    The prefix shows which GS1 office issued the number, not where the product was made.
                  </p>
                  <Notice tone="inconclusive" title="A valid code is not proof">
                    Barcodes are easy to copy onto fake packs. Add photos so we can compare the item itself.
                  </Notice>
                  <div className="flex flex-wrap items-center gap-2">
                    <a href={VERIFIED_BY_GS1_URL} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "secondary" })}>
                      Look up the owner on Verified by GS1
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    <CopyButton value={a.digits} label="Copy number" />
                  </div>
                  <p className="text-xs leading-4 text-text-tertiary">Verified by GS1 is free for up to 30 lookups a day. Paste the number into its search.</p>
                </>
              )}

              <StartCheckButton productId={null} label="Add photos to this check" full />
            </section>
          )}

          <section className="flex flex-col gap-2.5 rounded-3xl bg-bg-subtle p-6">
            <div className="flex items-center gap-2">
              <FigmaIcon name="help-circle" size={18} />
              <h2 className="text-base leading-6 tracking-[-0.16px]">What a barcode can tell you</h2>
            </div>
            <p className="text-sm leading-5 text-text-secondary">
              Whether the number is well formed and which GS1 office issued it. It can&apos;t tell you if the item is genuine, because fakes copy real
              barcodes. For medicines, the NAFDAC number on the pack tells you more.
            </p>
            <Link href="/search" className="self-start text-sm leading-5 font-semibold text-text-brand hover:underline">
              Search the NAFDAC register
            </Link>
          </section>
        </div>
      </div>
    </Page>
  );
}
