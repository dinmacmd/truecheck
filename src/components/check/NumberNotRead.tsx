"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { SearchCombobox } from "@/components/search/SearchCombobox";

/**
 * Shown on a result when we couldn't read the NAFDAC number in the photos. Honest about it, and lets the
 * shopper type the number (with the same suggestions as search) or retake the photos. A typed number is
 * marked "number entered by you" in the result.
 */
export function NumberNotRead({ checkId }: { checkId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(nrn: string) {
    if (!nrn.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/checks/${checkId}/number`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nrn }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message ?? "Something went wrong. Try again.");
        return;
      }
      router.refresh();
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void send(String(new FormData(e.currentTarget).get("nrn") ?? ""));
  }

  return (
    <section aria-labelledby="number-not-read" className="flex flex-col gap-3 rounded-[24px] border-2 border-suspicious/40 bg-bg-surface p-5 shadow-elevation-1 md:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-suspicious-bg">
          <FigmaIcon name="alert-triangle-15" size={15} />
        </span>
        <div className="flex flex-col gap-1">
          <h2 id="number-not-read" className="text-base leading-6 tracking-[-0.16px] text-text-primary">
            We couldn&apos;t read the NAFDAC number in this photo
          </h2>
          <p className="text-sm leading-5 text-text-secondary">
            That doesn&apos;t mean the product isn&apos;t registered. Type the number printed on the pack (it looks like A4-1234 or 04-5678), or retake
            a closer photo of it.
          </p>
        </div>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <label htmlFor="typed-nrn" className="sr-only">
          NAFDAC number
        </label>
        <div className="relative min-w-0 flex-1">
          <SearchCombobox
            id="typed-nrn"
            name="nrn"
            placeholder="NAFDAC number, e.g. A4-1234"
            required
            className="h-11 w-full rounded-full border border-border-default bg-bg-surface px-4 text-sm leading-5 text-text-primary"
            onPick={(s) => void send(s.nrn)}
          />
        </div>
        <button type="submit" disabled={busy} className={buttonClasses({ variant: "primary" })}>
          {busy ? "Checking…" : "Check this number"}
        </button>
      </form>
      {error && (
        <p role="alert" className="text-xs leading-4 text-danger-fg">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/check/photos" className={buttonClasses({ variant: "secondary" })}>
          <FigmaIcon name="retake" size={16} />
          Retake photos
        </Link>
        <p className="text-xs leading-4 text-text-secondary">A number you type is marked &ldquo;number entered by you&rdquo; in the result.</p>
      </div>
    </section>
  );
}
