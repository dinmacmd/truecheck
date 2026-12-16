import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin · TrueCheck", robots: { index: false } };

export default function AdminPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary">Waiting for you</h1>
      <Suspense fallback={<div aria-hidden className="h-32 animate-pulse rounded-3xl bg-bg-subtle" />}>
        <Counts />
      </Suspense>
    </div>
  );
}

async function Counts() {
  await requireAdmin("/admin");
  const admin = adminClient();
  const head = { count: "exact" as const, head: true };
  const [companies, reports, messages, experts] = await Promise.all([
    admin.from("companies").select("id", head).eq("status", "pending"),
    admin.from("reports").select("id", head).eq("status", "pending"),
    admin.from("contact_messages").select("id", head).eq("status", "open"),
    admin.from("expert_requests").select("id", head).eq("status", "open"),
  ]);
  const tiles = [
    { href: "/admin/companies", label: "Companies to verify", n: companies.count ?? 0 },
    { href: "/admin/reports", label: "Reports to moderate", n: reports.count ?? 0 },
    { href: "/admin/messages", label: "Open messages", n: messages.count ?? 0 },
    { href: "/admin/experts", label: "Open expert requests", n: experts.count ?? 0 },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {tiles.map((t) => (
        <Link key={t.href} href={t.href} className="flex flex-col gap-1.5 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 hover:bg-bg-subtle">
          <span className="text-sm leading-5 text-text-secondary">{t.label}</span>
          <span className="font-display text-[32px] leading-10 tracking-[-1.2px] text-text-primary">{t.n}</span>
        </Link>
      ))}
    </div>
  );
}
