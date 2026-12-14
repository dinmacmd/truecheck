import type { ReactNode } from "react";
import { Icon } from "./Icon";

export type StepState = "done" | "active" | "pending";

export function ProcessStep({ index, title, children, state = "pending" }: { index: number; title: string; children?: ReactNode; state?: StepState }) {
  return (
    <li className="flex gap-4">
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-full font-mono text-sm ${
          state === "done"
            ? "bg-brand-secondary text-white"
            : state === "active"
              ? "bg-brand-accent text-brand-primary"
              : "bg-bg-subtle text-text-tertiary"
        }`}
        aria-hidden="true"
      >
        {state === "done" ? <Icon name="check" size={16} strokeWidth={2.4} /> : String(index).padStart(2, "0")}
      </span>
      <div className="pt-1.5">
        <p className={`font-display font-medium tracking-tight ${state === "pending" ? "text-text-tertiary" : "text-text-primary"}`}>
          {title}
          {state === "active" && <span className="sr-only"> (in progress)</span>}
          {state === "done" && <span className="sr-only"> (done)</span>}
        </p>
        {children && <p className="mt-1 text-sm leading-relaxed text-text-secondary">{children}</p>}
      </div>
    </li>
  );
}
