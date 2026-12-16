"use server";

import { refresh } from "next/cache";
import { requireCompany } from "@/lib/auth";
import { hashApiKey, newApiKey } from "@/lib/business";
import { adminClient } from "@/lib/supabase/server";
import { newWebhookSecret, sendTestEvent, WEBHOOK_EVENTS, webhookUrlProblem, type WebhookEvent } from "@/lib/webhooks";

export type SecretState = { ok: boolean; message: string; secret?: string; errors?: Record<string, string> } | null;

const MANAGERS = { verified: true, roles: ["owner", "admin"] as ("owner" | "admin")[] };
const uuid = (v: FormDataEntryValue | null) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null);

export async function createApiKey(_prev: SecretState, form: FormData): Promise<SecretState> {
  const { user, company } = await requireCompany("/business/developers", MANAGERS);
  const name = String(form.get("name") ?? "").trim();
  if (!name || name.length > 60) return { ok: false, message: "", errors: { name: "Name the key, e.g. “Warehouse system” (up to 60 characters)." } };
  const admin = adminClient();
  const { count } = await admin.from("api_keys").select("id", { count: "exact", head: true }).eq("company_id", company.id).is("revoked_at", null);
  if ((count ?? 0) >= 10) return { ok: false, message: "You have 10 active keys. Revoke one you don't use first." };
  const key = newApiKey();
  const { error } = await admin.from("api_keys").insert({ company_id: company.id, name, prefix: key.slice(0, 12), key_hash: hashApiKey(key), created_by: user.id });
  if (error) return { ok: false, message: "We couldn't create the key just now. Please try again." };
  refresh();
  return { ok: true, message: "Copy this key now. You won't see it again.", secret: key };
}

export async function revokeApiKey(form: FormData): Promise<void> {
  const { company } = await requireCompany("/business/developers", MANAGERS);
  const id = uuid(form.get("key_id"));
  if (!id) return;
  await adminClient().from("api_keys").update({ revoked_at: new Date().toISOString() }).eq("id", id).eq("company_id", company.id).is("revoked_at", null);
  refresh();
}

export async function createWebhook(_prev: SecretState, form: FormData): Promise<SecretState> {
  const { user, company } = await requireCompany("/business/developers", MANAGERS);
  const url = String(form.get("url") ?? "").trim();
  const events = form.getAll("events").map(String).filter((e): e is WebhookEvent => e in WEBHOOK_EVENTS);
  const errors: Record<string, string> = {};
  const problem = url.length > 500 ? "Keep the address under 500 characters." : await webhookUrlProblem(url);
  if (problem) errors.url = problem;
  if (!events.length) errors.events = "Choose at least one event.";
  if (Object.keys(errors).length) return { ok: false, message: "", errors };
  const admin = adminClient();
  const { count } = await admin.from("webhooks").select("id", { count: "exact", head: true }).eq("company_id", company.id);
  if ((count ?? 0) >= 5) return { ok: false, message: "You can have up to 5 webhooks. Delete one first." };
  const secret = newWebhookSecret();
  const { error } = await admin.from("webhooks").insert({ company_id: company.id, url, secret, events, created_by: user.id });
  if (error) return { ok: false, message: "We couldn't save the webhook just now. Please try again." };
  refresh();
  return { ok: true, message: "Copy the signing secret now. You won't see it again.", secret };
}

export async function deleteWebhook(form: FormData): Promise<void> {
  const { company } = await requireCompany("/business/developers", MANAGERS);
  const id = uuid(form.get("webhook_id"));
  if (!id) return;
  await adminClient().from("webhooks").delete().eq("id", id).eq("company_id", company.id);
  refresh();
}

export async function toggleWebhook(form: FormData): Promise<void> {
  const { company } = await requireCompany("/business/developers", MANAGERS);
  const id = uuid(form.get("webhook_id"));
  if (!id) return;
  await adminClient().from("webhooks").update({ active: form.get("active") === "true" }).eq("id", id).eq("company_id", company.id);
  refresh();
}

export async function testWebhook(_prev: SecretState, form: FormData): Promise<SecretState> {
  const { company } = await requireCompany("/business/developers", MANAGERS);
  const id = uuid(form.get("webhook_id"));
  if (!id) return { ok: false, message: "That webhook wasn't found." };
  const { data: hook } = await adminClient().from("webhooks").select("id, url, secret").eq("id", id).eq("company_id", company.id).maybeSingle();
  if (!hook) return { ok: false, message: "That webhook wasn't found." };
  const r = await sendTestEvent(hook);
  refresh();
  return r.ok ? { ok: true, message: `Delivered (HTTP ${r.status}).` } : { ok: false, message: `Not delivered: ${r.error ?? "no response"}.` };
}
