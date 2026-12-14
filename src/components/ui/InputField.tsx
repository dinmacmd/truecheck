import { useId, type ComponentProps, type ReactNode } from "react";

/** Figma: Input Field (9:84). 48px tall, 16px text (prevents iOS zoom). Error text explains how to fix it. */
export function InputField({
  label,
  hint,
  error,
  icon,
  className = "",
  ...rest
}: { label: string; hint?: string; error?: string; icon?: ReactNode } & ComponentProps<"input">) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm leading-5 font-medium text-text-primary">
        {label}
      </label>
      <div
        className={`flex h-12 items-center gap-2 rounded-xl border bg-bg-surface px-3.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand-secondary ${
          error ? "border-danger" : "border-border-strong"
        }`}
      >
        {icon}
        <input
          id={id}
          aria-invalid={!!error || undefined}
          aria-describedby={hint || error ? hintId : undefined}
          className="min-w-0 flex-1 bg-transparent text-base leading-6 text-text-primary outline-none placeholder:text-text-tertiary"
          {...rest}
        />
      </div>
      {(error || hint) && (
        <p id={hintId} className={`text-xs leading-4 ${error ? "text-danger-fg" : "text-text-secondary"}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
