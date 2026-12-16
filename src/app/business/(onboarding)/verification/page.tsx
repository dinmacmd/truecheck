import { Clock } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { requireCompany } from "@/lib/auth";
import { companyDetails } from "@/lib/business";
import { formatDate } from "@/lib/format";
import { VerificationForm } from "../forms";
import { Steps } from "../Steps";

/* Figma: B-D12 · Verify company (91:2696), B-D13 · Pending (91:2846), B-M02, B-M03 */

export const metadata: Metadata = { title: "Verify your company · TrueCheck" };

export default function VerificationPage() {
  return (
    <Suspense fallback={<Steps current={2} />}>
      <Body />
    </Suspense>
  );
}

async function Body() {
  const { company } = await requireCompany("/business/verification");
  if (company.status === "verified") redirect("/business");
  const details = await companyDetails(company.id);

  if (company.status === "pending") {
    return (
      <>
        <Steps current={3} />
        <div className="flex flex-col gap-4">
          <span className="grid size-14 place-items-center rounded-2xl bg-brand-accent text-text-brand">
            <Clock size={26} aria-hidden />
          </span>
          <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary">We&apos;re checking your documents</h1>
          <p className="text-base leading-6 text-text-secondary">
            Sent {formatDate(details?.submitted_at)}. Reviews usually take up to 2 working days, and we&apos;ll tell you in Notifications. You can add products
            and reference photos while you wait: they start being used in consumer checks once you&apos;re verified.
          </p>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/business/products/new" size="lg">
              Add your first product
            </ButtonLink>
            <ButtonLink href="/business" size="lg" variant="secondary">
              Go to the dashboard
            </ButtonLink>
          </div>
        </div>
      </>
    );
  }

  const canSubmit = company.role === "owner" || company.role === "admin";
  return (
    <>
      <Steps current={2} />
      <div className="mb-6 flex flex-col gap-2">
        <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary">Verify your company</h1>
        <p className="text-base leading-6 text-text-secondary">
          So consumers can trust results that carry your name. A TrueCheck reviewer checks these against CAC and NAFDAC records, usually within 2 working
          days.
        </p>
      </div>
      {company.status === "rejected" && (
        <div className="mb-4">
          <Notice tone="warning" title="We couldn't verify your company last time">
            {details?.status_note || "Check the documents and send them again."}
          </Notice>
        </div>
      )}
      {canSubmit ? (
        <VerificationForm />
      ) : (
        <Notice tone="neutral" title="Ask an owner or admin">
          Only an owner or admin of {company.name} can send verification documents.
        </Notice>
      )}
      <div className="mt-6">
        <ButtonLink href="/business" variant="ghost">
          Skip for now: go to the dashboard
        </ButtonLink>
      </div>
    </>
  );
}
