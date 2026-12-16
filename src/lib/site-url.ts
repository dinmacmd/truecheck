import "server-only";
import { headers } from "next/headers";

/**
 * The address people use to reach the app, for links in emails (confirm, reset, invite).
 * NEXT_PUBLIC_SITE_URL wins when set; otherwise the request's own host. Call it only during a request
 * (Server Actions, route handlers). Every URL built from it must be allow-listed in Supabase Auth.
 */
export async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}
