import { Check } from "lucide-react";

const STEPS = ["Create account", "Verify your company", "Add your first product"];

export function Steps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="mb-8 flex flex-wrap gap-x-6 gap-y-2" aria-label="Steps">
      {STEPS.map((s, i) => {
        const n = i + 1;
        return (
          <li key={s} aria-current={n === current ? "step" : undefined} className="flex items-center gap-2 text-sm leading-5">
            <span className={`grid size-6 place-items-center rounded-full text-xs font-semibold ${n < current ? "bg-verified text-white" : n === current ? "bg-brand-primary text-white" : "bg-bg-subtle text-text-secondary"}`}>
              {n < current ? <Check size={12} aria-hidden /> : n}
            </span>
            <span className={n === current ? "font-semibold text-text-primary" : "text-text-secondary"}>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}
