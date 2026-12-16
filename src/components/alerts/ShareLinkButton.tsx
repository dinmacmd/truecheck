"use client";

import { Share } from "lucide-react";
import { useState } from "react";

/** Shares a page of this site with the phone's share sheet, or copies the link where that isn't available. */
export function ShareLinkButton({ path, title, label = "Share" }: { path: string; title: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = new URL(path, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err) {
        if ((err as DOMException).name === "AbortError") return; // the person closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }
  return (
    <button type="button" onClick={share} className="inline-flex h-9 items-center gap-1.5 rounded-full px-2 text-sm leading-5 font-medium text-text-primary hover:text-brand-secondary">
      <Share size={15} aria-hidden />
      <span aria-live="polite">{copied ? "Link copied" : label}</span>
    </button>
  );
}
