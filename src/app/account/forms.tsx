"use client";

import { Download, Mail, Trash2, X } from "lucide-react";
import { useActionState, useRef } from "react";
import { FormMessage, SelectField, Toggle } from "@/components/ui/Fields";
import { InputField } from "@/components/ui/InputField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { NIGERIAN_STATES } from "@/lib/data/nafdac-alerts";
import {
  clearHistory,
  deleteAccount,
  updateLanguage,
  updateNotificationSettings,
  updatePrivacySettings,
  updateProfile,
  type SettingsState,
} from "./actions";

export function ProfileForm({ name, email, state: savedState }: { name: string; email: string; state: string | null }) {
  const [state, action] = useActionState<SettingsState, FormData>(updateProfile, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <InputField label="Name" name="display_name" defaultValue={name} required maxLength={80} autoComplete="name" hint="Not shown publicly" error={state?.errors?.display_name} />
        <InputField
          label="Email"
          name="email_display"
          defaultValue={email}
          readOnly
          aria-readonly
          icon={<Mail size={16} aria-hidden className="text-text-tertiary" />}
          hint="Used to sign in. To use a different email, contact us."
        />
        <SelectField label="State" name="state" defaultValue={savedState ?? ""} hint="Used for alerts near you" error={state?.errors?.state}>
          <option value="">Not set</option>
          {NIGERIAN_STATES.map((s) => (
            <option key={s} value={s}>
              {s === "FCT" ? "FCT Abuja" : s}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <FormMessage state={state?.ok || state?.message ? state : null} />
        <SubmitButton size="md" pendingLabel="Saving…">
          Save changes
        </SubmitButton>
      </div>
    </form>
  );
}

export function NotificationsForm({ alerts, reports, state: savedState }: { alerts: boolean; reports: boolean; state: string | null }) {
  const [state, action] = useActionState<SettingsState, FormData>(updateNotificationSettings, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <Toggle
        name="notify_alerts"
        label="Safety alerts"
        hint={`New alerts about products you've checked${savedState ? `, and alerts in ${savedState === "FCT" ? "FCT Abuja" : savedState}` : ""}`}
        defaultChecked={alerts}
      />
      <Toggle name="notify_reports" label="Updates on my reports" hint="When a moderator or the manufacturer responds" defaultChecked={reports} />
      <p className="text-xs leading-4 text-text-secondary">Notifications appear in the app, under the bell. Email and SMS aren&apos;t available yet.</p>
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <FormMessage state={state} />
        <SubmitButton size="md" variant="secondary" pendingLabel="Saving…">
          Save
        </SubmitButton>
      </div>
    </form>
  );
}

export function PrivacyForm({ saveHistory }: { saveHistory: boolean }) {
  const [state, action] = useActionState<SettingsState, FormData>(updatePrivacySettings, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <Toggle name="save_history" label="Keep my checks in History" hint="Off: new checks aren't linked to your account" defaultChecked={saveHistory} />
      <p className="text-xs leading-4 text-text-secondary">
        We never keep the photos from a check: they&apos;re used for the comparison and then discarded. Photos you add to a report are kept privately for
        the moderator.
      </p>
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <FormMessage state={state} />
        <SubmitButton size="md" variant="secondary" pendingLabel="Saving…">
          Save
        </SubmitButton>
      </div>
    </form>
  );
}

export function ClearHistoryForm() {
  const [state, action] = useActionState<SettingsState, FormData>(clearHistory, null);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("Clear your whole check history? Shared result links keep working.")) e.preventDefault();
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <SubmitButton size="md" variant="secondary" pendingLabel="Clearing…" icon={<Trash2 size={16} aria-hidden />}>
        Clear history
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function DownloadDataLink() {
  return (
    <a
      href="/account/export"
      download
      className="inline-flex h-10 items-center gap-2 rounded-full border border-border-default bg-bg-surface px-4 text-sm leading-5 font-semibold text-text-primary shadow-button-secondary hover:bg-bg-subtle"
    >
      <Download size={16} aria-hidden />
      Download my data
    </a>
  );
}

/** Figma: C-D37 · Delete account dialog (74:4450). */
export function DeleteAccount() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<SettingsState, FormData>(deleteAccount, null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm leading-5 font-semibold text-danger-fg hover:bg-danger-bg"
      >
        <X size={16} aria-hidden />
        Delete account
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        className="m-auto w-[calc(100%-40px)] max-w-md rounded-3xl bg-bg-surface p-6 shadow-elevation-3 backdrop:bg-bg-inverse/60"
      >
        <form action={action} className="flex flex-col gap-4">
          <h2 id="delete-title" className="text-2xl leading-8 tracking-[-0.8px] text-text-primary">
            Delete your account?
          </h2>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm leading-5 text-text-secondary">
            <li>Your profile, history, notifications and AgriScan scans are deleted.</li>
            <li>Reports still waiting for a moderator are deleted, with their photos.</li>
            <li>Reports a moderator already approved stay as anonymous evidence, without your name or photos.</li>
            <li>This can&apos;t be undone.</li>
          </ul>
          <InputField label="Type DELETE to confirm" name="confirm" autoComplete="off" required error={state?.errors?.confirm} />
          <FormMessage state={state?.message ? state : null} />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="inline-flex h-12 items-center justify-center rounded-full border border-border-default px-5 text-sm leading-5 font-semibold text-text-primary hover:bg-bg-subtle"
            >
              Keep my account
            </button>
            <SubmitButton className="bg-danger! shadow-none! hover:brightness-95" pendingLabel="Deleting…">
              Delete account
            </SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}

const LANGUAGES = [
  { id: "en", label: "English", available: true },
  { id: "pcm", label: "Naijá (Pidgin)", available: false },
  { id: "yo", label: "Yorùbá", available: false },
  { id: "ha", label: "Hausa", available: false },
  { id: "ig", label: "Igbo", available: false },
] as const;

/** Figma: C-M57 · Language. Only English is available so far. */
export function LanguageForm({ current }: { current: string }) {
  const [state, action] = useActionState<SettingsState, FormData>(updateLanguage, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Language</legend>
        {LANGUAGES.map((l) => (
          <label
            key={l.id}
            className={`flex items-center justify-between gap-3 rounded-2xl border border-border-default px-4 py-3 ${l.available ? "cursor-pointer has-checked:border-brand-primary" : "opacity-60"}`}
          >
            <span className="flex flex-col">
              <span className="text-sm leading-5 font-semibold text-text-primary">{l.label}</span>
              {!l.available && <span className="text-xs leading-4 text-text-secondary">Coming soon</span>}
            </span>
            <input type="radio" name="language" value={l.id} disabled={!l.available} defaultChecked={current === l.id} className="size-5 accent-brand-primary" />
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <FormMessage state={state} />
        <SubmitButton size="md" variant="secondary" pendingLabel="Saving…">
          Save
        </SubmitButton>
      </div>
    </form>
  );
}
