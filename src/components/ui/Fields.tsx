import { useId, type ComponentProps, type ReactNode } from "react";

/* Form fields that match Input Field (9:84): 48px tall, 16px text, a label above and a hint or error below. */

const BOX = "rounded-xl border bg-bg-surface px-3.5 text-base leading-6 text-text-primary outline-none focus:outline-3 focus:outline-offset-2 focus:outline-brand-secondary";

function Help({ id, hint, error }: { id: string; hint?: ReactNode; error?: string }) {
  if (!error && !hint) return null;
  return (
    <p id={id} className={`text-xs leading-4 ${error ? "text-danger-fg" : "text-text-secondary"}`}>
      {error ?? hint}
    </p>
  );
}

export function SelectField({
  label,
  hint,
  error,
  children,
  className = "",
  ...rest
}: { label: string; hint?: ReactNode; error?: string; children: ReactNode } & ComponentProps<"select">) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm leading-5 font-medium text-text-primary">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={!!error || undefined}
        aria-describedby={hint || error ? `${id}-help` : undefined}
        className={`h-12 ${BOX} ${error ? "border-danger" : "border-border-strong"}`}
        {...rest}
      >
        {children}
      </select>
      <Help id={`${id}-help`} hint={hint} error={error} />
    </div>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  className = "",
  ...rest
}: { label: string; hint?: ReactNode; error?: string } & ComponentProps<"textarea">) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm leading-5 font-medium text-text-primary">
        {label}
      </label>
      <textarea
        id={id}
        rows={4}
        aria-invalid={!!error || undefined}
        aria-describedby={hint || error ? `${id}-help` : undefined}
        className={`py-3 ${BOX} ${error ? "border-danger" : "border-border-strong"}`}
        {...rest}
      />
      <Help id={`${id}-help`} hint={hint} error={error} />
    </div>
  );
}

/** Figma toggle (74:4262 settings). A real checkbox, styled as a switch, so it works in plain forms. */
export function Toggle({ label, hint, className = "", ...rest }: { label: string; hint?: ReactNode } & Omit<ComponentProps<"input">, "type">) {
  const id = useId();
  return (
    <div className={`flex items-center justify-between gap-4 py-2 ${className}`}>
      <label htmlFor={id} className="flex min-w-0 flex-col">
        <span className="text-sm leading-5 font-medium text-text-primary">{label}</span>
        {hint && <span className="text-xs leading-4 text-text-secondary">{hint}</span>}
      </label>
      <span className="relative inline-flex shrink-0">
        <input id={id} type="checkbox" role="switch" className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed" {...rest} />
        <span
          aria-hidden
          className="h-7 w-12 rounded-full bg-border-strong transition peer-checked:bg-verified peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-secondary peer-disabled:opacity-50"
        />
        <span aria-hidden className="pointer-events-none absolute top-1 left-1 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </div>
  );
}

/** White rounded panel used across the app (Figma cards: 24px radius, elevation 1). */
export function Panel({ children, className = "", id, "aria-labelledby": labelledBy }: { children: ReactNode; className?: string; id?: string; "aria-labelledby"?: string }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-6 ${className}`}>
      {children}
    </section>
  );
}

export function FormMessage({ state }: { state: { ok: boolean; message: string } | null | undefined }) {
  if (!state?.message) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`rounded-xl px-3.5 py-2.5 text-sm leading-5 ${state.ok ? "bg-verified-bg text-verified" : "bg-danger-bg text-danger-fg"}`}>
      {state.message}
    </p>
  );
}
