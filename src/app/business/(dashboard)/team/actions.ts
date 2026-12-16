"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireCompany } from "@/lib/auth";
import { memberEmails } from "@/lib/business";
import { notify } from "@/lib/data/notifications";
import { siteOrigin } from "@/lib/site-url";
import { adminClient } from "@/lib/supabase/server";

export type TeamState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

const Invite = z.object({
  email: z.string().trim().toLowerCase().email("Enter an email address like name@company.com").max(200),
  role: z.enum(["admin", "member"]),
});

export async function inviteMember(_prev: TeamState, form: FormData): Promise<TeamState> {
  const { user, company } = await requireCompany("/business/team", { roles: ["owner", "admin"] });
  const parsed = Invite.safeParse({ email: form.get("email"), role: form.get("role") });
  if (!parsed.success) return { ok: false, message: "", errors: { [String(parsed.error.issues[0].path[0])]: parsed.error.issues[0].message } };
  const { email, role } = parsed.data;
  if (role === "admin" && company.role !== "owner") return { ok: false, message: "Only the owner can invite admins." };

  const admin = adminClient();
  const { data: members } = await admin.from("company_members").select("user_id").eq("company_id", company.id);
  const emails = await memberEmails((members ?? []).map((m) => m.user_id as string));
  if ([...emails.values()].includes(email)) return { ok: false, message: "", errors: { email: "This person is already on your team." } };
  const { data: open } = await admin
    .from("company_invites")
    .select("id")
    .eq("company_id", company.id)
    .eq("email", email)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (open) return { ok: false, message: "", errors: { email: "There's already an open invitation for this email. Cancel it to send a new one." } };

  const { data: invite, error } = await admin.from("company_invites").insert({ company_id: company.id, email, role, invited_by: user.id }).select("id").single();
  if (error || !invite) return { ok: false, message: "We couldn't create the invitation just now. Please try again." };

  // New people get Supabase's invitation email; people who already have an account get a sign-in link.
  // Both land on /auth/accept, then /business/join, where they accept.
  const redirectTo = `${await siteOrigin()}/auth/accept?next=${encodeURIComponent("/business/join")}`;
  let sent = await admin.auth.admin.inviteUserByEmail(email, { redirectTo, data: { invited_to: company.name } });
  if (sent.error && (sent.error.code === "email_exists" || sent.error.status === 422)) {
    sent = (await admin.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: redirectTo } })) as unknown as typeof sent;
  }
  if (sent.error) {
    if (sent.error.status === 429) {
      refresh();
      return { ok: true, message: `Invitation saved, but we've sent too many emails just now. Ask ${email} to sign in to TrueCheck and open Business › Join a team.` };
    }
    await admin.from("company_invites").delete().eq("id", invite.id);
    return { ok: false, message: "We couldn't send the invitation email. Check the address and try again." };
  }
  refresh();
  return { ok: true, message: `Invitation sent to ${email}. It lasts 7 days.` };
}

export async function revokeInvite(form: FormData): Promise<void> {
  const { company } = await requireCompany("/business/team", { roles: ["owner", "admin"] });
  const id = String(form.get("invite_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await adminClient().from("company_invites").update({ revoked_at: new Date().toISOString() }).eq("id", id).eq("company_id", company.id).is("accepted_at", null);
  refresh();
}

export async function changeRole(form: FormData): Promise<void> {
  const { user, company } = await requireCompany("/business/team", { roles: ["owner"] });
  const target = String(form.get("user_id") ?? "");
  const role = String(form.get("role") ?? "");
  if (target === user.id || (role !== "admin" && role !== "member")) return;
  await adminClient().from("company_members").update({ role }).eq("company_id", company.id).eq("user_id", target).neq("role", "owner");
  await notify([target], { kind: "business", title: `You're now ${role === "admin" ? "an admin" : "a member"} of ${company.name}`, href: "/business" });
  refresh();
}

export async function removeMember(form: FormData): Promise<void> {
  const { user, company } = await requireCompany("/business/team", { roles: ["owner", "admin"] });
  const target = String(form.get("user_id") ?? "");
  if (!target || target === user.id) return;
  const admin = adminClient();
  const { data: m } = await admin.from("company_members").select("role").eq("company_id", company.id).eq("user_id", target).maybeSingle();
  // Nobody removes the owner; admins remove members only.
  if (!m || m.role === "owner" || (company.role === "admin" && m.role !== "member")) return;
  await admin.from("company_members").delete().eq("company_id", company.id).eq("user_id", target);
  await notify([target], { kind: "business", title: `You were removed from ${company.name}'s team` });
  refresh();
}
