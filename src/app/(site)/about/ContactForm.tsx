"use client";

import { useActionState } from "react";
import { InputField } from "@/components/ui/InputField";
import { Notice } from "@/components/ui/Notice";
import { buttonClasses } from "@/components/ui/Button";
import { sendContactMessage, type ContactState } from "./actions";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactMessage, null);
  if (state?.ok) {
    return (
      <div className="rounded-[28px] bg-bg-surface p-6 md:p-8">
        <Notice tone="success" title="Message sent">
          {state.message}
        </Notice>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-5 rounded-[28px] bg-bg-surface p-6 text-text-primary md:p-8" noValidate>
      <InputField label="Your name" name="name" autoComplete="name" required maxLength={80} error={state?.errors?.name} />
      <InputField label="Email or phone" name="contact" autoComplete="email" required maxLength={200} error={state?.errors?.contact} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="topic" className="text-sm leading-5 font-medium">
          What&apos;s it about?
        </label>
        <select id="topic" name="topic" defaultValue="general" className="h-12 rounded-xl border border-border-strong bg-bg-surface px-3.5 text-base leading-6">
          <option value="general">General question</option>
          <option value="business">Business or regulator</option>
          <option value="report">A problem with a report or alert</option>
          <option value="press">Press</option>
        </select>
        {state?.errors?.topic && <p className="text-xs leading-4 text-danger-fg">{state.errors.topic}</p>}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="message" className="text-sm leading-5 font-medium">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={4}
          maxLength={2000}
          aria-invalid={!!state?.errors?.message || undefined}
          className={`rounded-xl border bg-bg-surface px-3.5 py-3 text-base leading-6 outline-none focus:outline-3 focus:outline-offset-2 focus:outline-brand-secondary ${
            state?.errors?.message ? "border-danger" : "border-border-strong"
          }`}
        />
        {state?.errors?.message && <p className="text-xs leading-4 text-danger-fg">{state.errors.message}</p>}
      </div>
      {/* Honeypot for bots: hidden from people and screen readers. */}
      <div aria-hidden className="hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {state && !state.ok && !state.errors && <Notice tone="danger">{state.message}</Notice>}
      <button type="submit" disabled={pending} className={buttonClasses({ size: "lg", full: true })}>
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
