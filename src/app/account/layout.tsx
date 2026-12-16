import { LogOut } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/(auth)/actions";
import { Page } from "@/components/layout/AppShell";
import { getMyCompanies, getProfile } from "@/lib/auth";
import { AccountNav, ExtraLink, NAV_ITEM } from "./AccountNav";

/* Figma: C-D36 · Profile and settings (74:4262), C-M56–C-M60 */

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary md:text-[40px] md:leading-[44px] md:tracking-[-2.6px]">Settings</h1>
        <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <AccountNav
            extra={
              <Suspense fallback={null}>
                <RoleLinks />
              </Suspense>
            }
            signOut={
              <form action={signOut}>
                <button type="submit" className={`${NAV_ITEM} w-full`}>
                  <LogOut size={16} aria-hidden />
                  Sign out
                </button>
              </form>
            }
          />
          <div className="flex min-w-0 flex-col gap-5">{children}</div>
        </div>
      </div>
    </Page>
  );
}

async function RoleLinks() {
  const [profile, companies] = await Promise.all([getProfile(), getMyCompanies()]);
  return (
    <>
      {companies[0] ? <ExtraLink href="/business" label={companies[0].name} kind="business" /> : <ExtraLink href="/business/sign-up" label="Business account" kind="business" />}
      {profile?.isAdmin && <ExtraLink href="/admin" label="Admin" kind="admin" />}
    </>
  );
}
