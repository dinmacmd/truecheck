"use client";

import { MessageSquarePlus, X } from "lucide-react";
import { useActionState, useState } from "react";
import { FormMessage, TextAreaField } from "@/components/ui/Fields";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { addReportInfo, withdrawReport, type ReportState } from "../actions";

export function ReportActions({ id, canWithdraw, canAdd }: { id: string; canWithdraw: boolean; canAdd: boolean }) {
  const [open, setOpen] = useState<"add" | "withdraw" | null>(null);
  const [addState, add] = useActionState<ReportState, FormData>(addReportInfo, null);
  const [wState, withdraw] = useActionState<ReportState, FormData>(withdrawReport, null);
  if (!canAdd && !canWithdraw) return null;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {canAdd && (
          <button
            type="button"
            onClick={() => setOpen(open === "add" ? null : "add")}
            aria-expanded={open === "add"}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-border-default bg-bg-surface px-4 text-sm leading-5 font-semibold text-text-primary hover:bg-bg-subtle"
          >
            <MessageSquarePlus size={16} aria-hidden /> Add information
          </button>
        )}
        {canWithdraw && (
          <button
            type="button"
            onClick={() => setOpen(open === "withdraw" ? null : "withdraw")}
            aria-expanded={open === "withdraw"}
            className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm leading-5 font-semibold text-text-primary hover:bg-bg-subtle"
          >
            <X size={16} aria-hidden /> Withdraw report
          </button>
        )}
      </div>
      {open === "add" && (
        <form action={add} className="flex flex-col gap-3 rounded-2xl bg-bg-subtle p-4">
          <input type="hidden" name="id" value={id} />
          <TextAreaField label="What would you like to add?" name="body" maxLength={2000} required error={addState?.errors?.body} hint="For example, where else you've seen it, or a reply to the moderator." />
          <FormMessage state={addState?.message ? addState : null} />
          <SubmitButton size="md" className="self-end" pendingLabel="Adding…">
            Add to report
          </SubmitButton>
        </form>
      )}
      {open === "withdraw" && (
        <form action={withdraw} className="flex flex-col gap-3 rounded-2xl bg-bg-subtle p-4">
          <input type="hidden" name="id" value={id} />
          <p className="text-sm leading-5 text-text-primary">Withdraw this report? The moderator won&apos;t review it. You can send a new one any time.</p>
          <TextAreaField label="Why? (optional)" name="reason" maxLength={500} rows={2} />
          <FormMessage state={wState} />
          <SubmitButton size="md" variant="secondary" className="self-end" pendingLabel="Withdrawing…">
            Withdraw report
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
