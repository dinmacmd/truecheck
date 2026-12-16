"use server";

import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { adminClient, isSupabaseConfigured } from "@/lib/supabase/server";

export type ContactState = { ok: boolean; message: string; errors?: Partial<Record<"name" | "contact" | "topic" | "message", string>> } | null;

const Contact = z.object({
  name: z.string().trim().min(1, "Tell us your name").max(80, "Keep your name under 80 characters"),
  contact: z.string().trim().min(5, "Add an email or phone number so we can reply").max(200, "That's too long for an email or phone number"),
  topic: z.enum(["general", "business", "report", "press"], { message: "Choose what it's about" }),
  message: z.string().trim().min(10, "Tell us a little more (10 characters or more)").max(2000, "Keep it under 2,000 characters"),
});

/** Saves a message for the team; it shows up in the admin area. */
export async function sendContactMessage(_prev: ContactState, form: FormData): Promise<ContactState> {
  // Honeypot: real people never see or fill this field.
  if (String(form.get("website") ?? "") !== "") return { ok: true, message: "Thanks. We've got your message." };
  const parsed = Contact.safeParse({
    name: form.get("name"),
    contact: form.get("contact"),
    topic: form.get("topic"),
    message: form.get("message"),
  });
  if (!parsed.success) {
    const errors: NonNullable<ContactState>["errors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<typeof errors>;
      errors[key] ??= issue.message;
    }
    return { ok: false, message: "Check the highlighted fields.", errors };
  }
  if (!isSupabaseConfigured()) return { ok: false, message: "Messages can't be sent from this copy of TrueCheck because it has no database." };
  const user = await getSessionUser();
  const { error } = await adminClient()
    .from("contact_messages")
    .insert({ ...parsed.data, user_id: user?.id ?? null });
  if (error) return { ok: false, message: "We couldn't send that just now. Please try again in a minute." };
  return { ok: true, message: "Thanks. We've got your message and will reply to the contact you gave." };
}
