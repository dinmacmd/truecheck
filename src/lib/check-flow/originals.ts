"use client";

/**
 * Full-resolution originals of the photos in the current check, kept in memory only. Session storage holds
 * just the downscaled copies (it's limited to about 5 MB), so after a page reload we fall back to those.
 * Small print and barcodes are read from these originals.
 */
const originals = new Map<string, Blob>();

export const originalPhotos = {
  /** Keep this photo's original and return its id. Keeps only the newest few, to spare phone memory. */
  add(blob: Blob): string {
    const id = crypto.randomUUID();
    originals.set(id, blob);
    while (originals.size > 8) originals.delete(originals.keys().next().value!);
    return id;
  },
  get(id: string | null | undefined): Blob | null {
    return id ? (originals.get(id) ?? null) : null;
  },
};
