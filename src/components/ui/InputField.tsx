import { useId, type ComponentProps } from "react";

export function InputField({ label, hint, error, className = "", ...rest }: { label: string; hint?: string; error?: string } & ComponentProps<"input">) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={className}>
      <label htmlFor={id} className="label-mono text-text-secondary">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error || undefined}
        aria-describedby={hint || error ? hintId : undefined}
        className={`mt-2 h-12 w-full rounded-full bg-bg-surface px-5 text-base text-text-primary shadow-soft outline-none placeholder:text-text-tertiary focus-visible:ring-3 focus-visible:ring-brand-secondary ${
          error ? "ring-2 ring-danger" : ""
        }`}
        {...rest}
      />
      {(error || hint) && (
        <p id={hintId} className={`mt-2 px-1 text-sm ${error ? "text-danger" : "text-text-tertiary"}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
