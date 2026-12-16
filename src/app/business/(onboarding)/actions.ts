"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getMyCompanies, getSessionUser } from "@/lib/auth";
import { notify } from "@/lib/data/notifications";
import { checkFiles, filesFrom, uploadFiles } from "@/lib/storage";
import { adminClient, isSupabaseConfigured } from "@/lib/supabase/server";

export type BizState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

const fieldErrors = (issues: z.ZodError["issues"]) => {
  const errors: Record<string, string> = {};
  for (const i of issues) errors[String(i.path[0])] ??= i.message;
  return errors;
};

const optional = (max: number, msg = `Keep it under ${max} characters`) =>
  z
    .string()
    .trim()
    .max(max, msg)
    .transform((s) => s || null);

/* Figma: B-D11 · Sign up (91:2551) */
export async function createCompany(_prev: BizState, form: FormData): Promise<BizState> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Business accounts need the database, which this copy of TrueCheck doesn't have." };
  const user = await getSessionUser();
  if (!user) redirect("/sign-in?next=/business/sign-up");
  if ((await getMyCompanies()).length) redirect("/business");

  const parsed = z
    .object({
      name: z.string().trim().min(2, "Enter your company's name").max(120, "Keep it under 120 characters"),
      registered_name: z.string().trim().min(4, "Enter the name exactly as NAFDAC lists it").max(160, "Keep it under 160 characters"),
      rc_number: z
        .string()
        .trim()
        .regex(/^(RC|BN|IT)?\s?\d{3,9}$/i, "Use the CAC number, e.g. RC 123456")
        .or(z.literal(""))
        .transform((s) => s.toUpperCase().replace(/\s+/g, " ") || null),
      role_in_supply: z.enum(["manufacturer", "brand_owner", "importer", "distributor"], { message: "Choose your role" }),
      website: z
        .string()
        .trim()
        .max(200)
        .refine((s) => !s || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(s), "Start with https://")
        .transform((s) => s || null),
      contact_email: z.string().trim().toLowerCase().email("Enter an email address").max(200),
      phone: optional(30),
    })
    .safeParse(Object.fromEntries(["name", "registered_name", "rc_number", "role_in_supply", "website", "contact_email", "phone"].map((k) => [k, form.get(k) ?? ""])));
  if (!parsed.success) return { ok: false, message: "Some details need another look.", errors: fieldErrors(parsed.error.issues) };

  const admin = adminClient();
  const { data: company, error } = await admin
    .from("companies")
    .insert({ ...parsed.data, status: "unverified", plan: "starter", created_by: user.id })
    .select("id")
    .single();
  if (error || !company) return { ok: false, message: "We couldn't create the business account just now. Please try again." };
  const { error: memberError } = await admin.from("company_members").insert({ company_id: company.id, user_id: user.id, role: "owner" });
  if (memberError) {
    await admin.from("companies").delete().eq("id", company.id);
    return { ok: false, message: "We couldn't create the business account just now. Please try again." };
  }
  redirect("/business/verification");
}

/* Figma: B-D12 · Verify company (91:2696) */
const DOC_FIELDS = [
  ["cac", "CAC certificate"],
  ["brand", "Proof of brand ownership"],
  ["id", "Representative's ID"],
] as const;

export async function submitVerification(_prev: BizState, form: FormData): Promise<BizState> {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in?next=/business/verification");
  const company = (await getMyCompanies())[0];
  if (!company) redirect("/business/sign-up");
  if (company.role !== "owner" && company.role !== "admin") return { ok: false, message: "Only an owner or admin can submit verification." };
  if (company.status === "verified") redirect("/business");
  if (company.status === "pending") return { ok: false, message: "Your documents are already with us. We'll let you know when they've been checked." };

  const errors: Record<string, string> = {};
  const files: File[] = [];
  for (const [field, label] of DOC_FIELDS) {
    const f = filesFrom(form, field);
    if (!f.length) errors[field] = `Add your ${label.toLowerCase()}`;
    else {
      const problem = await checkFiles(f, { max: 1, documents: true });
      if (problem) errors[field] = problem;
      else files.push(f[0]);
    }
  }
  if (Object.keys(errors).length) return { ok: false, message: "Add all three documents.", errors };
  if (form.get("confirm") !== "on") return { ok: false, message: "", errors: { confirm: "Confirm you're allowed to act for this company" } };

  let paths: string[];
  try {
    paths = await uploadFiles("company-documents", company.id, files);
  } catch (err) {
    console.error("[submitVerification upload]", err);
    return { ok: false, message: "Your documents didn't upload. Check your connection and try again." };
  }
  const admin = adminClient();
  const { data: old } = await admin.from("companies").select("documents").eq("id", company.id).single();
  const { error } = await admin
    .from("companies")
    .update({ documents: paths, status: "pending", status_note: null, submitted_at: new Date().toISOString() })
    .eq("id", company.id);
  if (error) {
    await admin.storage.from("company-documents").remove(paths);
    return { ok: false, message: "We couldn't submit your documents just now. Please try again." };
  }
  if (old?.documents?.length) await admin.storage.from("company-documents").remove(old.documents);

  // Tell the TrueCheck admins there's something to review.
  const { data: admins } = await admin.from("profiles").select("id").eq("is_admin", true);
  await notify((admins ?? []).map((a) => a.id as string), { kind: "business", title: `${company.name} sent documents for verification`, href: "/admin/companies" });
  redirect("/business/verification");
}

/* Joining a company from an invite ------------------------------------------ */
export async function acceptInvite(_prev: BizState, form: FormData): Promise<BizState> {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in?next=/business/join");
  if ((await getMyCompanies()).length) return { ok: false, message: "You're already in a business account. Leave it in Settings before joining another." };
  const id = String(form.get("invite_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, message: "That invitation wasn't found." };
  const admin = adminClient();
  const { data: invite } = await admin.from("company_invites").select("id, company_id, email, role, expires_at, accepted_at, revoked_at").eq("id", id).maybeSingle();
  if (!invite || invite.email.toLowerCase() !== user.email.toLowerCase() || invite.revoked_at || invite.accepted_at) return { ok: false, message: "That invitation wasn't found." };
  if (new Date(invite.expires_at) < new Date()) return { ok: false, message: "That invitation has run out. Ask for a new one." };
  const { error } = await admin.from("company_members").insert({ company_id: invite.company_id, user_id: user.id, role: invite.role });
  if (error && error.code !== "23505") return { ok: false, message: "We couldn't add you just now. Please try again." };
  await admin.from("company_invites").update({ accepted_at: new Date().toISOString() }).eq("id", invite.id);
  const { data: owners } = await admin.from("company_members").select("user_id").eq("company_id", invite.company_id).in("role", ["owner", "admin"]);
  await notify(
    (owners ?? []).map((o) => o.user_id as string).filter((u) => u !== user.id),
    { kind: "business", title: `${user.email} joined your team`, href: "/business/team" },
  );
  redirect("/business");
}
