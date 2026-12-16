import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSessionUser, safeNext } from "@/lib/auth";
import { AuthHeading, FormSkeleton } from "../AuthHeading";
import { SignUpForm } from "../forms";

/* Figma: C-D31 · Create account (73:4155), C-M49 (76:4531) */

export const metadata: Metadata = { title: "Create an account · TrueCheck" };

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <>
      <AuthHeading title="Create your account">Save your checks, get recall alerts and report products.</AuthHeading>
      <Suspense fallback={<FormSkeleton rows={3} />}>
        <SignUpBody searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SignUpBody({ searchParams }: { searchParams: PageProps<"/sign-up">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null, "/welcome");
  if (await getSessionUser()) redirect(next === "/welcome" ? "/app" : next);
  return (
    <div className="flex flex-col gap-5">
      <SignUpForm next={next} />
      <p className="text-center text-sm leading-5 text-text-secondary">
        Already have an account?{" "}
        <Link href={`/sign-in?next=${encodeURIComponent(next === "/welcome" ? "/app" : next)}`} className="font-semibold text-text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
