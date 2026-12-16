import type { ReactNode } from "react";

/** Figma: C-D39–C-D41 system states: a big mark, a title, a line of help and up to two actions. */
export function SystemState({ mark, title, children, actions }: { mark: ReactNode; title: string; children: ReactNode; actions: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center md:py-24">
      <div className="grid size-20 place-items-center rounded-3xl bg-brand-accent font-display text-2xl font-semibold text-text-brand">{mark}</div>
      <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary md:text-[40px] md:leading-[44px]">{title}</h1>
      <div className="max-w-md text-base leading-6 text-text-secondary">{children}</div>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">{actions}</div>
    </div>
  );
}
