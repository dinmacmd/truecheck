"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getSessionUser, safeNext } from "@/lib/auth";
import { pendingEmail, rememberPendingEmail } from "@/lib/pending-email";
import { siteOrigin } from "@/lib/site-url";
import { isSupabaseConfigured, userClient } from "@/lib/supabase/server";

export type AuthState = {
  ok: boolean;
  message: string;
  errors?: Partial<Record<"name" | "email" | "password" | "confirm" | "terms", string>>;
  /** Echoed back so the form keeps what was typed (never the password). */
  values?: { name?: string; email?: string };
} | null;


const Email = z.string().trim().toLowerCase().email("Enter an email address like name@example.com").max(200);
const Password = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer")
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "Use letters and at least one number");

const NOT_CONFIGURED: AuthState = { ok: false, message: "Accounts aren't available on this copy of TrueCheck because it has no database." };

function firstErrors(issues: z.ZodError["issues"]) {
  const errors: NonNullable<NonNullable<AuthState>["errors"]> = {};
  for (const i of issues) {
    const key = i.path[0] as keyof typeof errors;
    errors[key] ??= i.message;
  }
  return errors;
}


const confirmUrl = async (next: string) => `${await siteOrigin()}/auth/confirm?next=${encodeURIComponent(next)}`;

/* Sign in ------------------------------------------------------------------ */

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const next = safeNext(String(form.get("next") ?? ""));
  const parsed = z.object({ email: Email, password: z.string().min(1, "Enter your password") }).safeParse({
    email: form.get("email"),
    password: form.get("password"),
  });
  const values = { email: String(form.get("email") ?? "") };
  if (!parsed.success) return { ok: false, message: "", errors: firstErrors(parsed.error.issues), values };

  const supabase = await userClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      await rememberPendingEmail(parsed.data.email);
      redirect(`/verify-email?next=${encodeURIComponent(next)}`);
    }
    if (error.code === "invalid_credentials") return { ok: false, message: "That email and password don't match an account. Check them and try again.", values };
    if (error.status === 429) return { ok: false, message: "Too many tries. Wait a few minutes, then try again.", values };
    return { ok: false, message: "We couldn't sign you in just now. Please try again.", values };
  }
  redirect(next);
}

/* Create account ----------------------------------------------------------- */

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const next = safeNext(String(form.get("next") ?? ""), "/welcome");
  const values = { name: String(form.get("name") ?? ""), email: String(form.get("email") ?? "") };
  const parsed = z
    .object({
      name: z.string().trim().min(1, "Tell us what to call you").max(80, "Keep it under 80 characters"),
      email: Email,
      password: Password,
      terms: z.literal("on", { message: "Agree to the Terms and Privacy Policy to create an account" }),
    })
    .safeParse({ name: form.get("name"), email: form.get("email"), password: form.get("password"), terms: form.get("terms") ?? undefined });
  if (!parsed.success) return { ok: false, message: "", errors: firstErrors(parsed.error.issues), values };

  const supabase = await userClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.name },
      // New accounts land on onboarding, which then continues to where they were going.
      emailRedirectTo: await confirmUrl(next === "/welcome" ? "/welcome" : `/welcome?next=${encodeURIComponent(next)}`),
    },
  });
  if (error) {
    if (error.code === "weak_password") return { ok: false, message: "", errors: { password: "Choose a harder password to guess" }, values };
    if (error.status === 429) return { ok: false, message: "We've sent too many emails just now. Wait a few minutes, then try again.", values };
    return { ok: false, message: "We couldn't create your account just now. Please try again.", values };
  }
  // With email confirmation on, there's no session yet. (If confirmation is off, we're already signed in.)
  if (data.session) redirect(`/welcome?next=${encodeURIComponent(next)}`);
  await rememberPendingEmail(parsed.data.email);
  redirect(`/verify-email?next=${encodeURIComponent(next)}`);
}

/* Confirmation email ------------------------------------------------------- */

export async function resendConfirmation(_prev: AuthState, form: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const email = await pendingEmail();
  if (!email) return { ok: false, message: "We don't know which address to send it to any more. Sign in or create your account again." };
  const next = safeNext(String(form.get("next") ?? ""), "/welcome");
  const supabase = await userClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: await confirmUrl(next === "/welcome" ? "/welcome" : `/welcome?next=${encodeURIComponent(next)}`) },
  });
  if (error) {
    if (error.status === 429) return { ok: false, message: "You can ask for another email in a minute or two." };
    return { ok: false, message: "We couldn't send another email just now. Please try again." };
  }
  return { ok: true, message: "Sent. It can take a minute or two, and may land in spam." };
}

/* Forgotten password ------------------------------------------------------- */

export async function requestPasswordReset(_prev: AuthState, form: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const values = { email: String(form.get("email") ?? "") };
  const parsed = Email.safeParse(form.get("email"));
  if (!parsed.success) return { ok: false, message: "", errors: { email: parsed.error.issues[0]?.message }, values };
  const supabase = await userClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: await confirmUrl("/reset-password") });
  if (error?.status === 429) return { ok: false, message: "We've sent too many emails just now. Wait a few minutes, then try again.", values };
  // Same answer whether or not the address has an account, so this can't be used to find out who's signed up.
  return { ok: true, message: `If ${parsed.data} has a TrueCheck account, we've sent it a link to set a new password. It can take a minute or two.`, values };
}

export async function setNewPassword(_prev: AuthState, form: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "This reset link has run out. Ask for a new one." };
  const parsed = z
    .object({ password: Password, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "The two passwords don't match", path: ["confirm"] })
    .safeParse({ password: form.get("password"), confirm: form.get("confirm") });
  if (!parsed.success) return { ok: false, message: "", errors: firstErrors(parsed.error.issues) };
  const supabase = await userClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return { ok: false, message: "", errors: { password: "Choose a password you haven't used here before" } };
    if (error.code === "weak_password") return { ok: false, message: "", errors: { password: "Choose a harder password to guess" } };
    return { ok: false, message: "We couldn't change your password just now. Please try again." };
  }
  const next = String(form.get("next") ?? "");
  redirect(next ? safeNext(next) : "/account?changed=password");
}

/* Sign out ----------------------------------------------------------------- */

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await userClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
