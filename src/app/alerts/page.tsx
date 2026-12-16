import { MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertFilters } from "@/components/alerts/AlertFilters";
import { AlertList, AlertListSkeleton } from "@/components/alerts/AlertList";
import { Page, PageTitle } from "@/components/layout/AppShell";
import { buttonClasses } from "@/components/ui/Button";
import { getProfile, getSessionUser } from "@/lib/auth";

/* Figma: C-D28 · Community alerts (71:4018), C-M45, C-M28 · Medicine safety alerts */

export const metadata: Metadata = { title: "Alerts · TrueCheck" };

export default function AlertsPage({ searchParams }: PageProps<"/alerts">) {
  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <PageTitle title="Alerts">Recalls and fakes in Nigeria. Each alert says where it came from.</PageTitle>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex flex-col gap-5">
            <Suspense fallback={<div className="h-10" />}>
              <AlertFilters />
            </Suspense>
            <Suspense fallback={<AlertListSkeleton />}>
              <AlertList searchParams={searchParams} basePath="/alerts" />
            </Suspense>
          </div>
          <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
            <Suspense fallback={<div className="h-40 rounded-3xl bg-bg-subtle" />}>
              <NearYou />
            </Suspense>
            <div className="flex flex-col gap-3 rounded-3xl bg-bg-surface p-5 shadow-elevation-1">
              <h2 className="text-base leading-6 font-semibold text-text-primary">Seen something that looks wrong?</h2>
              <p className="text-sm leading-5 text-text-secondary">A moderator reads every report. Three approved reports about the same batch become an alert.</p>
              <Link href="/reports/new" className={`${buttonClasses({ variant: "secondary" })} w-fit`}>
                Report a product
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </Page>
  );
}

async function NearYou() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <div className="flex flex-col gap-3 rounded-3xl bg-bg-inverse p-5 text-white">
        <h2 className="text-lg leading-6">Get alerts for your state</h2>
        <p className="text-sm leading-5 text-white/75">Create a free account and choose your state. New alerts appear in your notifications.</p>
        <Link href="/sign-up?next=/alerts" className={`${buttonClasses({ variant: "accent" })} w-fit`}>
          Create a free account
        </Link>
      </div>
    );
  }
  const profile = await getProfile();
  const state = profile?.state;
  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-bg-inverse p-5 text-white">
      <h2 className="flex items-center gap-2 text-lg leading-6">
        <MapPin size={18} aria-hidden className="text-brand-accent" /> {state ? `Alerts in ${state === "FCT" ? "FCT Abuja" : state}` : "Alerts near you"}
      </h2>
      {state ? (
        <>
          <p className="text-sm leading-5 text-white/75">
            {profile?.notifyAlerts ? "You'll get a notification when a new alert names your state." : "Notifications for alerts are off."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/alerts?state=${encodeURIComponent(state)}`} className={buttonClasses({ variant: "accent" })}>
              Show {state === "FCT" ? "FCT" : state} only
            </Link>
            <Link href="/account/notifications" className={buttonClasses({ variant: "inverse" })}>
              Settings
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm leading-5 text-white/75">Add your state to see alerts reported near you.</p>
          <Link href="/account" className={`${buttonClasses({ variant: "accent" })} w-fit`}>
            Add your state
          </Link>
        </>
      )}
    </div>
  );
}
