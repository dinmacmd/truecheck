import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { getMyCompanies, getSessionUser } from "@/lib/auth";
import { CompanyForm } from "../forms";
import { Steps } from "../Steps";

/* Figma: B-D11 · Sign up (91:2551), B-M01 */

export const metadata: Metadata = { title: "Business sign up · TrueCheck" };

export default function BusinessSignUpPage() {
  return (
    <>
      <Suspense fallback={<Steps current={1} />}>
        <Body />
      </Suspense>
    </>
  );
}

async function Body() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <>
        <Steps current={1} />
        <div className="flex flex-col gap-4">
          <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary">Set up TrueCheck for Business</h1>
          <p className="text-base leading-6 text-text-secondary">
            See what consumers report about your products, add reference photos so checks can compare packaging, and confirm counterfeit batches. Starter
            is free while payments are off.
          </p>
          <p className="text-base leading-6 text-text-secondary">First, create your personal TrueCheck account (or sign in). Then you&apos;ll add your company.</p>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/sign-up?next=/business/sign-up" size="lg">
              Create an account
            </ButtonLink>
            <ButtonLink href="/sign-in?next=/business/sign-up" size="lg" variant="secondary">
              I already have an account
            </ButtonLink>
          </div>
        </div>
      </>
    );
  }
  if ((await getMyCompanies()).length) redirect("/business");
  return (
    <>
      <Steps current={1} />
      <div className="mb-6 flex flex-col gap-2">
        <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary">Add your company</h1>
        <p className="text-base leading-6 text-text-secondary">
          You&apos;re signed in as {user.email}. You&apos;ll be the owner, and can invite your team later. Joining a team instead?{" "}
          <Link href="/business/join" className="font-semibold text-text-brand underline">
            See your invitations
          </Link>
          .
        </p>
      </div>
      <CompanyForm email={user.email} />
    </>
  );
}
