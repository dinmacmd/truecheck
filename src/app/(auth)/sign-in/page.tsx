import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Notice } from "@/components/ui/Notice";
import { getSessionUser, safeNext } from "@/lib/auth";
import { AuthHeading, FormSkeleton } from "../AuthHeading";
import { SignInForm } from "../forms";

/* Figma: C-D30 · Sign in (73:4080), C-M50 (76:4591) */

export const metadata: Metadata = { title: "Sign in · TrueCheck" };

const LINK_PROBLEMS: Record<string, { title: string; body: string }> = {
  expired: { title: "That link has run out or was already used", body: "Sign in below, or ask for a new link." },
  "other-device": {
    title: "Open the link on the device you signed up on",
    body: "If you opened it on another phone or browser, your email may already be confirmed: try signing in below.",
  },
  unavailable: { title: "Accounts aren't available here", body: "This copy of TrueCheck has no database." },
};

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <>
      <AuthHeading title="Welcome back">Sign in to see your checks and reports.</AuthHeading>
      <Suspense fallback={<FormSkeleton />}>
        <SignInBody searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 text-center text-sm leading-5 text-text-secondary">
        You can check products without an account. You&apos;ll need one to save history and send reports.
      </p>
    </>
  );
}

async function SignInBody({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null);
  if (await getSessionUser()) redirect(next);
  const problem = typeof sp.link === "string" ? LINK_PROBLEMS[sp.link] : undefined;
  return (
    <div className="flex flex-col gap-5">
      {problem && (
        <Notice tone="warning" title={problem.title}>
          {problem.body}
        </Notice>
      )}
      <SignInForm next={next} />
      <p className="text-center text-sm leading-5 text-text-secondary">
        New to TrueCheck?{" "}
        <Link href={`/sign-up?next=${encodeURIComponent(next)}`} className="font-semibold text-text-brand hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
