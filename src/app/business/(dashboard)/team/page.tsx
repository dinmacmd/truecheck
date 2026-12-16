import type { Metadata } from "next";
import { Suspense } from "react";
import { BizCard, BizHeader, Skeleton } from "@/components/business/BizUi";
import { requireCompany } from "@/lib/auth";
import { memberEmails } from "@/lib/business";
import { formatDate, initials } from "@/lib/format";
import { adminClient } from "@/lib/supabase/server";
import { changeRole, removeMember, revokeInvite } from "./actions";
import { InviteForm } from "./InviteForm";

/* Figma: B-D08 · Team (39:610) */

export const metadata: Metadata = { title: "Team · TrueCheck for Business" };

const ROLE_HINT = {
  owner: "Everything, including roles and API keys",
  admin: "Products, reports, team and integrations",
  member: "Products and reports",
} as const;

export default function TeamPage() {
  return (
    <>
      <BizHeader title="Team">People who can use this business account.</BizHeader>
      <Suspense fallback={<Skeleton />}>
        <Team />
      </Suspense>
    </>
  );
}

async function Team() {
  const { user, company } = await requireCompany("/business/team");
  const admin = adminClient();
  const manage = company.role === "owner" || company.role === "admin";
  const [{ data: members }, { data: invites }] = await Promise.all([
    admin.from("company_members").select("user_id, role, created_at").eq("company_id", company.id).order("created_at"),
    manage
      ? admin.from("company_invites").select("id, email, role, created_at, expires_at").eq("company_id", company.id).is("accepted_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { id: string; email: string; role: string; created_at: string; expires_at: string }[] }),
  ]);
  const rows = (members ?? []) as { user_id: string; role: "owner" | "admin" | "member"; created_at: string }[];
  const emails = await memberEmails(rows.map((m) => m.user_id));
  const { data: profiles } = await admin.from("profiles").select("id, display_name").in("id", rows.map((m) => m.user_id));
  const names = new Map((profiles ?? []).map((p) => [p.id as string, (p.display_name as string | null) ?? ""]));

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      <BizCard title={`Members (${rows.length})`}>
        <ul className="flex flex-col divide-y divide-border-default">
          {rows.map((m) => {
            const email = emails.get(m.user_id) ?? "";
            const name = names.get(m.user_id) || email;
            const self = m.user_id === user.id;
            const canRemove = !self && m.role !== "owner" && (company.role === "owner" || (company.role === "admin" && m.role === "member"));
            return (
              <li key={m.user_id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-tint text-xs font-semibold text-text-brand">{initials(name, email)}</span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm leading-5 font-semibold text-text-primary">
                    {name}
                    {self && <span className="font-normal text-text-secondary"> (you)</span>}
                  </span>
                  <span className="truncate text-xs leading-4 text-text-secondary">
                    {email !== name ? `${email} · ` : ""}since {formatDate(m.created_at)}
                  </span>
                </span>
                {company.role === "owner" && !self && m.role !== "owner" ? (
                  <form action={changeRole} className="flex items-center gap-2">
                    <input type="hidden" name="user_id" value={m.user_id} />
                    <input type="hidden" name="role" value={m.role === "admin" ? "member" : "admin"} />
                    <span className="text-sm leading-5 capitalize">{m.role}</span>
                    <button type="submit" className="text-xs leading-4 font-semibold text-text-brand hover:underline">
                      Make {m.role === "admin" ? "member" : "admin"}
                    </button>
                  </form>
                ) : (
                  <span className="text-sm leading-5 capitalize" title={ROLE_HINT[m.role]}>
                    {m.role}
                  </span>
                )}
                {canRemove && (
                  <form action={removeMember}>
                    <input type="hidden" name="user_id" value={m.user_id} />
                    <button type="submit" className="h-8 rounded-full px-3 text-xs font-semibold text-danger-fg hover:bg-danger-bg" aria-label={`Remove ${name}`}>
                      Remove
                    </button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
        <dl className="grid gap-1 rounded-2xl bg-bg-subtle p-4 text-xs leading-4">
          {(Object.keys(ROLE_HINT) as (keyof typeof ROLE_HINT)[]).map((r) => (
            <div key={r} className="flex gap-2">
              <dt className="w-14 font-semibold capitalize">{r}</dt>
              <dd className="text-text-secondary">{ROLE_HINT[r]}</dd>
            </div>
          ))}
        </dl>
      </BizCard>

      {manage ? (
        <div className="flex flex-col gap-4">
          <BizCard title="Invite someone">
            <InviteForm canInviteAdmins={company.role === "owner"} />
            <p className="text-xs leading-4 text-text-tertiary">They get an email with a link. If they&apos;re new to TrueCheck, they choose a password first.</p>
          </BizCard>
          <BizCard title="Open invitations">
            {(invites ?? []).length === 0 ? (
              <p className="text-sm leading-5 text-text-secondary">None.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border-default">
                {(invites ?? []).map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm leading-5 font-semibold text-text-primary">{i.email}</span>
                      <span className="text-xs leading-4 text-text-secondary capitalize">
                        {i.role} · until {formatDate(i.expires_at)}
                      </span>
                    </span>
                    <form action={revokeInvite}>
                      <input type="hidden" name="invite_id" value={i.id} />
                      <button type="submit" className="h-8 rounded-full px-3 text-xs font-semibold text-danger-fg hover:bg-danger-bg">
                        Cancel
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </BizCard>
        </div>
      ) : (
        <BizCard title="Invite someone">
          <p className="text-sm leading-5 text-text-secondary">Ask your company&apos;s owner or an admin to invite people.</p>
        </BizCard>
      )}
    </div>
  );
}
