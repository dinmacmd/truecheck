import { History as HistoryIcon, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { clearHistory } from "@/app/account/actions";
import { Page, PageTitle } from "@/components/layout/AppShell";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireProfile } from "@/lib/auth";
import type { Outcome } from "@/lib/domain/outcome";
import { formatDateTime } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";

/* History: the signed-in person's checks, newest first. */

export const metadata: Metadata = { title: "History · TrueCheck" };

export default function HistoryPage() {
  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <PageTitle title="History">Your checks, newest first. Open one to see the evidence again or share it.</PageTitle>
        <Suspense fallback={<div aria-hidden className="h-80 rounded-3xl bg-bg-subtle" />}>
          <Checks />
        </Suspense>
      </div>
    </Page>
  );
}

async function removeOne(form: FormData) {
  "use server";
  await clearHistory(null, form);
}

async function Checks() {
  const { user, profile } = await requireProfile("/history");
  const { data } = await (await userClient())
    .from("checks")
    .select("id, created_at, product_name, batch_code, outcome")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);
  const checks = (data ?? []) as { id: string; created_at: string; product_name: string; batch_code: string | null; outcome: Outcome }[];
  return (
    <div className="flex flex-col gap-4">
      {!profile.saveHistory && (
        <Notice tone="neutral" title="History is off">
          New checks aren&apos;t saved to your account. Turn it on in{" "}
          <Link href="/account/privacy" className="font-semibold underline">
            Privacy and data
          </Link>
          .
        </Notice>
      )}
      {checks.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl bg-bg-surface px-6 py-12 text-center shadow-elevation-1">
          <span className="grid size-12 place-items-center rounded-2xl bg-brand-tint text-text-brand">
            <HistoryIcon size={22} aria-hidden />
          </span>
          <p className="text-base leading-6 font-semibold text-text-primary">No checks yet</p>
          <p className="max-w-sm text-sm leading-5 text-text-secondary">Checks you run while signed in appear here.</p>
          <ButtonLink href="/check">Start a check</ButtonLink>
        </div>
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-3xl bg-bg-surface shadow-elevation-1">
          {checks.map((c) => (
            <li key={c.id} className="flex items-center gap-3 border-b border-border-default px-4 py-3 last:border-b-0 md:px-5">
              <Link href={`/result/${c.id}`} className="flex min-w-0 flex-1 flex-col gap-1 py-1 hover:underline sm:flex-row sm:items-center sm:gap-4">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm leading-5 font-semibold text-text-primary">{c.product_name}</span>
                  <span className="text-xs leading-4 text-text-secondary">
                    {formatDateTime(c.created_at)}
                    {c.batch_code ? ` · Batch ${c.batch_code}` : ""}
                  </span>
                </span>
                <StatusBadge outcome={c.outcome} />
              </Link>
              <form action={removeOne}>
                <input type="hidden" name="check_id" value={c.id} />
                <button type="submit" aria-label={`Remove ${c.product_name} from history`} title="Remove from history" className="grid size-9 place-items-center rounded-full text-text-secondary hover:bg-bg-subtle hover:text-text-primary">
                  <X size={16} aria-hidden />
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
