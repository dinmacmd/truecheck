"use client";

import { useActionState } from "react";
import { CopyButton } from "@/components/ui/CopyButton";
import { FormMessage } from "@/components/ui/Fields";
import { InputField } from "@/components/ui/InputField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { createApiKey, createWebhook, testWebhook, type SecretState } from "./actions";

function ShownOnce({ state }: { state: SecretState }) {
  if (!state?.ok || !state.secret) return <FormMessage state={state?.message ? state : null} />;
  return (
    <div role="status" className="flex flex-col gap-2 rounded-2xl bg-verified-bg p-4">
      <p className="text-sm leading-5 font-semibold text-verified">{state.message}</p>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-bg-surface px-3 py-2 font-mono text-xs leading-5 whitespace-nowrap">{state.secret}</code>
        <CopyButton value={state.secret} />
      </div>
    </div>
  );
}

export function CreateKeyForm() {
  const [state, action] = useActionState<SecretState, FormData>(createApiKey, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <InputField label="Key name" name="name" maxLength={60} required placeholder="e.g. Warehouse system" error={state?.errors?.name} className="min-w-0 flex-1" />
        <SubmitButton size="md" pendingLabel="Creating…" className="mb-px">
          Create key
        </SubmitButton>
      </div>
      <ShownOnce state={state} />
    </form>
  );
}

export function CreateWebhookForm({ events }: { events: [string, string][] }) {
  const [state, action] = useActionState<SecretState, FormData>(createWebhook, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <InputField label="Endpoint URL" name="url" type="url" inputMode="url" required maxLength={500} placeholder="https://example.com/truecheck" error={state?.errors?.url} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm leading-5 font-medium text-text-primary">Events</legend>
        {events.map(([key, label]) => (
          <label key={key} className="flex items-start gap-3 text-sm leading-5">
            <input type="checkbox" name="events" value={key} defaultChecked className="mt-1 accent-brand-primary" />
            <span>
              <code className="font-mono text-xs">{key}</code>
              <span className="block text-xs leading-4 text-text-secondary">{label}</span>
            </span>
          </label>
        ))}
        {state?.errors?.events && <p className="text-xs leading-4 text-danger-fg">{state.errors.events}</p>}
      </fieldset>
      <div className="flex justify-end">
        <SubmitButton size="md" pendingLabel="Saving…">
          Add webhook
        </SubmitButton>
      </div>
      <ShownOnce state={state} />
    </form>
  );
}

export function TestWebhookButton({ webhookId }: { webhookId: string }) {
  const [state, action] = useActionState<SecretState, FormData>(testWebhook, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="webhook_id" value={webhookId} />
      <SubmitButton size="md" variant="secondary" pendingLabel="Sending…">
        Send test event
      </SubmitButton>
      {state?.message && <span className={`text-xs leading-4 ${state.ok ? "text-verified" : "text-danger-fg"}`}>{state.message}</span>}
    </form>
  );
}
