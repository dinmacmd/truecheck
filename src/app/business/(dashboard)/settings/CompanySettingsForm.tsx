"use client";

import { useActionState } from "react";
import { FormMessage, SelectField, TextAreaField } from "@/components/ui/Fields";
import { InputField } from "@/components/ui/InputField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import type { CompanyDetails } from "@/lib/business";
import { updateCompany, type SettingsState } from "./actions";

export function CompanySettingsForm({ company, identityEditable }: { company: CompanyDetails; identityEditable: boolean }) {
  const [state, action] = useActionState<SettingsState, FormData>(updateCompany, null);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <InputField label="Company name" name="name" required maxLength={120} defaultValue={company.name} error={e.name} hint="How consumers know you" />
        <InputField label="Contact email" name="contact_email" type="email" required maxLength={200} defaultValue={company.contact_email ?? ""} error={e.contact_email} />
        <InputField label="Phone (optional)" name="phone" type="tel" maxLength={30} defaultValue={company.phone ?? ""} error={e.phone} />
        <InputField label="Website (optional)" name="website" type="url" maxLength={200} defaultValue={company.website ?? ""} placeholder="https://" error={e.website} />
        <TextAreaField label="Address (optional)" name="address" rows={2} maxLength={300} defaultValue={company.address ?? ""} error={e.address} className="md:col-span-2" />
      </div>
      {identityEditable && (
        <fieldset className="grid gap-4 border-t border-border-default pt-4 md:grid-cols-2">
          <legend className="sr-only">Verified details</legend>
          <InputField
            label="Name registered with NAFDAC"
            name="registered_name"
            required
            maxLength={160}
            defaultValue={company.registered_name ?? ""}
            error={e.registered_name}
            hint="Exactly as the holder appears in the Greenbook. Products that don't match it are removed."
            className="md:col-span-2"
          />
          <InputField label="CAC registration number" name="rc_number" maxLength={14} defaultValue={company.rc_number ?? ""} placeholder="RC 123456" error={e.rc_number} />
          <SelectField label="Your role" name="role_in_supply" required defaultValue={company.role_in_supply ?? ""} error={e.role_in_supply}>
            <option value="" disabled>
              Choose one
            </option>
            <option value="manufacturer">Manufacturer</option>
            <option value="brand_owner">Brand owner</option>
            <option value="importer">Importer</option>
            <option value="distributor">Distributor</option>
          </SelectField>
        </fieldset>
      )}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <FormMessage state={state?.message ? state : null} />
        <SubmitButton size="md" pendingLabel="Saving…">
          Save changes
        </SubmitButton>
      </div>
    </form>
  );
}
