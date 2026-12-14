"use client";

import { useState, useSyncExternalStore } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

const noopSubscribe = () => () => {};

export function ShareActions({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const canNativeShare = useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClasses({ variant: "primary", size: "lg", full: true })}
      >
        Share on WhatsApp
      </a>
      {canNativeShare && (
        <Button
          variant="secondary"
          size="lg"
          full
          icon={<Icon name="share" size={18} />}
          onClick={() => navigator.share({ title: "TrueCheck result", text, url }).catch(() => {})}
        >
          More sharing options
        </Button>
      )}
      <Button variant="secondary" size="lg" full onClick={copy} icon={<Icon name={copied ? "check" : "info"} size={18} />}>
        {copied ? "Copied" : "Copy link"}
      </Button>
      <p className="sr-only" aria-live="polite">{copied ? "Link copied" : ""}</p>
    </div>
  );
}
