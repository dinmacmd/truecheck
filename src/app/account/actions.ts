"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSessionUser, safeNext } from "@/lib/auth";
import { NIGERIAN_STATES } from "@/lib/data/nafdac-alerts";
import { adminClient, userClient } from "@/lib/supabase/server";

export type SettingsState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

const State = z.union([z.literal(""), z.enum(NIGERIAN_STATES)]).transform((s) => s || null);
const on = (form: FormData, name: string) => form.get(name) === "on";

async function signedIn() {
  const user = await getSessionUser();
  if (!user) redirect("/session-expired?next=/account");
  return user;
}

/** Writes only the preference columns the database lets people change (column grants + RLS). */
async function saveProfile(userId: string, values: Record<string, unknown>): Promise<SettingsState> {
  const { error } = await (await userClient()).from("profiles").update(values).eq("id", userId);
  if (error) return { ok: false, message: "We couldn't save that just now. Please try again." };
  refresh();
  return { ok: true, message: "Saved." };
}

/* Onboarding (Figma C-D35, C-D38) ----------------------------------------- */

export async function completeOnboarding(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const user = await signedIn();
  const interests = z
    .array(z.enum(["products", "medicines", "crops"]))
    .catch([])
    .parse(form.getAll("interests"));
  const state = State.safeParse(form.get("state") ?? "");
  if (!state.success) return { ok: false, message: "", errors: { state: "Choose a state from the list" } };
  const saved = await saveProfile(user.id, {
    interests,
    state: state.data,
    notify_alerts: on(form, "notify_alerts"),
    onboarded_at: new Date().toISOString(),
  });
  if (!saved?.ok) return saved;
  redirect(safeNext(String(form.get("next") ?? ""), "/app"));
}

/* Profile ------------------------------------------------------------------ */

export async function updateProfile(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const user = await signedIn();
  const parsed = z
    .object({
      display_name: z.string().trim().min(1, "Tell us what to call you").max(80, "Keep it under 80 characters"),
      state: State,
    })
    .safeParse({ display_name: form.get("display_name"), state: form.get("state") ?? "" });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "", errors };
  }
  return saveProfile(user.id, parsed.data);
}

export async function updateNotificationSettings(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const user = await signedIn();
  return saveProfile(user.id, { notify_alerts: on(form, "notify_alerts"), notify_reports: on(form, "notify_reports") });
}

export async function updatePrivacySettings(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const user = await signedIn();
  return saveProfile(user.id, { save_history: on(form, "save_history") });
}

export async function updateLanguage(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const user = await signedIn();
  // Only English is available so far; the other languages are listed as coming soon.
  if (form.get("language") !== "en") return { ok: false, message: "Only English is available so far." };
  return saveProfile(user.id, { language: "en" });
}

/* History ------------------------------------------------------------------ */

/** Takes checks out of the person's history. The check itself stays, unlinked, so shared result links keep working. */
export async function clearHistory(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const user = await signedIn();
  const id = String(form.get("check_id") ?? "");
  let q = adminClient().from("checks").update({ user_id: null }).eq("user_id", user.id);
  if (id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, message: "That check wasn't found." };
    q = q.eq("id", id);
  }
  const { error } = await q;
  if (error) return { ok: false, message: "We couldn't remove that just now. Please try again." };
  refresh();
  return { ok: true, message: id ? "Removed from your history." : "Your history is cleared." };
}

/* Notifications ------------------------------------------------------------ */

export async function markNotificationsRead(form: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  const id = String(form.get("id") ?? "");
  let q = (await userClient()).from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  if (id && /^[0-9a-f-]{36}$/i.test(id)) q = q.eq("id", id);
  await q;
  const href = String(form.get("href") ?? "");
  if (href && href !== "/notifications") redirect(safeNext(href, "/notifications"));
  refresh();
}

/* Delete account (Figma C-D37, C-M60) -------------------------------------- */

export async function deleteAccount(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const user = await signedIn();
  if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "DELETE") {
    return { ok: false, message: "", errors: { confirm: "Type DELETE to confirm" } };
  }
  const admin = adminClient();

  // Companies where this person is the only owner would be left with nobody in charge.
  const { data: owned } = await admin.from("company_members").select("company_id").eq("user_id", user.id).eq("role", "owner");
  for (const { company_id } of owned ?? []) {
    const { count } = await admin.from("company_members").select("user_id", { count: "exact", head: true }).eq("company_id", company_id).eq("role", "owner");
    if ((count ?? 0) <= 1) {
      return { ok: false, message: "You're the only owner of a business account. Make someone else an owner in Team first, or contact us to close it." };
    }
  }

  // Private photos go first: storage objects aren't removed when the account row is.
  const { data: reports } = await admin.from("reports").select("photos").eq("user_id", user.id);
  const { data: scans } = await admin.from("agriscans").select("photos").eq("user_id", user.id);
  const reportPhotos = (reports ?? []).flatMap((r) => r.photos ?? []);
  const scanPhotos = (scans ?? []).flatMap((s) => s.photos ?? []);
  if (reportPhotos.length) await admin.storage.from("report-photos").remove(reportPhotos);
  if (scanPhotos.length) await admin.storage.from("agriscan-photos").remove(scanPhotos);

  // Reports that a moderator approved stay as anonymous evidence (no name, no photos); the rest go.
  await admin.from("reports").update({ user_id: null, photos: [] }).eq("user_id", user.id).eq("status", "approved");
  await admin.from("reports").delete().eq("user_id", user.id);
  await admin.from("agriscans").delete().eq("user_id", user.id);
  await admin.from("expert_requests").delete().eq("user_id", user.id);
  await admin.from("checks").update({ user_id: null }).eq("user_id", user.id);
  await admin.from("contact_messages").delete().eq("user_id", user.id);

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { ok: false, message: "We couldn't delete your account just now. Please try again, or contact us." };
  await (await userClient()).auth.signOut().catch(() => undefined);
  redirect("/account-deleted");
}
