"use client";

import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { FormMessage } from "@/components/ui/Fields";
import { InputField } from "@/components/ui/InputField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { requestPasswordReset, resendConfirmation, setNewPassword, signIn, signUp, type AuthState } from "./actions";

function PasswordInput({ label, name, error, hint, autoComplete }: { label: string; name: string; error?: string; hint?: string; autoComplete: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <InputField
        label={label}
        name={name}
        type={shown ? "text" : "password"}
        autoComplete={autoComplete}
        required
        error={error}
        hint={hint}
        icon={<Lock size={16} aria-hidden className="text-text-tertiary" />}
        className="[&_input]:pr-10"
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
        className="absolute top-[30px] right-2 grid size-10 place-items-center rounded-full text-text-secondary hover:text-text-primary"
      >
        {shown ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
      </button>
    </div>
  );
}

const mail = <Mail size={16} aria-hidden className="text-text-tertiary" />;

export function SignInForm({ next }: { next: string }) {
  const [state, action] = useActionState<AuthState, FormData>(signIn, null);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <InputField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state?.values?.email}
        error={state?.errors?.email}
        icon={mail}
      />
      <PasswordInput label="Password" name="password" autoComplete="current-password" error={state?.errors?.password} />
      <Link href="/forgot-password" className="self-end text-sm leading-5 font-semibold text-text-brand hover:underline">
        Forgot password?
      </Link>
      <SubmitButton full pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}

export function SignUpForm({ next }: { next: string }) {
  const [state, action] = useActionState<AuthState, FormData>(signUp, null);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <InputField
        label="Your name"
        name="name"
        autoComplete="name"
        required
        maxLength={80}
        defaultValue={state?.values?.name}
        error={state?.errors?.name}
        hint="Only you see this"
        icon={<User size={16} aria-hidden className="text-text-tertiary" />}
      />
      <InputField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state?.values?.email}
        error={state?.errors?.email}
        hint="We'll send a link to confirm it"
        icon={mail}
      />
      <PasswordInput label="Password" name="password" autoComplete="new-password" error={state?.errors?.password} hint="At least 8 characters, with letters and a number" />
      <div className="flex flex-col gap-1">
        <label className="flex items-start gap-2.5 text-sm leading-5 text-text-primary">
          <input type="checkbox" name="terms" required className="mt-0.5 size-4 accent-brand-primary" />
          <span>
            I agree to the{" "}
            <Link href="/trust" className="font-semibold text-text-brand underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="font-semibold text-text-brand underline">
              Privacy Policy
            </Link>
          </span>
        </label>
        {state?.errors?.terms && <p className="text-xs leading-4 text-danger-fg">{state.errors.terms}</p>}
      </div>
      <SubmitButton full pendingLabel="Creating your account…">
        Create account
      </SubmitButton>
    </form>
  );
}

export function ResendForm({ next }: { next: string }) {
  const [state, action] = useActionState<AuthState, FormData>(resendConfirmation, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <SubmitButton variant="secondary" full pendingLabel="Sending…">
        Send the email again
      </SubmitButton>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState<AuthState, FormData>(requestPasswordReset, null);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <InputField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state?.values?.email}
        error={state?.errors?.email}
        icon={mail}
      />
      <SubmitButton full pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}

export function ResetForm({ next = "", invited = false }: { next?: string; invited?: boolean }) {
  const [state, action] = useActionState<AuthState, FormData>(setNewPassword, null);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <PasswordInput label={invited ? "Password" : "New password"} name="password" autoComplete="new-password" error={state?.errors?.password} hint="At least 8 characters, with letters and a number" />
      <PasswordInput label="Type it again" name="confirm" autoComplete="new-password" error={state?.errors?.confirm} />
      <SubmitButton full pendingLabel="Saving…">
        {invited ? "Save and continue" : "Save new password"}
      </SubmitButton>
    </form>
  );
}
