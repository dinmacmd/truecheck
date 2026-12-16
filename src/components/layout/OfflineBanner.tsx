"use client";

import { WifiOff } from "lucide-react";
import { useOffline } from "next/offline";

/** Figma: C-D40 / C-M61 · Offline. Next retries the page or action by itself once the connection is back. */
export function OfflineBanner() {
  const offline = useOffline();
  if (!offline) return null;
  return (
    <div role="status" className="mx-auto mb-4 flex w-full max-w-[1280px] px-5 md:px-10">
      <p className="flex w-full items-start gap-3 rounded-[14px] bg-bg-inverse px-4 py-3 text-sm leading-5 text-white">
        <WifiOff size={18} aria-hidden className="mt-0.5 shrink-0 text-brand-accent" />
        <span>
          <span className="font-semibold">You&apos;re offline.</span> Keep this page open: we&apos;ll carry on when your connection is
          back. Photos you&apos;ve already taken stay on this phone.
        </span>
      </p>
    </div>
  );
}
