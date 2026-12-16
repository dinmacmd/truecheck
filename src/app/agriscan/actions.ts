"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { AnalysisUnavailableError, MODEL } from "@/lib/ai/compare";
import { scanLeaf } from "@/lib/ai/agriscan";
import { getSessionUser } from "@/lib/auth";
import { isCrop } from "@/lib/domain/agriscan";
import { NIGERIAN_STATES } from "@/lib/data/nafdac-alerts";
import { checkFiles, filesFrom, sniff, uploadFiles } from "@/lib/storage";
import { adminClient, isSupabaseConfigured } from "@/lib/supabase/server";

export type ScanState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

/* Figma: C-D20 · AgriScan home and crop (69:2814), C-M30–C-M33 */
export async function submitScan(_prev: ScanState, form: FormData): Promise<ScanState> {
  if (!isSupabaseConfigured()) return { ok: false, message: "AgriScan can't save results on this copy of TrueCheck because it has no database." };
  const crop = form.get("crop");
  if (!isCrop(crop)) return { ok: false, message: "", errors: { crop: "Choose which crop it is" } };
  const files = filesFrom(form, "photos");
  if (!files.length) return { ok: false, message: "", errors: { photos: "Add at least one photo of the leaf" } };
  const problem = await checkFiles(files, { max: 3 });
  if (problem) return { ok: false, message: "", errors: { photos: problem } };

  let result;
  try {
    const photos = await Promise.all(
      files.map(async (f) => ({ mediaType: (await sniff(f)) as "image/jpeg" | "image/png" | "image/webp", data: Buffer.from(await f.arrayBuffer()).toString("base64") })),
    );
    result = await scanLeaf(crop, photos);
  } catch (err) {
    if (err instanceof AnalysisUnavailableError) return { ok: false, message: `We couldn't look at the photos just now. ${err.message}` };
    console.error("[submitScan]", err);
    return { ok: false, message: "We couldn't look at the photos just now. Please try again." };
  }

  // Photos are kept (privately) only for signed-in people, so they can send them to an expert and delete them later.
  const user = await getSessionUser();
  const id = crypto.randomUUID();
  let paths: string[] = [];
  if (user) {
    try {
      paths = await uploadFiles("agriscan-photos", `${user.id}/${id}`, files);
    } catch (err) {
      console.error("[submitScan upload]", err);
    }
  }
  const { error } = await adminClient().from("agriscans").insert({ id, user_id: user?.id ?? null, crop, photos: paths, result, model: MODEL });
  if (error) {
    console.error("[submitScan insert]", error.message);
    if (paths.length) await adminClient().storage.from("agriscan-photos").remove(paths);
    return { ok: false, message: "We couldn't save the result just now. Please try again." };
  }
  redirect(`/agriscan/${id}`);
}

/* Figma: C-D22 · Ask an expert (69:3186), C-M36, C-M37 */
export async function askExpert(_prev: ScanState, form: FormData): Promise<ScanState> {
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Your session ran out. Sign in again to send this." };
  const scanId = String(form.get("scan_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(scanId)) return { ok: false, message: "That scan wasn't found." };
  const { data: scan } = await adminClient().from("agriscans").select("id, user_id").eq("id", scanId).maybeSingle();
  if (!scan || scan.user_id !== user.id) return { ok: false, message: "That scan wasn't found." };

  const parsed = z
    .object({
      name: z.string().trim().min(1, "Tell us your name").max(80, "Keep it under 80 characters"),
      contact: z.string().trim().min(5, "Add a phone number, WhatsApp number or email").max(200, "That's too long"),
      state: z.union([z.literal(""), z.enum(NIGERIAN_STATES)]).transform((s) => s || null),
      message: z.string().trim().max(1000, "Keep it under 1,000 characters"),
    })
    .safeParse({ name: form.get("name"), contact: form.get("contact"), state: form.get("state") ?? "", message: form.get("message") ?? "" });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "", errors };
  }
  const { data, error } = await adminClient()
    .from("expert_requests")
    .insert({ scan_id: scanId, user_id: user.id, ...parsed.data })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: "We couldn't send that just now. Please try again." };
  redirect(`/agriscan/${scanId}/expert?sent=${data.id}`);
}
