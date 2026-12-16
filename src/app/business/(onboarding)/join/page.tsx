import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { getMyCompanies, requireUser } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/server";
import { AcceptInviteForm } from "../forms";

/** Where team invitation emails land (via /auth/confirm). Lists invitations sent to the signed-in email. */

export const metadata: Metadata = { title: "Join a team · TrueCheck for Business" };

export default function JoinPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary">Join your team</h1>
      <Suspense fallback={<div aria-hidden className="h-24 rounded-2xl bg-bg-subtle" />}>
        <Invites />
      </Suspense>
    </div>
  );
}

async function Invites() {
  const user = await requireUser("/business/join");
  if ((await getMyCompanies()).length) redirect("/business");
  const { data } = await adminClient()
    .from("company_invites")
    .select("id, role, expires_at, companies(name)")
    .eq("email", user.email.toLowerCase())
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  const invites = (data ?? []) as unknown as { id: string; role: string; companies: { name: string } | null }[];
  if (!invites.length) {
    return (
      <>
        <Notice tone="neutral" title={`No invitations for ${user.email}`}>
          Invitations last 7 days. Ask your team&apos;s owner to invite this email address, or set up your own company.
        </Notice>
        <ButtonLink href="/business/sign-up" className="self-start">
          Set up a company
        </ButtonLink>
      </>
    );
  }
  return (
    <>
      <p className="text-base leading-6 text-text-secondary">Signed in as {user.email}.</p>
      {invites.map((i) => (
        <AcceptInviteForm key={i.id} inviteId={i.id} company={i.companies?.name ?? "A company"} role={i.role} />
      ))}
    </>
  );
}
