import type { ReactNode } from "react";

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-2">
      <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary">{title}</h1>
      {children && <p className="text-base leading-6 text-text-secondary">{children}</p>}
    </div>
  );
}

export function FormSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex flex-col gap-1.5">
          <div className="h-5 w-24 rounded bg-bg-subtle" />
          <div className="h-12 rounded-xl bg-bg-subtle" />
        </div>
      ))}
      <div className="h-12 rounded-full bg-bg-subtle" />
    </div>
  );
}
