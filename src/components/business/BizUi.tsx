import type { ReactNode } from "react";

/** Page heading used across the business dashboard. */
export function BizHeader({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-[28px] leading-9 tracking-[-1.2px] text-text-primary md:text-[32px] md:leading-10 md:tracking-[-1.6px]">{title}</h1>
        {children && <p className="text-sm leading-5 text-text-secondary">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, note, tone = "neutral" }: { label: string; value: ReactNode; note?: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" }) {
  const noteTone = { neutral: "text-text-secondary", good: "text-verified", warn: "text-suspicious", bad: "text-danger-fg" }[tone];
  return (
    <div className="flex flex-col gap-1.5 rounded-3xl bg-bg-surface p-5 shadow-elevation-1">
      <p className="text-sm leading-5 text-text-secondary">{label}</p>
      <p className="font-display text-[32px] leading-10 tracking-[-1.2px] text-text-primary">{value}</p>
      {note && <p className={`text-xs leading-4 ${noteTone}`}>{note}</p>}
    </div>
  );
}

export function BizCard({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col gap-4 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-6 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3">
          {title && <h2 className="text-lg leading-6 font-semibold text-text-primary">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-border-default px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-tint text-text-brand">{icon}</span>
      <p className="text-base leading-6 font-semibold text-text-primary">{title}</p>
      {children && <div className="max-w-md text-sm leading-5 text-text-secondary">{children}</div>}
      {action}
    </div>
  );
}

export function Skeleton({ className = "h-64" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-3xl bg-bg-subtle ${className}`} />;
}
