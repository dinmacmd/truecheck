"use client";

import { useActionState } from "react";
import { FormMessage, SelectField } from "@/components/ui/Fields";
import { InputField } from "@/components/ui/InputField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { inviteMember, type TeamState } from "./actions";

export function InviteForm({ canInviteAdmins }: { canInviteAdmins: boolean }) {
  const [state, action] = useActionState<TeamState, FormData>(inviteMember, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
        <InputField label="Email" name="email" type="email" autoComplete="off" required maxLength={200} error={state?.errors?.email} />
        <SelectField label="Role" name="role" defaultValue="member" error={state?.errors?.role}>
          <option value="member">Member</option>
          {canInviteAdmins && <option value="admin">Admin</option>}
        </SelectField>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <FormMessage state={state?.message ? state : null} />
        <SubmitButton size="md" pendingLabel="Sending…">
          Send invitation
        </SubmitButton>
      </div>
    </form>
  );
}
