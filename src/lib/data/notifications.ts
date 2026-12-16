import "server-only";
import { getSessionUser } from "@/lib/auth";
import { adminClient, userClient } from "@/lib/supabase/server";

export type NotificationKind = "report" | "alert" | "expert" | "account" | "business";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
}

/** Unread count for the bell. 0 when signed out. Read with the person's own session (RLS). */
export async function unreadCount(): Promise<number> {
  const user = await getSessionUser();
  if (!user) return 0;
  const { count } = await (await userClient())
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .is("read_at", null);
  return count ?? 0;
}

export async function listNotifications(userId: string, limit = 50): Promise<AppNotification[]> {
  const { data } = await (await userClient())
    .from("notifications")
    .select("id, kind, title, body, href, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((n) => ({
    id: n.id,
    kind: n.kind,
    title: n.title,
    body: n.body,
    href: n.href,
    readAt: n.read_at,
    createdAt: n.created_at,
  }));
}

/**
 * Server-side only: tells people something happened. Called after the server has decided who should hear
 * about it (a moderator decision, a company reply, a new alert for their state). Never fails the caller.
 */
export async function notify(
  userIds: string[],
  n: { kind: NotificationKind; title: string; body?: string; href?: string | null },
): Promise<void> {
  const ids = [...new Set(userIds)].filter(Boolean);
  if (!ids.length) return;
  const rows = ids.map((user_id) => ({ user_id, kind: n.kind, title: n.title.slice(0, 200), body: (n.body ?? "").slice(0, 1000), href: n.href ?? null }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await adminClient().from("notifications").insert(rows.slice(i, i + 500));
    if (error) console.error("[notify]", error.message);
  }
}
