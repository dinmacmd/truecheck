import { FigmaIcon } from "@/components/ui/FigmaIcon";

const STEPS = ["What it is", "Photos", "Review", "Analysis"] as const;

/** Figma: the 1–4 step pills on the check flow screens (59:344, 61:418). `current` is 1-based. */
export function FlowSteps({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <ol aria-label="Check steps" className="flex flex-wrap items-center gap-1.5">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "active" : "todo";
        return (
          <li
            key={label}
            aria-current={state === "active" ? "step" : undefined}
            className={`flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 ${
              state === "active" ? "bg-brand-primary" : state === "done" ? "bg-brand-tint" : "bg-bg-subtle"
            }`}
          >
            <span
              className={`grid size-[22px] place-items-center rounded-full text-xs leading-4 font-medium ${
                state === "active" ? "bg-brand-accent text-text-brand" : state === "done" ? "bg-brand-secondary" : "bg-bg-surface text-text-secondary"
              }`}
            >
              {state === "done" ? <FigmaIcon name="check-12-white" size={12} /> : n}
            </span>
            <span
              className={`text-sm leading-5 font-semibold ${
                state === "active" ? "text-white" : state === "done" ? "text-text-brand" : "text-text-secondary"
              }`}
            >
              {label}
              {state === "done" && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
