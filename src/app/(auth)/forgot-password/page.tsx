import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "../AuthHeading";
import { ForgotForm } from "../forms";

/* Figma: C-D34 · Forgot password (73:4372), C-M52 */

export const metadata: Metadata = { title: "Forgot password · TrueCheck" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeading title="Forgot your password?">Enter your email and we&apos;ll send you a link to set a new one.</AuthHeading>
      <ForgotForm />
      <p className="mt-6 text-center text-sm leading-5 text-text-secondary">
        Remembered it?{" "}
        <Link href="/sign-in" className="font-semibold text-text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
