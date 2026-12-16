import type { Metadata } from "next";
import { Suspense } from "react";
import { Panel } from "@/components/ui/Fields";
import { requireProfile } from "@/lib/auth";
import { SettingsSkeleton } from "../SettingsSkeleton";
import { NotificationsForm } from "../forms";

/* Figma: C-M58 · Notification settings (76:5019) */

export const metadata: Metadata = { title: "Notification settings · TrueCheck" };

export default function NotificationSettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <Body />
    </Suspense>
  );
}

async function Body() {
  const { profile } = await requireProfile("/account/notifications");
  return (
    <Panel aria-labelledby="t">
      <h2 id="t" className="mb-1 text-lg leading-6 font-semibold text-text-primary">
        Notifications
      </h2>
      <p className="mb-3 text-sm leading-5 text-text-secondary">
        Set your state in{" "}
        <a href="/account" className="font-semibold text-text-brand underline">
          Profile
        </a>{" "}
        to hear about alerts near you.
      </p>
      <NotificationsForm alerts={profile.notifyAlerts} reports={profile.notifyReports} state={profile.state} />
    </Panel>
  );
}
