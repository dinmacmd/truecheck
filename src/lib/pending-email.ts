import "server-only";
import { cookies } from "next/headers";

/** The address an account is waiting to confirm, so /verify-email can show it and resend the link. */
const PENDING_EMAIL = "tc_pending_email";

export async function rememberPendingEmail(email: string): Promise<void> {
  (await cookies()).set(PENDING_EMAIL, email, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60,
    path: "/",
  });
}

export async function pendingEmail(): Promise<string | null> {
  return (await cookies()).get(PENDING_EMAIL)?.value ?? null;
}

export async function forgetPendingEmail(): Promise<void> {
  (await cookies()).delete(PENDING_EMAIL);
}
