import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/layout/AppShell";
import { requireProfile, safeNext } from "@/lib/auth";
import { OnboardingForm } from "./OnboardingForm";

/* Figma: C-D35 · Onboarding (73:4433) and C-D38 · Location permission (74:4593), as one step. */

export const metadata: Metadata = { title: "Welcome · TrueCheck" };

export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg-canvas">
      <header className="px-5 py-4 md:px-10">
        <Logo href="/app" />
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 pt-4 pb-16">
        <div className="flex flex-col gap-2">
          <p className="label-mono text-brand-secondary">Welcome to TrueCheck</p>
          <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary md:text-[40px] md:leading-[44px]">What will you check most?</h1>
          <p className="text-base leading-6 text-text-secondary">We&apos;ll put these first on your home screen. You can use everything either way.</p>
        </div>
        <Suspense fallback={<div aria-hidden className="h-96 rounded-3xl bg-bg-subtle" />}>
          <Onboarding searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function Onboarding({ searchParams }: { searchParams: PageProps<"/welcome">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null, "/app");
  const { profile } = await requireProfile(`/welcome?next=${encodeURIComponent(next)}`);
  return <OnboardingForm next={next} interests={profile.interests} state={profile.state} notifyAlerts={profile.notifyAlerts} />;
}
