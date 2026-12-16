import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { isPrivateAddress } from "./domain/net";
import { after } from "next/server";
import { adminClient } from "./supabase/server";

export const WEBHOOK_EVENTS = {
  "report.approved": "A moderator approved a report about one of your products",
  "check.suspicious": "A consumer check of one of your products came out Suspicious",
  "alert.published": "An alert about one of your products was published",
} as const;
export type WebhookEvent = keyof typeof WEBHOOK_EVENTS;

export const newWebhookSecret = () => `whsec_${randomBytes(24).toString("base64url")}`;

/**
 * Signature header: `t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>" with the webhook secret>`.
 * Receivers recompute it and reject old timestamps.
 */
export function signPayload(secret: string, body: string, timestamp = Math.floor(Date.now() / 1000)): string {
  const v1 = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return `t=${timestamp},v1=${v1}`;
}

/**
 * Webhook URLs must be public https endpoints: never this server, a private network or cloud metadata.
 * Checked when a webhook is saved and again before every delivery, because DNS can change.
 */
export async function webhookUrlProblem(raw: string): Promise<string | null> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "Enter a full address, starting with https://";
  }
  if (url.protocol !== "https:") return "The address must start with https://";
  if (url.username || url.password) return "Leave the user name and password out of the address.";
  if (url.port && url.port !== "443") return "Use the standard https port (443).";
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || /\.(localhost|local|internal|lan|home|corp)$/i.test(host)) return "The address must be reachable on the public internet.";
  let addresses: string[];
  try {
    addresses = isIP(host) ? [host] : (await lookup(host, { all: true, verbatim: true })).map((a) => a.address);
  } catch {
    return "We couldn't find that server. Check the address.";
  }
  if (!addresses.length || addresses.some(isPrivateAddress)) return "The address must be reachable on the public internet.";
  return null;
}

async function deliver(hook: { id: string; url: string; secret: string }, event: WebhookEvent | "ping", data: unknown): Promise<{ ok: boolean; status: number | null; error: string | null }> {
  const body = JSON.stringify({ id: crypto.randomUUID(), type: event, created: new Date().toISOString(), data });
  let result: { ok: boolean; status: number | null; error: string | null };
  const problem = await webhookUrlProblem(hook.url);
  if (problem) {
    result = { ok: false, status: null, error: `Not sent: ${problem}` };
    await adminClient().from("webhook_deliveries").insert({ webhook_id: hook.id, event, status_code: null, ok: false, error: result.error });
    return result;
  }
  try {
    const res = await fetch(hook.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "TrueCheck-Webhooks/1", "TrueCheck-Signature": signPayload(hook.secret, body), "TrueCheck-Event": event },
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    result = { ok: res.status >= 200 && res.status < 300, status: res.status, error: res.ok ? null : `HTTP ${res.status}` };
  } catch (err) {
    result = { ok: false, status: null, error: err instanceof Error ? err.message.slice(0, 200) : "Request failed" };
  }
  await adminClient().from("webhook_deliveries").insert({ webhook_id: hook.id, event, status_code: result.status, ok: result.ok, error: result.error });
  return result;
}

/** Sends `event` to every active webhook of the company that asked for it, after the response is sent. */
export function dispatchWebhooks(companyId: string | null | undefined, event: WebhookEvent, data: unknown): void {
  if (!companyId) return;
  after(async () => {
    const { data: hooks } = await adminClient().from("webhooks").select("id, url, secret, events").eq("company_id", companyId).eq("active", true);
    await Promise.all((hooks ?? []).filter((h) => (h.events as string[]).includes(event)).map((h) => deliver(h, event, data)));
  });
}

/** "Send test event" on the developers page: delivers now and reports the result. */
export async function sendTestEvent(hook: { id: string; url: string; secret: string }) {
  return deliver(hook, "ping", { message: "Test event from TrueCheck. If you can read this, your endpoint works." });
}
