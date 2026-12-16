import { BadgeCheck, Clock, LogOut } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/(auth)/actions";
import { Logo } from "@/components/layout/AppShell";
import { getMyCompanies, getProfile, getSessionUser } from "@/lib/auth";
import { initials } from "@/lib/format";
import { adminClient } from "@/lib/supabase/server";
import { BusinessNav } from "./BusinessNav";

/* Figma: business dashboard shell (B-D01 38:9): dark sidebar, company at the top, the person at the bottom. */

export default function BusinessLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg-canvas lg:flex-row">
      <aside className="flex shrink-0 flex-col gap-5 bg-bg-inverse px-4 py-4 text-white lg:sticky lg:top-0 lg:h-dvh lg:w-[264px] lg:gap-6 lg:py-6">
        <div className="flex items-center justify-between gap-2 px-1">
          <Logo inverse href="/business" />
          <Link href="/app" className="text-xs leading-4 font-medium text-white/60 hover:text-white lg:hidden">
            Consumer app
          </Link>
        </div>
        <Suspense fallback={<div className="h-14 rounded-2xl bg-white/5" />}>
          <CompanyCard />
        </Suspense>
        <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
          <BusinessNav
            reportsBadge={
              <Suspense fallback={null}>
                <ReportsBadge />
              </Suspense>
            }
          />
        </div>
        <div className="mt-auto hidden flex-col gap-3 lg:flex">
          <Link href="/app" className="px-3 text-xs leading-4 font-medium text-white/60 hover:text-white">
            Open the consumer app
          </Link>
          <Suspense fallback={<div className="h-12 rounded-2xl bg-white/5" />}>
            <Person />
          </Suspense>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-6 md:px-8 lg:px-10 lg:py-8">{children}</main>
    </div>
  );
}

async function CompanyCard() {
  const company = (await getMyCompanies())[0];
  if (!company) return null;
  return (
    <Link href="/business/settings" className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 hover:bg-white/10">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#f5e9df] text-xs font-bold text-bg-inverse">{initials(company.name)}</span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm leading-5 font-semibold">{company.name}</span>
        {company.status === "verified" ? (
          <span className="flex items-center gap-1 text-xs leading-4 text-brand-accent">
            <BadgeCheck size={12} aria-hidden /> Verified
          </span>
        ) : (
          <span className="flex items-center gap-1 text-xs leading-4 text-white/60">
            <Clock size={12} aria-hidden /> {company.status === "pending" ? "Verification pending" : company.status === "rejected" ? "Verification declined" : "Not verified yet"}
          </span>
        )}
      </span>
    </Link>
  );
}

/** Reports waiting for the company's decision. */
async function ReportsBadge() {
  const company = (await getMyCompanies())[0];
  if (!company || company.status !== "verified") return null;
  const { count } = await adminClient().from("reports").select("id", { count: "exact", head: true }).eq("company_id", company.id).eq("status", "approved").eq("company_status", "new");
  if (!count) return null;
  return <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-accent px-1.5 text-[11px] font-bold text-bg-inverse">{count > 99 ? "99+" : count}</span>;
}

async function Person() {
  const user = await getSessionUser();
  if (!user) return null;
  const [profile, companies] = await Promise.all([getProfile(), getMyCompanies()]);
  const role = companies[0]?.role;
  return (
    <div className="flex items-center gap-3 rounded-2xl px-2 py-1">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-secondary text-xs font-semibold">{initials(profile?.displayName, user.email)}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm leading-5 font-semibold">{profile?.displayName || user.email}</span>
        {role && <span className="text-xs leading-4 text-white/60 capitalize">{role}</span>}
      </span>
      <form action={signOut}>
        <button type="submit" aria-label="Sign out" title="Sign out" className="grid size-9 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
          <LogOut size={16} aria-hidden />
        </button>
      </form>
    </div>
  );
}
