"use client";

import { useActionState } from "react";
import { FormMessage, SelectField, TextAreaField } from "@/components/ui/Fields";
import { InputField } from "@/components/ui/InputField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { NIGERIAN_STATES } from "@/lib/data/nafdac-alerts";
import { askExpert, type ScanState } from "../../actions";

export function ExpertForm({ scanId, name, state: savedState }: { scanId: string; name: string; state: string }) {
  const [state, action] = useActionState<ScanState, FormData>(askExpert, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="scan_id" value={scanId} />
      <FormMessage state={state?.message ? state : null} />
      <div className="grid gap-4 md:grid-cols-2">
        <InputField label="Your name" name="name" defaultValue={name} required maxLength={80} autoComplete="name" error={state?.errors?.name} />
        <InputField label="How should they reach you?" name="contact" required maxLength={200} placeholder="Phone, WhatsApp or email" error={state?.errors?.contact} />
        <SelectField label="State" name="state" defaultValue={savedState} error={state?.errors?.state} hint="So we can match you with someone nearby">
          <option value="">Choose your state</option>
          {NIGERIAN_STATES.map((s) => (
            <option key={s} value={s}>
              {s === "FCT" ? "FCT Abuja" : s}
            </option>
          ))}
        </SelectField>
      </div>
      <TextAreaField label="How much of the farm is affected? Anything else?" name="message" maxLength={1000} rows={3} error={state?.errors?.message} />
      <SubmitButton className="self-start" pendingLabel="Sending…">
        Send request
      </SubmitButton>
    </form>
  );
}
