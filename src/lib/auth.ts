import "server-only";
import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { cache } from "react";
import { adminClient, isSupabaseConfigured, userClient } from "./supabase/server";

/**
 * Data Access Layer: the only place that reads the session. Every page, Server Action and route handler
 * that needs a person goes through these functions, so the check happens next to the data.
 */

export interface SessionUser {
  id: string;
  email: string;
}

export interface Profile {
  id: string;
  displayName: string | null;
  state: string | null;
  language: "en" | "pcm" | "yo" | "ha" | "ig";
  notifyAlerts: boolean;
  notifyReports: boolean;
  notifyEmail: boolean;
  saveHistory: boolean;
  isAdmin: boolean;
  onboardedAt: string | null;
  interests: Interest[];
  createdAt: string;
}

export type Interest = "products" | "medicines" | "crops";

export type CompanyRole = "owner" | "admin" | "member";

export interface CompanySummary {
  id: string;
  name: string;
  registeredName: string | null;
  status: "unverified" | "pending" | "verified" | "rejected";
  plan: "starter" | "growth" | "enterprise";
  role: CompanyRole;
}

/** The signed-in person, or null. Verified against Supabase's signing keys, deduplicated per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await userClient();
  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (error || !sub) return null;
  return { id: sub, email: String(data.claims.email ?? "") };
});

/** A session cookie is present but no longer valid: the person was signed in and the session ran out. */
async function hadSession(): Promise<boolean> {
  return (await cookies()).getAll().some((c) => /^sb-.+-auth-token/.test(c.name));
}

/** Sends people who aren't signed in to sign in, then back to `next`. */
export async function requireUser(next: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    const q = `?next=${encodeURIComponent(safeNext(next))}`;
    redirect((await hadSession()) ? `/session-expired${q}` : `/sign-in${q}`);
  }
  return user;
}

/** Only same-site paths, so `next` can't send people to another site after sign-in. */
export function safeNext(next: string | null | undefined, fallback = "/app"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

type ProfileRow = {
  id: string;
  display_name: string | null;
  state: string | null;
  language: Profile["language"];
  notify_alerts: boolean;
  notify_reports: boolean;
  notify_email: boolean;
  save_history: boolean;
  is_admin: boolean;
  onboarded_at: string | null;
  interests: Interest[] | null;
  created_at: string;
};

const toProfile = (r: ProfileRow): Profile => ({
  id: r.id,
  displayName: r.display_name,
  state: r.state,
  language: r.language,
  notifyAlerts: r.notify_alerts,
  notifyReports: r.notify_reports,
  notifyEmail: r.notify_email,
  saveHistory: r.save_history,
  isAdmin: r.is_admin,
  onboardedAt: r.onboarded_at,
  interests: r.interests ?? [],
  createdAt: r.created_at,
});

/** The signed-in person's profile, read with their own session (RLS: own row only). */
export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getSessionUser();
  if (!user) return null;
  const supabase = await userClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<ProfileRow>();
  if (data) return toProfile(data);
  // Accounts created before the profiles table existed have no row yet.
  const { data: created } = await adminClient()
    .from("profiles")
    .upsert({ id: user.id }, { onConflict: "id" })
    .select("*")
    .single<ProfileRow>();
  return created ? toProfile(created) : null;
});

export async function requireProfile(next: string): Promise<{ user: SessionUser; profile: Profile }> {
  const user = await requireUser(next);
  const profile = await getProfile();
  if (!profile) redirect(`/sign-in?next=${encodeURIComponent(safeNext(next))}`);
  return { user, profile };
}

/** Admin pages: signed in and marked as admin in profiles (set with npm run admin:grant). */
export async function requireAdmin(next: string): Promise<{ user: SessionUser; profile: Profile }> {
  const { user, profile } = await requireProfile(next);
  if (!profile.isAdmin) forbidden();
  return { user, profile };
}

/** Companies the person belongs to, oldest membership first (RLS: their own memberships). */
export const getMyCompanies = cache(async (): Promise<CompanySummary[]> => {
  const user = await getSessionUser();
  if (!user) return [];
  const supabase = await userClient();
  const { data } = await supabase
    .from("company_members")
    .select("role, created_at, companies(id, name, registered_name, status, plan)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  type Row = {
    role: CompanyRole;
    companies: { id: string; name: string; registered_name: string | null; status: CompanySummary["status"]; plan: CompanySummary["plan"] } | null;
  };
  return ((data ?? []) as unknown as Row[])
    .filter((r) => r.companies)
    .map((r) => ({
      id: r.companies!.id,
      name: r.companies!.name,
      registeredName: r.companies!.registered_name,
      status: r.companies!.status,
      plan: r.companies!.plan,
      role: r.role,
    }));
});

/**
 * Business pages: signed in and a member of a company. Without a company, people are sent to set one up;
 * `verified` pages also require NAFDAC-facing verification to be complete.
 */
export async function requireCompany(
  next: string,
  opts: { roles?: CompanyRole[]; verified?: boolean } = {},
): Promise<{ user: SessionUser; company: CompanySummary }> {
  const user = await requireUser(next);
  const company = (await getMyCompanies())[0];
  if (!company) redirect("/business/sign-up");
  if (opts.verified && company.status !== "verified") redirect("/business/verification");
  if (opts.roles && !opts.roles.includes(company.role)) forbidden();
  return { user, company };
}
