"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

/**
 * "primer": shown once before the camera first opens, so the permission prompt isn't a surprise.
 * "blocked": help when the camera won't open (permission denied, in-app browser, etc.).
 */
export function CameraPrimer({ mode, onContinue, onClose }: { mode: "closed" | "primer" | "blocked"; onContinue: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (mode !== "closed" && !d.open) d.showModal();
    if (mode === "closed" && d.open) d.close();
  }, [mode]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="camera-dialog-title"
      className="m-auto w-[min(92vw,28rem)] rounded-card bg-bg-surface p-0 text-text-primary shadow-lift backdrop:bg-bg-inverse/60"
    >
      {mode === "blocked" ? (
        <div className="p-6">
          <span className="grid size-12 place-items-center rounded-full bg-suspicious-bg text-suspicious">
            <Icon name="camera" size={24} />
          </span>
          <h2 id="camera-dialog-title" className="mt-4 text-2xl">Camera not opening?</h2>
          <ul className="mt-3 space-y-3 text-sm leading-relaxed text-text-secondary">
            <li>
              <strong className="text-text-primary">Android (Chrome):</strong> tap the icon left of the web address, then Permissions, then allow Camera.
            </li>
            <li>
              <strong className="text-text-primary">iPhone (Safari):</strong> open Settings, then Safari, then Camera, and choose Allow.
            </li>
            <li>
              <strong className="text-text-primary">Opened from WhatsApp or Instagram?</strong> Use “Open in browser” from the menu. In-app browsers often block the camera.
            </li>
            <li>
              Still stuck? Take the photos with your normal camera app, then use <strong className="text-text-primary">Choose from gallery</strong> on each slot.
            </li>
          </ul>
          <div className="mt-6">
            <Button full onClick={onClose}>
              Got it
            </Button>
          </div>
        </div>
      ) : (
        <div className="p-6">
          <span className="grid size-12 place-items-center rounded-full bg-brand-tint text-brand-primary">
            <Icon name="camera" size={24} />
          </span>
          <h2 id="camera-dialog-title" className="mt-4 text-2xl">We&apos;ll open your camera</h2>
          <p className="mt-2 text-sm leading-relaxed text-text-secondary">
            Your phone may ask for permission. Photos are only used for this check and aren&apos;t stored.
          </p>
          <ul className="mt-4 space-y-2 text-sm text-text-secondary">
            <li className="flex gap-2"><Icon name="check" size={18} className="shrink-0 text-brand-secondary" /> Use daylight or a bright room</li>
            <li className="flex gap-2"><Icon name="check" size={18} className="shrink-0 text-brand-secondary" /> Fill the frame with the pack</li>
            <li className="flex gap-2"><Icon name="check" size={18} className="shrink-0 text-brand-secondary" /> Tap the screen to focus on printed text</li>
          </ul>
          <div className="mt-6 flex flex-col gap-2">
            <Button full onClick={onContinue} icon={<Icon name="camera" size={18} />}>
              Open camera
            </Button>
            <Button full variant="ghost" onClick={onClose}>
              Not now
            </Button>
          </div>
        </div>
      )}
    </dialog>
  );
}
