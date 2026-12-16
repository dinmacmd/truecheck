import "server-only";
import { adminClient } from "./supabase/server";

/** Private buckets (migration 0003). The server uploads with the secret key and hands out short-lived links. */
export type PrivateBucket = "report-photos" | "agriscan-photos" | "company-documents";

const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
const DOC_TYPES = { ...IMAGE_TYPES, "application/pdf": "pdf" } as const;

export const MAX_IMAGE_BYTES = 1_500_000; // photos are downscaled on the phone first (~200–400 KB)
export const MAX_DOC_BYTES = 3_000_000;

/** Files from a form field, ignoring the empty entry browsers send when nothing was chosen. */
export function filesFrom(form: FormData, name: string): File[] {
  return form.getAll(name).filter((v): v is File => v instanceof File && v.size > 0);
}

/** Checks type by the file's first bytes as well as its declared type, so a renamed file can't slip through. */
export async function sniff(file: File): Promise<string | null> {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return "application/pdf";
  return null;
}

export async function checkFiles(files: File[], opts: { max: number; documents?: boolean }): Promise<string | null> {
  if (files.length > opts.max) return `Add up to ${opts.max} files.`;
  const allowed: Record<string, string> = opts.documents ? DOC_TYPES : IMAGE_TYPES;
  const limit = opts.documents ? MAX_DOC_BYTES : MAX_IMAGE_BYTES;
  for (const f of files) {
    const type = await sniff(f);
    if (!type || !(type in allowed)) return opts.documents ? "Files must be PDF, JPG, PNG or WebP." : "Photos must be JPG, PNG or WebP.";
    if (f.size > limit) return `Each file must be under ${Math.round(limit / 1_000_000)} MB.`;
  }
  return null;
}

/** Uploads under `prefix/` and returns the storage paths. Removes what it uploaded if any upload fails. */
export async function uploadFiles(bucket: PrivateBucket, prefix: string, files: File[]): Promise<string[]> {
  const storage = adminClient().storage.from(bucket);
  const paths: string[] = [];
  try {
    for (const [i, f] of files.entries()) {
      const type = (await sniff(f))!;
      const ext = (DOC_TYPES as Record<string, string>)[type];
      const path = `${prefix}/${i + 1}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const { error } = await storage.upload(path, f, { contentType: type, upsert: false });
      if (error) throw new Error(error.message);
      paths.push(path);
    }
    return paths;
  } catch (err) {
    if (paths.length) await storage.remove(paths);
    throw err;
  }
}

/** Links that work for 10 minutes. Call only after checking the person may see these files. */
export async function signedUrls(bucket: PrivateBucket, paths: string[]): Promise<string[]> {
  if (!paths.length) return [];
  const { data } = await adminClient().storage.from(bucket).createSignedUrls(paths, 600);
  return (data ?? []).map((d) => d.signedUrl).filter((u): u is string => !!u);
}
