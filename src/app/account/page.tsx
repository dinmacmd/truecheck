import { KeyRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Panel } from "@/components/ui/Fields";
import { Notice } from "@/components/ui/Notice";
import { requireProfile } from "@/lib/auth";
import { formatDate, initials, plural } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";
import { SettingsSkeleton } from "./SettingsSkeleton";
import { DeleteAccount, DownloadDataLink, NotificationsForm, ProfileForm } from "./forms";

export const metadata: Metadata = { title: "Settings · TrueCheck" };

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <Profile searchParams={searchParams} />
    </Suspense>
  );
}

async function Profile({ searchParams }: { searchParams: PageProps<"/account">["searchParams"] }) {
  const sp = await searchParams;
  const { user, profile } = await requireProfile("/account");
  const supabase = await userClient();
  const [{ count: checks }, { count: reports }] = await Promise.all([
    supabase.from("checks").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("reports").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  const since = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "Africa/Lagos" }).format(new Date(profile.createdAt));

  return (
    <>
      {sp.changed === "password" && <Notice tone="success" title="Password changed">Use your new password next time you sign in.</Notice>}
      <Panel aria-labelledby="profile-title">
        <div className="mb-5 flex items-center gap-4">
          <span className="grid size-14 place-items-center rounded-full bg-brand-accent font-display text-xl font-semibold text-text-brand">
            {initials(profile.displayName, user.email)}
          </span>
          <div className="flex min-w-0 flex-col">
            <h2 id="profile-title" className="truncate text-lg leading-6 font-semibold text-text-primary">
              {profile.displayName || user.email}
            </h2>
            <p className="text-sm leading-5 text-text-secondary">
              Member since {since} · {plural(checks ?? 0, "check")} · {plural(reports ?? 0, "report")}
            </p>
          </div>
        </div>
        <ProfileForm name={profile.displayName ?? ""} email={user.email} state={profile.state} />
      </Panel>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel aria-labelledby="notif-title">
          <h2 id="notif-title" className="mb-2 text-base leading-6 font-semibold text-text-primary">
            Notifications
          </h2>
          <NotificationsForm alerts={profile.notifyAlerts} reports={profile.notifyReports} state={profile.state} />
        </Panel>
        <Panel aria-labelledby="data-title">
          <h2 id="data-title" className="mb-2 text-base leading-6 font-semibold text-text-primary">
            Account and data
          </h2>
          <p className="mb-4 text-sm leading-5 text-text-secondary">
            Choose what we keep in{" "}
            <Link href="/account/privacy" className="font-semibold text-text-brand underline">
              Privacy and data
            </Link>
            . Account created {formatDate(profile.createdAt)}.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/reset-password"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-border-default bg-bg-surface px-4 text-sm leading-5 font-semibold text-text-primary shadow-button-secondary hover:bg-bg-subtle"
            >
              <KeyRound size={16} aria-hidden />
              Change password
            </Link>
            <DownloadDataLink />
            <DeleteAccount />
          </div>
        </Panel>
      </div>
    </>
  );
}
