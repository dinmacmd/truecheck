import type { Metadata } from "next";
import { Suspense } from "react";
import { Panel } from "@/components/ui/Fields";
import { requireProfile } from "@/lib/auth";
import { SettingsSkeleton } from "../SettingsSkeleton";
import { LanguageForm } from "../forms";

/* Figma: C-M57 · Language (76:4975) */

export const metadata: Metadata = { title: "Language · TrueCheck" };

export default function LanguagePage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <Body />
    </Suspense>
  );
}

async function Body() {
  const { profile } = await requireProfile("/account/language");
  return (
    <Panel aria-labelledby="t">
      <h2 id="t" className="mb-1 text-lg leading-6 font-semibold text-text-primary">
        Language
      </h2>
      <p className="mb-4 text-sm leading-5 text-text-secondary">TrueCheck is in English for now. We&apos;re translating it into Pidgin, Yorùbá, Hausa and Igbo.</p>
      <LanguageForm current={profile.language} />
    </Panel>
  );
}
