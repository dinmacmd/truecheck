import { Bell } from "lucide-react";
import Link from "next/link";
import { getProfile, getSessionUser } from "@/lib/auth";
import { unreadCount } from "@/lib/data/notifications";
import { initials } from "@/lib/format";

const ROUND = "grid size-10 place-items-center rounded-full bg-bg-surface shadow-elevation-1";

/** Bell with the unread count, and the account avatar, or "Sign in". Reads the session: keep it in Suspense. */
export async function AccountArea() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <Link href="/sign-in" className="flex h-10 items-center rounded-full px-3.5 text-sm leading-5 font-semibold text-text-brand hover:bg-bg-subtle">
        Sign in
      </Link>
    );
  }
  const [profile, unread] = await Promise.all([getProfile(), unreadCount()]);
  return (
    <>
      <Link href="/notifications" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className={`relative ${ROUND} hover:bg-bg-subtle`}>
        <Bell size={18} aria-hidden />
        {unread > 0 && (
          <span aria-hidden className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[10px] leading-none font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Link>
      <Link
        href="/account"
        aria-label="Account and settings"
        className="grid size-10 place-items-center rounded-full bg-brand-accent font-display text-sm font-semibold text-text-brand ring-2 ring-white"
      >
        {initials(profile?.displayName, user.email)}
      </Link>
    </>
  );
}

export function AccountAreaFallback() {
  return <span aria-hidden className="size-10 rounded-full bg-bg-subtle" />;
}
