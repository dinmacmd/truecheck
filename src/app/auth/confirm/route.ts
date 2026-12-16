import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth";
import { forgetPendingEmail } from "@/lib/pending-email";
import { isSupabaseConfigured, userClient } from "@/lib/supabase/server";

/**
 * Where links in Supabase emails land (confirm account, reset password, team invite).
 * Supabase sends either a PKCE `code` (the default email templates) or a `token_hash` + `type`
 * (custom templates). Either way the person is signed in here, then sent on to `next`.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNext(url.searchParams.get("next"), "/app");
  const fail = (reason: string) => NextResponse.redirect(new URL(`/sign-in?link=${reason}&next=${encodeURIComponent(next)}`, url.origin));

  if (!isSupabaseConfigured()) return fail("unavailable");
  // Supabase reports expired or used links in the query string.
  if (url.searchParams.get("error_code") || url.searchParams.get("error")) return fail("expired");

  const supabase = await userClient();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    // A code only works in the browser that asked for the email. Elsewhere the email is still confirmed.
    if (error) return fail("other-device");
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) return fail("expired");
  } else {
    return fail("expired");
  }

  await forgetPendingEmail();
  return NextResponse.redirect(new URL(next, url.origin));
}
