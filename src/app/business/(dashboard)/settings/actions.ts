"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireCompany } from "@/lib/auth";
import { companyDetails, releaseMismatchedProducts } from "@/lib/business";
import { notify } from "@/lib/data/notifications";
import { adminClient } from "@/lib/supabase/server";

export type SettingsState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .transform((s) => s || null);

const Contact = z.object({
  name: z.string().trim().min(2, "Enter your company's name").max(120, "Keep it under 120 characters"),
  website: z
    .string()
    .trim()
    .max(200)
    .refine((s) => !s || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(s), "Start with https://")
    .transform((s) => s || null),
  contact_email: z.string().trim().toLowerCase().email("Enter an email address").max(200),
  phone: optional(30),
  address: optional(300),
});

/** Identity details are what verification checks, so they can only change before verification starts. */
const Identity = z.object({
  registered_name: z.string().trim().min(4, "Enter the name exactly as NAFDAC lists it").max(160, "Keep it under 160 characters"),
  rc_number: z
    .string()
    .trim()
    .regex(/^(RC|BN|IT)?\s?\d{3,9}$/i, "Use the CAC number, e.g. RC 123456")
    .or(z.literal(""))
    .transform((s) => s.toUpperCase().replace(/\s+/g, " ") || null),
  role_in_supply: z.enum(["manufacturer", "brand_owner", "importer", "distributor"], { message: "Choose your role" }),
});

const errorsOf = (issues: z.ZodError["issues"]) => {
  const out: Record<string, string> = {};
  for (const i of issues) out[String(i.path[0])] ??= i.message;
  return out;
};

export async function updateCompany(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const { company } = await requireCompany("/business/settings", { roles: ["owner", "admin"] });
  const get = (k: string) => form.get(k) ?? "";
  const contact = Contact.safeParse({ name: get("name"), website: get("website"), contact_email: get("contact_email"), phone: get("phone"), address: get("address") });
  const editable = company.status === "unverified" || company.status === "rejected";
  const identity = editable ? Identity.safeParse({ registered_name: get("registered_name"), rc_number: get("rc_number"), role_in_supply: get("role_in_supply") }) : null;
  if (!contact.success || (identity && !identity.success)) {
    return {
      ok: false,
      message: "Some details need another look.",
      errors: { ...(contact.success ? {} : errorsOf(contact.error.issues)), ...(identity && !identity.success ? errorsOf(identity.error.issues) : {}) },
    };
  }
  const before = await companyDetails(company.id);
  const update = { ...contact.data, ...(identity?.success ? identity.data : {}) };
  const { error } = await adminClient().from("companies").update(update).eq("id", company.id);
  if (error) return { ok: false, message: "We couldn't save that just now. Please try again." };
  let released = 0;
  if (identity?.success && identity.data.registered_name !== before?.registered_name) {
    released = await releaseMismatchedProducts(company.id, identity.data.registered_name);
  }
  refresh();
  return { ok: true, message: released ? `Saved. ${released} product${released === 1 ? " no longer matches" : "s no longer match"} the new name and ${released === 1 ? "was" : "were"} removed.` : "Saved." };
}

export async function leaveCompany(form: FormData): Promise<void> {
  const { user, company } = await requireCompany("/business/settings");
  if (company.role === "owner" || form.get("confirm") !== "on") return;
  const admin = adminClient();
  await admin.from("company_members").delete().eq("company_id", company.id).eq("user_id", user.id);
  const { data: managers } = await admin.from("company_members").select("user_id").eq("company_id", company.id).in("role", ["owner", "admin"]);
  await notify((managers ?? []).map((m) => m.user_id as string), { kind: "business", title: `${user.email} left your team`, href: "/business/team" });
  redirect("/app");
}
