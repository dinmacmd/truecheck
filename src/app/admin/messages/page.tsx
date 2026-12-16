import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { adminClient } from "@/lib/supabase/server";
import { setMessageStatus } from "../actions";

export const metadata: Metadata = { title: "Messages · Admin · TrueCheck", robots: { index: false } };

const TOPIC = { general: "General", business: "Business", report: "A report", press: "Press" } as Record<string, string>;

export default function AdminMessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary">Messages</h1>
        <p className="text-sm leading-5 text-text-secondary">From the contact form on the About page. Reply from your own email or phone.</p>
      </div>
      <Suspense fallback={<div aria-hidden className="h-64 animate-pulse rounded-3xl bg-bg-subtle" />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Inbox({ searchParams }: { searchParams: PageProps<"/admin/messages">["searchParams"] }) {
  await requireAdmin("/admin/messages");
  const status = (await searchParams).status === "closed" ? "closed" : "open";
  const { data } = await adminClient().from("contact_messages").select("id, name, contact, topic, message, status, created_at").eq("status", status).order("created_at", { ascending: false }).limit(100);
  return (
    <>
      <nav aria-label="Filter messages" className="flex gap-2">
        {(["open", "closed"] as const).map((s) => (
          <Link key={s} href={`/admin/messages?status=${s}`} aria-current={s === status ? "page" : undefined} className={`rounded-full px-4 py-2 text-sm leading-5 font-semibold capitalize ${s === status ? "bg-brand-primary text-white" : "bg-bg-surface shadow-elevation-1"}`}>
            {s}
          </Link>
        ))}
      </nav>
      {(data ?? []).length === 0 && <p className="text-base leading-6 text-text-secondary">Nothing here.</p>}
      <ul className="flex flex-col gap-3">
        {(data ?? []).map((m) => (
          <li key={m.id} className="flex flex-col gap-2 rounded-3xl bg-bg-surface p-5 shadow-elevation-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="text-sm leading-5">
                <strong className="font-semibold">{m.name}</strong> · {m.contact} · {TOPIC[m.topic] ?? m.topic}
                <span className="block text-xs leading-4 text-text-secondary">{formatDateTime(m.created_at)}</span>
              </p>
              <form action={setMessageStatus}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="status" value={m.status === "open" ? "closed" : "open"} />
                <button type="submit" className="h-8 rounded-full bg-bg-subtle px-3 text-xs font-semibold hover:bg-border-default">
                  {m.status === "open" ? "Mark done" : "Reopen"}
                </button>
              </form>
            </div>
            <p className="text-sm leading-5 whitespace-pre-line text-text-primary">{m.message}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
