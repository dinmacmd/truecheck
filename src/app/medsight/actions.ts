"use server";

import { redirect } from "next/navigation";
import { AnalysisUnavailableError } from "@/lib/ai/compare";
import { readMedicinePack } from "@/lib/ai/medsight";
import { checkFiles, filesFrom, sniff } from "@/lib/storage";

export type PackState = { ok: boolean; message: string } | null;

/** Figma: C-M23 · Scan medicine pack. Photos are read and discarded; nothing is stored. */
export async function readPack(_prev: PackState, form: FormData): Promise<PackState> {
  const files = filesFrom(form, "photos");
  if (!files.length) return { ok: false, message: "Add a photo of the pack first." };
  const problem = await checkFiles(files, { max: 3 });
  if (problem) return { ok: false, message: problem };
  let reading;
  try {
    const photos = await Promise.all(
      files.map(async (f) => ({ mediaType: (await sniff(f)) as "image/jpeg" | "image/png" | "image/webp", data: Buffer.from(await f.arrayBuffer()).toString("base64") })),
    );
    reading = await readMedicinePack(photos);
  } catch (err) {
    if (err instanceof AnalysisUnavailableError) return { ok: false, message: `We couldn't read the photo just now: ${err.message} You can type the details instead.` };
    console.error("[readPack]", err);
    return { ok: false, message: "We couldn't read the photo just now. You can type the details instead." };
  }
  const q = new URLSearchParams({ read: "1" });
  const unclear: string[] = [];
  for (const [field, key] of [
    ["nafdac_number", "nrn"],
    ["batch", "batch"],
    ["expiry", "expiry"],
    ["product_name", "name"],
  ] as const) {
    const f = reading[field];
    const value = f.value?.trim().slice(0, 80);
    if (value) q.set(key, value);
    if (!value || !f.clear) unclear.push(key);
  }
  if (unclear.length) q.set("check", unclear.join(","));
  redirect(`/medsight/confirm?${q}`);
}
