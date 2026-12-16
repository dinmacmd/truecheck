"use client";

import { useActionState } from "react";
import { FormMessage, TextAreaField } from "@/components/ui/Fields";
import { InputField } from "@/components/ui/InputField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { approveCompany, approveReport, rejectCompany, rejectReport, type AdminState } from "./actions";

export function CompanyDecision({ companyId, registeredName }: { companyId: string; registeredName: string }) {
  const [approved, approve] = useActionState<AdminState, FormData>(approveCompany, null);
  const [rejected, reject] = useActionState<AdminState, FormData>(rejectCompany, null);
  const done = approved?.ok ? approved : rejected?.ok ? rejected : null;
  if (done) return <FormMessage state={done} />;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <form action={approve} className="flex flex-col gap-3 rounded-2xl bg-verified-bg/50 p-4">
        <input type="hidden" name="company_id" value={companyId} />
        <InputField label="NAFDAC holder name" name="registered_name" required maxLength={160} defaultValue={registeredName} hint="Correct it if the documents show a different holder name. Products that don't match are released." />
        <TextAreaField label="Note to the company (optional)" name="note" rows={2} maxLength={2000} />
        <FormMessage state={approved} />
        <SubmitButton size="md" pendingLabel="Approving…">
          Approve
        </SubmitButton>
      </form>
      <form action={reject} className="flex flex-col gap-3 rounded-2xl bg-danger-bg/50 p-4">
        <input type="hidden" name="company_id" value={companyId} />
        <TextAreaField label="What needs fixing" name="note" rows={4} required minLength={10} maxLength={2000} hint="The company sees this." />
        <FormMessage state={rejected} />
        <SubmitButton size="md" variant="secondary" pendingLabel="Saving…">
          Decline
        </SubmitButton>
      </form>
    </div>
  );
}

export function ReportDecision({ reportId }: { reportId: string }) {
  const [approved, approve] = useActionState<AdminState, FormData>(approveReport, null);
  const [rejected, reject] = useActionState<AdminState, FormData>(rejectReport, null);
  const done = approved?.ok ? approved : rejected?.ok ? rejected : null;
  if (done) return <FormMessage state={done} />;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <form action={approve} className="flex flex-col gap-3 rounded-2xl bg-verified-bg/50 p-4">
        <input type="hidden" name="report_id" value={reportId} />
        <TextAreaField label="Note to the reporter (optional)" name="note" rows={2} maxLength={2000} />
        <FormMessage state={approved} />
        <SubmitButton size="md" pendingLabel="Approving…">
          Approve
        </SubmitButton>
      </form>
      <form action={reject} className="flex flex-col gap-3 rounded-2xl bg-danger-bg/50 p-4">
        <input type="hidden" name="report_id" value={reportId} />
        <TextAreaField label="Why it isn't approved" name="note" rows={2} required minLength={10} maxLength={2000} hint="The reporter sees this." />
        <FormMessage state={rejected} />
        <SubmitButton size="md" variant="secondary" pendingLabel="Saving…">
          Don&apos;t approve
        </SubmitButton>
      </form>
    </div>
  );
}
