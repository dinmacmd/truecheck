import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BizHeader, Skeleton } from "@/components/business/BizUi";
import { Notice } from "@/components/ui/Notice";
import { requireCompany } from "@/lib/auth";
import { PLANS } from "@/lib/plans";

/* Figma: B-D10 · Billing (39:700) */

export const metadata: Metadata = { title: "Billing · TrueCheck for Business" };

export default function BillingPage() {
  return (
    <>
      <BizHeader title="Billing">Your plan.</BizHeader>
      <Suspense fallback={<Skeleton />}>
        <Billing />
      </Suspense>
    </>
  );
}

async function Billing() {
  const { company } = await requireCompany("/business/billing");
  return (
    <div className="flex flex-col gap-4">
      <Notice tone="info" title="Payments coming soon">
        Payments aren&apos;t switched on yet, so {company.name} is on Starter at no cost. We won&apos;t charge you without asking first.
      </Notice>
      <div className="grid gap-4 lg:grid-cols-3">
        {PLANS.map((p) => {
          const current = p.id === company.plan;
          return (
            <section key={p.id} className={`flex flex-col gap-4 rounded-3xl bg-bg-surface p-6 shadow-elevation-1 ${current ? "outline-2 outline-brand-primary" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg leading-6 font-semibold text-text-primary">{p.name}</h2>
                {current && <span className="rounded-full bg-brand-primary px-2.5 py-0.5 text-xs leading-4 font-semibold text-white">Current plan</span>}
              </div>
              <p>
                <span className="font-display text-[32px] leading-10 tracking-[-1.2px] text-text-primary">{p.price}</span>
                {p.per && <span className="text-sm leading-5 text-text-secondary"> {p.per}</span>}
              </p>
              <p className="text-sm leading-5 text-text-secondary">{p.blurb}</p>
              <ul className="flex flex-col gap-2 text-sm leading-5">
                {p.items.map((i) => (
                  <li key={i} className="flex gap-2">
                    <Check size={16} aria-hidden className="mt-0.5 shrink-0 text-verified" /> {i}
                  </li>
                ))}
              </ul>
              <div className="mt-auto">
                {current ? (
                  <p className="text-sm leading-5 text-text-secondary">You&apos;re on this plan.</p>
                ) : p.id === "enterprise" ? (
                  <Link href="/about#contact" className="text-sm leading-5 font-semibold text-text-brand hover:underline">
                    Contact us
                  </Link>
                ) : (
                  <p className="text-sm leading-5 text-text-secondary">Available when payments open.</p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
