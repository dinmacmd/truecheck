"use client";

import { FileUp } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { FormMessage, SelectField } from "@/components/ui/Fields";
import { InputField } from "@/components/ui/InputField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { acceptInvite, createCompany, submitVerification, type BizState } from "./actions";

export function CompanyForm({ email }: { email: string }) {
  const [state, action] = useActionState<BizState, FormData>(createCompany, null);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-7">
      <FormMessage state={state?.message ? state : null} />
      <div className="grid gap-4 md:grid-cols-2">
        <InputField label="Company name" name="name" required maxLength={120} autoComplete="organization" error={e.name} hint="How consumers know you" />
        <InputField
          label="Name registered with NAFDAC"
          name="registered_name"
          required
          maxLength={160}
          error={e.registered_name}
          hint="Exactly as the holder appears in the Greenbook. Used to match your products."
        />
        <InputField label="CAC registration number" name="rc_number" maxLength={14} placeholder="RC 123456" error={e.rc_number} />
        <SelectField label="Your role" name="role_in_supply" required defaultValue="" error={e.role_in_supply}>
          <option value="" disabled>
            Choose one
          </option>
          <option value="manufacturer">Manufacturer</option>
          <option value="brand_owner">Brand owner</option>
          <option value="importer">Importer</option>
          <option value="distributor">Distributor</option>
        </SelectField>
        <InputField label="Work email" name="contact_email" type="email" required defaultValue={email} autoComplete="email" error={e.contact_email} />
        <InputField label="Phone (optional)" name="phone" type="tel" maxLength={30} autoComplete="tel" error={e.phone} />
        <InputField label="Website (optional)" name="website" type="url" maxLength={200} placeholder="https://" error={e.website} />
      </div>
      <p className="text-xs leading-4 text-text-secondary">
        Starter is free while payments are off. See{" "}
        <Link href="/for-business#pricing" className="underline">
          plans
        </Link>
        .
      </p>
      <SubmitButton className="self-start" pendingLabel="Creating…">
        Create business account
      </SubmitButton>
    </form>
  );
}

function DocField({ name, label, hint, error }: { name: string; label: string; hint: string; error?: string }) {
  const [file, setFile] = useState<string | null>(null);
  return (
    <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed p-4 ${error ? "border-danger" : file ? "border-verified" : "border-border-default"} focus-within:outline-3 focus-within:outline-brand-secondary`}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-tint text-text-brand">
        <FileUp size={18} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm leading-5 font-semibold text-text-primary">{label}</span>
        <span className="truncate text-xs leading-4 text-text-secondary">{file ?? hint}</span>
        {error && <span className="text-xs leading-4 text-danger-fg">{error}</span>}
      </span>
      <input type="file" name={name} accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ? `${e.target.files[0].name} · ${(e.target.files[0].size / 1_000_000).toFixed(1)} MB` : null)} />
      <span className="text-sm leading-5 font-semibold text-text-brand">{file ? "Change" : "Choose file"}</span>
    </label>
  );
}

export function VerificationForm() {
  const [state, action] = useActionState<BizState, FormData>(submitVerification, null);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-7">
      <FormMessage state={state?.message ? state : null} />
      <DocField name="cac" label="CAC certificate" hint="PDF or photo, up to 3 MB" error={e.cac} />
      <DocField name="brand" label="Proof of brand ownership" hint="Trademark or NAFDAC certificate" error={e.brand} />
      <DocField name="id" label="Representative's ID" hint="Passport, NIN slip or driver's licence" error={e.id} />
      <label className="flex items-start gap-2.5 text-sm leading-5 text-text-primary">
        <input type="checkbox" name="confirm" className="mt-0.5 size-4 accent-brand-primary" />
        <span>I&apos;m allowed to act for this company, and these documents are genuine.</span>
      </label>
      {e.confirm && <p className="text-xs leading-4 text-danger-fg">{e.confirm}</p>}
      <p className="text-xs leading-4 text-text-secondary">Documents are stored privately and only TrueCheck&apos;s reviewers can open them.</p>
      <SubmitButton className="self-start" pendingLabel="Uploading…">
        Submit for review
      </SubmitButton>
    </form>
  );
}

export function AcceptInviteForm({ inviteId, company, role }: { inviteId: string; company: string; role: string }) {
  const [state, action] = useActionState<BizState, FormData>(acceptInvite, null);
  return (
    <form action={action} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-bg-surface p-4 shadow-elevation-1">
      <input type="hidden" name="invite_id" value={inviteId} />
      <span className="flex flex-col">
        <span className="text-base leading-6 font-semibold text-text-primary">{company}</span>
        <span className="text-sm leading-5 text-text-secondary capitalize">Join as {role}</span>
      </span>
      <SubmitButton size="md" pendingLabel="Joining…">
        Join team
      </SubmitButton>
      {state?.message && (
        <div className="w-full">
          <FormMessage state={state} />
        </div>
      )}
    </form>
  );
}
