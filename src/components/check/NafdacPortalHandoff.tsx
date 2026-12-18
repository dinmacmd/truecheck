"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";

/**
 * When a full NAFDAC number isn't in the Greenbook: send the shopper to NAFDAC's own portal to check it.
 * The portal's form is protected by reCAPTCHA, so TrueCheck never looks it up itself. The shopper copies
 * the number and pastes it there. This doesn't change any outcome.
 */

export const NAFDAC_PORTAL_URL = "https://registration.nafdac.gov.ng/#verify";

export function NafdacPortalHandoff({ nrn }: { nrn: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(nrn);
    } catch {
      // Older browsers: copy from a temporary field.
      const field = document.createElement("textarea");
      field.value = nrn;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2500);
  }

  return (
    <section aria-labelledby="nafdac-portal" className="flex flex-col gap-3 rounded-[20px] bg-bg-subtle p-5">
      <h2 id="nafdac-portal" className="text-base leading-6 font-semibold tracking-[-0.16px] text-text-primary">
        Check {nrn} on NAFDAC&apos;s portal
      </h2>
      <p className="text-sm leading-5 text-text-secondary">
        This number isn&apos;t in NAFDAC&apos;s medicines register. Food, drinks and cosmetics are listed on NAFDAC&apos;s own portal.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={buttonClasses({ variant: "secondary", size: "md" })}>
          {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
          {copied ? "Copied" : "Copy number"}
        </button>
        <a href={NAFDAC_PORTAL_URL} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "secondary", size: "md" })}>
          <ExternalLink size={16} aria-hidden />
          Check on NAFDAC&apos;s portal
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {copied ? `${nrn} copied` : ""}
      </p>
    </section>
  );
}
