"use client";

import { ShieldAlert } from "lucide-react";
import { useActionState, useState } from "react";
import { FormMessage, TextAreaField } from "@/components/ui/Fields";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { confirmCounterfeit, updateInvestigation, type InvestigationState } from "../actions";

const OPTIONS = [
  { value: "investigating", label: "Investigating", hint: "You're looking into it. The reporter sees that you are." },
  { value: "genuine", label: "Genuine", hint: "The item is yours and genuine. Explain how you know." },
  { value: "closed", label: "Close", hint: "Nothing more to do, e.g. not enough to go on." },
] as const;

export function InvestigationForm({ reportId, current }: { reportId: string; current: string }) {
  const [state, action] = useActionState<InvestigationState, FormData>(updateInvestigation, null);
  const [choice, setChoice] = useState<string>(OPTIONS.some((o) => o.value === current) ? current : "investigating");
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="report_id" value={reportId} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm leading-5 font-medium text-text-primary">Status</legend>
        {OPTIONS.map((o) => (
          <label key={o.value} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 ${choice === o.value ? "border-brand-primary bg-brand-tint" : "border-border-default"}`}>
            <input type="radio" name="company_status" value={o.value} checked={choice === o.value} onChange={() => setChoice(o.value)} className="mt-1 accent-brand-primary" />
            <span className="flex flex-col">
              <span className="text-sm leading-5 font-semibold text-text-primary">{o.label}</span>
              <span className="text-xs leading-4 text-text-secondary">{o.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <TextAreaField
        label={choice === "investigating" ? "Message to the reporter (optional)" : "Message to the reporter"}
        name="note"
        maxLength={2000}
        rows={3}
        error={state?.errors?.note}
        hint="The reporter sees this on their report. Don't include personal details."
      />
      <div className="flex flex-wrap items-center justify-end gap-3">
        <FormMessage state={state?.message ? state : null} />
        <SubmitButton size="md" pendingLabel="Saving…">
          Save update
        </SubmitButton>
      </div>
    </form>
  );
}

export function ConfirmCounterfeitForm({ reportId, companyName, productName, batch }: { reportId: string; companyName: string; productName: string; batch: string }) {
  const [state, action] = useActionState<InvestigationState, FormData>(confirmCounterfeit, null);
  const [open, setOpen] = useState(false);
  if (state?.ok) return <FormMessage state={state} />;
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 w-fit items-center gap-2 rounded-full border border-danger px-5 text-sm leading-5 font-semibold text-danger-fg hover:bg-danger-bg"
      >
        <ShieldAlert size={16} aria-hidden /> Confirm counterfeit…
      </button>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4 rounded-2xl border border-danger bg-danger-bg/40 p-4">
      <input type="hidden" name="report_id" value={reportId} />
      <div className="flex flex-col gap-1 text-sm leading-5">
        <p className="font-semibold text-text-primary">
          Confirm {productName}, batch <span className="font-mono">{batch}</span>, is counterfeit
        </p>
        <p className="text-text-secondary">
          Every TrueCheck check of this batch will then show <strong>Confirmed counterfeit</strong>, a public alert naming {companyName} as the
          source is published, and people who checked this product are told. Only confirm what you have established.
        </p>
      </div>
      <TextAreaField label="How do you know?" name="evidence" required minLength={10} maxLength={2000} rows={3} error={state?.errors?.evidence} hint="Kept on record with your confirmation. Not shown to the public or the reporter." />
      <label className="flex items-start gap-3 text-sm leading-5 text-text-primary">
        <input type="checkbox" name="attest" required className="mt-1 accent-brand-primary" />
        <span>
          I confirm this item was not produced or distributed by {companyName}.
          {state?.errors?.attest && <span className="block text-xs leading-4 text-danger-fg">{state.errors.attest}</span>}
        </span>
      </label>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <FormMessage state={state?.message ? state : null} />
        <button type="button" onClick={() => setOpen(false)} className="h-10 rounded-full px-4 text-sm font-semibold text-text-secondary hover:bg-bg-surface">
          Cancel
        </button>
        <SubmitButton size="md" pendingLabel="Confirming…" className="!bg-danger-fg !text-white">
          Confirm counterfeit
        </SubmitButton>
      </div>
    </form>
  );
}
