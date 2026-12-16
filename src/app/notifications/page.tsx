import { Bell, Building2, CircleUser, Flag, Sprout, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { markNotificationsRead } from "@/app/account/actions";
import { Page, PageTitle } from "@/components/layout/AppShell";
import { ButtonLink } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { requireUser } from "@/lib/auth";
import { listNotifications, type NotificationKind } from "@/lib/data/notifications";
import { formatDateTime } from "@/lib/format";

/* Figma: C-D29 · Notifications (71:4216), C-M46 */

export const metadata: Metadata = { title: "Notifications · TrueCheck" };

const ICON: Record<NotificationKind, typeof Bell> = { report: Flag, alert: TriangleAlert, expert: Sprout, account: CircleUser, business: Building2 };

export default function NotificationsPage() {
  return (
    <Page narrow>
      <div className="flex flex-col gap-6 pt-6">
        <Suspense fallback={<><PageTitle title="Notifications" /><div aria-hidden className="h-64 rounded-3xl bg-bg-subtle" /></>}>
          <List />
        </Suspense>
      </div>
    </Page>
  );
}

async function List() {
  const user = await requireUser("/notifications");
  const items = await listNotifications(user.id);
  const unread = items.filter((n) => !n.readAt).length;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageTitle title="Notifications">{unread ? `${unread} unread` : "You're all caught up."}</PageTitle>
        {unread > 0 && (
          <form action={markNotificationsRead}>
            <SubmitButton size="md" variant="secondary" pendingLabel="Marking…">
              Mark all as read
            </SubmitButton>
          </form>
        )}
      </div>
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl bg-bg-surface px-6 py-12 text-center shadow-elevation-1">
          <span className="grid size-12 place-items-center rounded-2xl bg-brand-tint text-text-brand">
            <Bell size={22} aria-hidden />
          </span>
          <p className="text-base leading-6 font-semibold text-text-primary">Nothing yet</p>
          <p className="max-w-sm text-sm leading-5 text-text-secondary">Updates on your reports and new alerts for your state will appear here.</p>
          <ButtonLink href="/account/notifications" variant="secondary">
            Notification settings
          </ButtonLink>
        </div>
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-3xl bg-bg-surface shadow-elevation-1">
          {items.map((n) => {
            const Icon = ICON[n.kind];
            const body = (
              <>
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${n.readAt ? "bg-bg-subtle text-text-secondary" : "bg-brand-accent text-text-brand"}`}>
                  <Icon size={18} aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
                  <span className={`text-sm leading-5 text-text-primary ${n.readAt ? "font-medium" : "font-semibold"}`}>{n.title}</span>
                  {n.body && <span className="text-sm leading-5 text-text-secondary">{n.body}</span>}
                  <span className="text-xs leading-4 text-text-tertiary">{formatDateTime(n.createdAt)}</span>
                </span>
                {!n.readAt && <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-danger" aria-label="Unread" />}
              </>
            );
            return (
              <li key={n.id} className="border-b border-border-default last:border-b-0">
                <form action={markNotificationsRead}>
                  <input type="hidden" name="id" value={n.id} />
                  <input type="hidden" name="href" value={n.href ?? "/notifications"} />
                  <button type="submit" className="flex w-full items-start gap-3 px-5 py-4 hover:bg-bg-subtle">
                    {body}
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
