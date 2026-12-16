"use client";

import { Loader2 } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { buttonClasses } from "./Button";

/** A form's submit button: disabled with a spinner while the form is being sent. */
export function SubmitButton({
  children,
  pendingLabel,
  variant,
  size = "lg",
  full,
  icon,
  className = "",
  ...rest
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "accent" | "secondary" | "ghost" | "inverse";
  size?: "md" | "lg";
  full?: boolean;
  icon?: ReactNode;
} & Omit<ComponentProps<"button">, "type">) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || rest.disabled} aria-busy={pending || undefined} className={`${buttonClasses({ variant, size, full })} ${className}`} {...rest}>
      {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : icon}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
