import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { getSessionUser, safeNext } from "@/lib/auth";
import { AuthHeading, FormSkeleton } from "../AuthHeading";
import { ResetForm } from "../forms";

/* Figma: C-D33 · Reset password (73:4301), C-M53. Reached from the emailed link, which signs the person in. */

export const metadata: Metadata = { title: "Set a new password · TrueCheck" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <ResetBody searchParams={searchParams} />
    </Suspense>
  );
}

async function ResetBody({ searchParams }: { searchParams: PageProps<"/reset-password">["searchParams"] }) {
  const sp = await searchParams;
  const invited = sp.invited === "1";
  const next = typeof sp.next === "string" ? safeNext(sp.next, "") : "";
  const user = await getSessionUser();
  if (!user) {
    return (
      <>
        <AuthHeading title="This link has run out">Reset links work once and only for a short time. Ask for a new one.</AuthHeading>
        <Link href="/forgot-password" className={buttonClasses({ size: "lg", full: true })}>
          Send a new link
        </Link>
      </>
    );
  }
  return (
    <>
      <AuthHeading title={invited ? "Choose a password" : "Set a new password"}>
        {invited ? "You were invited to TrueCheck. Choose a password for " : "You're setting the password for "}
        <strong className="font-semibold text-text-primary">{user.email}</strong>.
      </AuthHeading>
      <ResetForm next={next} invited={invited} />
    </>
  );
}
