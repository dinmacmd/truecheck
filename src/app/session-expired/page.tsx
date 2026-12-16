import { Clock } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Page } from "@/components/layout/AppShell";
import { SystemState } from "@/components/layout/SystemState";
import { ButtonLink } from "@/components/ui/Button";
import { safeNext } from "@/lib/auth";

/* Figma: C-D41 · Session expired (74:4753), C-M63 */

export const metadata: Metadata = { title: "Please sign in again · TrueCheck" };

export default function SessionExpiredPage({ searchParams }: PageProps<"/session-expired">) {
  return (
    <Page narrow>
      <SystemState mark={<Clock size={30} aria-hidden />} title="Please sign in again" actions={<Suspense fallback={<SignInLink next="/app" />}><Actions searchParams={searchParams} /></Suspense>}>
        You were signed out, either because it&apos;s been a while or because you signed out on another device. Sign in to carry on where you were.
      </SystemState>
    </Page>
  );
}

async function Actions({ searchParams }: { searchParams: PageProps<"/session-expired">["searchParams"] }) {
  const sp = await searchParams;
  return <SignInLink next={safeNext(typeof sp.next === "string" ? sp.next : null)} />;
}

function SignInLink({ next }: { next: string }) {
  return (
    <>
      <ButtonLink href={`/sign-in?next=${encodeURIComponent(next)}`} size="lg">
        Sign in
      </ButtonLink>
      <ButtonLink href="/app" size="lg" variant="secondary">
        Continue without an account
      </ButtonLink>
    </>
  );
}
