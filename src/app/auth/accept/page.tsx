import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/layout/AppShell";
import { safeNext } from "@/lib/auth";
import { AcceptSession } from "./AcceptSession";

/** Landing page for team invitations and sign-in links sent by the server. */

export const metadata: Metadata = { title: "Signing in · TrueCheck", robots: { index: false } };

export default function AcceptPage({ searchParams }: PageProps<"/auth/accept">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-6 py-12">
      <Logo />
      <Suspense fallback={<p className="text-base leading-6 text-text-secondary">Signing you in…</p>}>
        <Accept searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Accept({ searchParams }: { searchParams: PageProps<"/auth/accept">["searchParams"] }) {
  const sp = await searchParams;
  return <AcceptSession next={safeNext(typeof sp.next === "string" ? sp.next : null, "/app")} />;
}
