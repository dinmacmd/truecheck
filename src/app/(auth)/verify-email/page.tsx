import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { safeNext } from "@/lib/auth";
import { pendingEmail } from "@/lib/pending-email";
import { AuthHeading, FormSkeleton } from "../AuthHeading";
import { ResendForm } from "../forms";

/* Figma: C-D32 · Verify (73:4238), C-M51. Accounts are confirmed by an emailed link instead of an SMS code. */

export const metadata: Metadata = { title: "Confirm your email · TrueCheck" };

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <>
      <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-brand-accent text-text-brand">
        <MailCheck size={26} aria-hidden />
      </span>
      <AuthHeading title="Check your email" />
      <Suspense fallback={<FormSkeleton rows={0} />}>
        <VerifyBody searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function VerifyBody({ searchParams }: { searchParams: PageProps<"/verify-email">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null, "/welcome");
  const email = await pendingEmail();
  return (
    <div className="flex flex-col gap-5">
      <p className="text-base leading-6 text-text-secondary">
        We sent a link to {email ? <strong className="font-semibold text-text-primary">{email}</strong> : "your email address"}. Open it on this
        device to confirm your account and sign in.
      </p>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-sm leading-5 text-text-secondary">
        <li>It can take a minute or two to arrive.</li>
        <li>Look in your spam or promotions folder.</li>
        <li>The link works once and runs out after a day.</li>
      </ul>
      {email ? (
        <ResendForm next={next} />
      ) : (
        <p className="text-sm leading-5 text-text-secondary">
          To get a new link, try to{" "}
          <Link href="/sign-in" className="font-semibold text-text-brand hover:underline">
            sign in
          </Link>{" "}
          with your email and password.
        </p>
      )}
      <p className="text-center text-sm leading-5 text-text-secondary">
        Wrong address?{" "}
        <Link href={`/sign-up?next=${encodeURIComponent(next)}`} className="font-semibold text-text-brand hover:underline">
          Start again
        </Link>
      </p>
    </div>
  );
}
