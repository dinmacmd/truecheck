import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BizCard, BizHeader, Skeleton } from "@/components/business/BizUi";
import { requireCompany } from "@/lib/auth";
import { companyDetails, ROLE_IN_SUPPLY } from "@/lib/business";
import { formatDate } from "@/lib/format";
import { leaveCompany } from "./actions";
import { CompanySettingsForm } from "./CompanySettingsForm";

/* Figma: B-D10 · Settings (39:720) */

export const metadata: Metadata = { title: "Settings · TrueCheck for Business" };

const STATUS = {
  unverified: "Not verified yet",
  pending: "Verification in review",
  verified: "Verified",
  rejected: "Verification declined",
} as const;

export default function SettingsPage() {
  return (
    <>
      <BizHeader title="Settings">Your company&apos;s details.</BizHeader>
      <Suspense fallback={<Skeleton />}>
        <Settings />
      </Suspense>
    </>
  );
}

async function Settings() {
  const { company: me } = await requireCompany("/business/settings");
  const company = (await companyDetails(me.id))!;
  const manage = me.role === "owner" || me.role === "admin";
  const identityEditable = company.status === "unverified" || company.status === "rejected";

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <BizCard title="Company details">
        {manage ? (
          <CompanySettingsForm company={company} identityEditable={identityEditable} />
        ) : (
          <dl className="grid gap-x-6 gap-y-3 text-sm leading-5 sm:grid-cols-2">
            {[
              ["Company name", company.name],
              ["Contact email", company.contact_email],
              ["Phone", company.phone],
              ["Website", company.website],
              ["Address", company.address],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col">
                <dt className="text-xs leading-4 text-text-secondary">{k}</dt>
                <dd>{v || "—"}</dd>
              </div>
            ))}
          </dl>
        )}
        {!manage && <p className="text-xs leading-4 text-text-tertiary">Owners and admins can change these.</p>}
      </BizCard>

      <div className="flex flex-col gap-4">
        <BizCard title="Verification">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm leading-5">
            <dt className="text-text-secondary">Status</dt>
            <dd>{STATUS[company.status]}</dd>
            <dt className="text-text-secondary">NAFDAC name</dt>
            <dd>{company.registered_name ?? "—"}</dd>
            <dt className="text-text-secondary">CAC number</dt>
            <dd>{company.rc_number ?? "—"}</dd>
            <dt className="text-text-secondary">Role</dt>
            <dd>{company.role_in_supply ? ROLE_IN_SUPPLY[company.role_in_supply] : "—"}</dd>
            {company.verified_at && (
              <>
                <dt className="text-text-secondary">Verified</dt>
                <dd>{formatDate(company.verified_at)}</dd>
              </>
            )}
          </dl>
          {identityEditable ? (
            <Link href="/business/verification" className="text-sm leading-5 font-semibold text-text-brand hover:underline">
              {company.status === "rejected" ? "See why and send again" : "Start verification"}
            </Link>
          ) : (
            <p className="text-xs leading-4 text-text-tertiary">
              These were checked at verification. To change them,{" "}
              <Link href="/about#contact" className="underline">
                contact us
              </Link>
              .
            </p>
          )}
        </BizCard>
        <BizCard title="Your membership">
          <p className="text-sm leading-5 text-text-secondary">
            You&apos;re {me.role === "owner" ? "the owner" : me.role === "admin" ? "an admin" : "a member"} of {company.name}.
          </p>
          {me.role === "owner" ? (
            <p className="text-xs leading-4 text-text-tertiary">
              The owner can&apos;t leave. To hand over ownership or close the account,{" "}
              <Link href="/about#contact" className="underline">
                contact us
              </Link>
              .
            </p>
          ) : (
            <form action={leaveCompany} className="flex flex-col gap-3">
              <label className="flex items-start gap-2 text-sm leading-5">
                <input type="checkbox" name="confirm" required className="mt-1 accent-brand-primary" /> I understand I&apos;ll lose access to this business account.
              </label>
              <button type="submit" className="h-10 w-fit rounded-full border border-danger px-4 text-sm font-semibold text-danger-fg hover:bg-danger-bg">
                Leave {company.name}
              </button>
            </form>
          )}
        </BizCard>
      </div>
    </div>
  );
}
