import type { ReactNode } from "react";
import { FigmaIcon } from "./FigmaIcon";

export type StepState = "done" | "active" | "pending";

const DOT: Record<StepState, string> = {
  done: "bg-brand-secondary",
  active: "bg-brand-tint",
  pending: "bg-bg-subtle",
};

/**
 * Figma: Process Step (9:203). Driven by real events: never mark a step done before it completes.
 * Render inside a <ul>/<ol>.
 */
export function ProcessStep({ title, children, state = "pending" }: { index?: number; title: string; children?: ReactNode; state?: StepState }) {
  return (
    <li className="flex items-start gap-3.5 py-2.5">
      <span className={`grid size-7 shrink-0 place-items-center rounded-full ${DOT[state]}`} aria-hidden="true">
        <FigmaIcon name={`step-${state}`} size={14} />
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`text-sm leading-5 ${
            state === "active" ? "font-semibold text-text-primary" : state === "done" ? "font-medium text-text-primary" : "font-medium text-text-tertiary"
          }`}
        >
          {title}
          {state === "active" && <span className="sr-only"> (in progress)</span>}
          {state === "done" && <span className="sr-only"> (done)</span>}
        </p>
        {children && <p className="text-xs leading-4 text-text-secondary">{children}</p>}
      </div>
    </li>
  );
}
