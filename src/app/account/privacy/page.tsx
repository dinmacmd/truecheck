import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Panel } from "@/components/ui/Fields";
import { requireProfile } from "@/lib/auth";
import { SettingsSkeleton } from "../SettingsSkeleton";
import { ClearHistoryForm, DeleteAccount, DownloadDataLink, PrivacyForm } from "../forms";

/* Figma: C-M59 · Privacy and data (76:5071), C-M60 · Delete account */

export const metadata: Metadata = { title: "Privacy and data · TrueCheck" };

export default function PrivacySettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <Body />
    </Suspense>
  );
}

async function Body() {
  const { profile } = await requireProfile("/account/privacy");
  return (
    <>
      <Panel aria-labelledby="t">
        <h2 id="t" className="mb-2 text-lg leading-6 font-semibold text-text-primary">
          Privacy and data
        </h2>
        <PrivacyForm saveHistory={profile.saveHistory} />
      </Panel>
      <Panel aria-labelledby="h">
        <h2 id="h" className="mb-1 text-base leading-6 font-semibold text-text-primary">
          Check history
        </h2>
        <p className="mb-4 text-sm leading-5 text-text-secondary">Clearing takes checks out of your history. Anyone you shared a result link with can still open it.</p>
        <ClearHistoryForm />
      </Panel>
      <Panel aria-labelledby="d">
        <h2 id="d" className="mb-1 text-base leading-6 font-semibold text-text-primary">
          Your data
        </h2>
        <p className="mb-4 text-sm leading-5 text-text-secondary">
          Download everything linked to your account as a JSON file, or delete your account. Read the{" "}
          <Link href="/privacy" className="font-semibold text-text-brand underline">
            privacy policy
          </Link>
          .
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <DownloadDataLink />
          <DeleteAccount />
        </div>
      </Panel>
    </>
  );
}
