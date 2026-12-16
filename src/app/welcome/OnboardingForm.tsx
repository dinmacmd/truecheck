"use client";

import { MapPin, Pill, ShieldCheck, Sprout } from "lucide-react";
import { useActionState } from "react";
import { completeOnboarding, type SettingsState } from "@/app/account/actions";
import { FormMessage, SelectField, Toggle } from "@/components/ui/Fields";
import { SubmitButton } from "@/components/ui/SubmitButton";
import type { Interest } from "@/lib/auth";
import { NIGERIAN_STATES } from "@/lib/data/nafdac-alerts";

const CHOICES: { id: Interest; title: string; body: string; icon: typeof Pill }[] = [
  { id: "products", title: "Everyday products", body: "Skincare, food, drinks and electronics", icon: ShieldCheck },
  { id: "medicines", title: "Medicines", body: "Registration, expiry and recalls", icon: Pill },
  { id: "crops", title: "Crops", body: "Spot diseases and ask an expert", icon: Sprout },
];

export function OnboardingForm({ next, interests, state: savedState, notifyAlerts }: { next: string; interests: Interest[]; state: string | null; notifyAlerts: boolean }) {
  const [state, action] = useActionState<SettingsState, FormData>(completeOnboarding, null);
  return (
    <form action={action} className="flex flex-col gap-8">
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state?.ok ? null : state} />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm leading-5 font-semibold text-text-primary">Choose any that apply</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {CHOICES.map((c) => (
            <label
              key={c.id}
              className="group relative flex cursor-pointer flex-col gap-3 rounded-2xl border-2 border-transparent bg-bg-surface p-4 shadow-elevation-1 has-checked:border-brand-primary has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-secondary"
            >
              <input type="checkbox" name="interests" value={c.id} defaultChecked={interests.includes(c.id)} className="absolute top-4 right-4 size-5 accent-brand-primary" />
              <span className="grid size-10 place-items-center rounded-xl bg-brand-tint text-text-brand">
                <c.icon size={20} aria-hidden />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-base leading-6 font-semibold text-text-primary">{c.title}</span>
                <span className="text-sm leading-5 text-text-secondary">{c.body}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className="flex flex-col gap-4 rounded-3xl bg-bg-surface p-5 shadow-elevation-1" aria-labelledby="near-you">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-accent text-text-brand">
            <MapPin size={20} aria-hidden />
          </span>
          <div className="flex flex-col gap-0.5">
            <h2 id="near-you" className="text-lg leading-6 font-semibold text-text-primary">
              See alerts near you
            </h2>
            <p className="text-sm leading-5 text-text-secondary">
              We use your state, not your exact location, to show recalls and fake products reported nearby.
            </p>
          </div>
        </div>
        <SelectField label="Your state" name="state" defaultValue={savedState ?? ""} error={state?.errors?.state} hint="You can change this any time in Settings.">
          <option value="">I&apos;d rather not say</option>
          {NIGERIAN_STATES.map((s) => (
            <option key={s} value={s}>
              {s === "FCT" ? "FCT Abuja" : s}
            </option>
          ))}
        </SelectField>
        <Toggle name="notify_alerts" label="Tell me about alerts for my state" hint="In the app, under Notifications" defaultChecked={notifyAlerts} />
      </section>

      <div className="flex flex-col gap-2">
        <p className="text-sm leading-5 text-text-secondary">Language: English. Hausa, Igbo, Yoruba and Pidgin are coming soon.</p>
        <SubmitButton full pendingLabel="Saving…">
          Continue
        </SubmitButton>
      </div>
    </form>
  );
}
