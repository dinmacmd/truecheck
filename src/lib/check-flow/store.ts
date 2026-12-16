"use client";

import { useSyncExternalStore } from "react";
import type { CaptureSlotId } from "@/lib/data/types";
import type { CropRect, PhotoQuality } from "@/lib/photo/quality";

/**
 * Check-in-progress state, kept in sessionStorage so a refresh (or the camera app
 * reloading the tab on low-memory phones) doesn't lose the photos.
 */
export interface CapturedPhoto {
  /** Downscaled JPEG data URL (original framing). */
  dataUrl: string;
  quality: PhotoQuality;
  /** User accepted a photo the browser flagged as blurry/dark. */
  acceptedAnyway: boolean;
  /** Centre-zoom crop factor (older drafts). Superseded by `crop`. */
  zoom: number;
  /** Crop rectangle chosen on the review screen (fractions of the photo). */
  crop?: CropRect;
}

export interface CheckDraft {
  productId: string | null;
  productLabel: string | null;
  batchCode: string;
  photos: Partial<Record<CaptureSlotId, CapturedPhoto>>;
  cameraPrimerSeen: boolean;
  /** The check these photos were last sent for. Reports about that check can reuse them. */
  lastCheckId?: string | null;
}

const KEY = "truecheck:draft:v1";
const EMPTY: CheckDraft = { productId: null, productLabel: null, batchCode: "", photos: {}, cameraPrimerSeen: false };

let current: CheckDraft = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) current = { ...EMPTY, ...JSON.parse(raw) };
  } catch {
    current = EMPTY;
  }
}

function emit() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage full (very large photos): keep going in memory.
  }
  listeners.forEach((l) => l());
}

export const draftStore = {
  get(): CheckDraft {
    load();
    return current;
  },
  update(patch: Partial<CheckDraft> | ((d: CheckDraft) => Partial<CheckDraft>)) {
    load();
    const p = typeof patch === "function" ? patch(current) : patch;
    current = { ...current, ...p };
    emit();
  },
  setPhoto(slot: CaptureSlotId, photo: CapturedPhoto | null) {
    draftStore.update((d) => {
      const photos = { ...d.photos };
      if (photo) photos[slot] = photo;
      else delete photos[slot];
      // Changed photos no longer match the check they were sent for.
      return { photos, lastCheckId: null };
    });
  },
  /** Start a fresh check, optionally for a known product. Keeps the primer flag. */
  reset(productId: string | null = null, productLabel: string | null = null) {
    load();
    current = { ...EMPTY, productId, productLabel, cameraPrimerSeen: current.cameraPrimerSeen };
    emit();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useDraft(): CheckDraft {
  return useSyncExternalStore(draftStore.subscribe, draftStore.get, () => EMPTY);
}
