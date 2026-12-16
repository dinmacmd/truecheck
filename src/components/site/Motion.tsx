"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/* Landing page motion (Figma 47:569). Every effect respects prefers-reduced-motion. */

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Figma 42:64: the headline's last words rotate every few seconds. Screen readers get the full list once. */
export function RotatingPhrase({ phrases, interval = 2800 }: { phrases: string[]; interval?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const t = setInterval(() => setI((n) => (n + 1) % phrases.length), interval);
    return () => clearInterval(t);
  }, [phrases.length, interval]);
  return (
    <>
      <span className="sr-only">{phrases.join(", ")}</span>
      <span aria-hidden className="relative block overflow-hidden pb-1">
        <span key={i} className="block animate-phrase-in text-brand-secondary">
          {phrases[i]}
        </span>
      </span>
    </>
  );
}

/** Figma 43:135: numbers count up when they scroll into view. */
export function CountUp({ value, prefix = "", suffix = "", duration = 1200 }: { value: number; prefix?: string; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / duration);
          setShown(Math.round(value * (1 - Math.pow(1 - p, 4))));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);
  return (
    <span ref={ref} aria-label={`${prefix}${value.toLocaleString("en-NG")}${suffix}`}>
      <span aria-hidden>
        {prefix}
        {(shown ?? value).toLocaleString("en-NG")}
        {suffix}
      </span>
    </span>
  );
}

export interface FeatureTab {
  title: string;
  body: string;
  icon: ReactNode;
  visual: ReactNode;
}

/**
 * Figma 43:339 / 45:223: a list of features where the active one expands and the picture beside it changes.
 * Implemented as an accessible tab list instead of scroll-pinning.
 */
export function FeatureTabs({
  tabs,
  label,
  header,
  footer,
  inverseVisual = false,
  visualFirst = false,
}: {
  tabs: FeatureTab[];
  label: string;
  header?: ReactNode;
  footer?: ReactNode;
  inverseVisual?: boolean;
  visualFirst?: boolean;
}) {
  const [active, setActive] = useState(0);
  const ids = tabs.map((_, i) => `${label.replace(/\W+/g, "-").toLowerCase()}-${i}`);
  const tablist = (
    <div role="tablist" aria-label={label} aria-orientation="vertical" className="flex flex-col gap-2">
      {tabs.map((t, i) => {
        const on = i === active;
        return (
          <button
            key={t.title}
            id={`${ids[i]}-tab`}
            role="tab"
            type="button"
            aria-selected={on}
            aria-controls={`${ids[i]}-panel`}
            tabIndex={on ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const next = (i + (e.key === "ArrowDown" ? 1 : tabs.length - 1)) % tabs.length;
                setActive(next);
                document.getElementById(`${ids[next]}-tab`)?.focus();
              }
            }}
            className={`flex flex-col gap-2 rounded-[18px] px-3.5 py-3.5 text-left transition ${on ? "bg-bg-surface shadow-elevation-2" : "hover:bg-bg-surface/60"}`}
          >
            <span className="flex items-center gap-3">
              <span className={`grid size-8 place-items-center rounded-[10px] ${on ? "bg-brand-primary text-brand-accent" : "bg-brand-tint text-text-brand"}`}>{t.icon}</span>
              <span className="text-base leading-6 text-text-primary">{t.title}</span>
            </span>
            {on && <span className="pl-11 text-sm leading-5 text-text-secondary">{t.body}</span>}
          </button>
        );
      })}
    </div>
  );
  const list = (
    <div className="flex flex-col gap-8">
      {header}
      {tablist}
      {footer}
    </div>
  );
  const panel = (
    <div
      id={`${ids[active]}-panel`}
      role="tabpanel"
      aria-labelledby={`${ids[active]}-tab`}
      className={`relative min-h-[360px] overflow-hidden rounded-[28px] md:min-h-[520px] ${inverseVisual ? "bg-bg-inverse" : "bg-gradient-to-br from-[#d9f0d8] via-[#eef6cf] to-[#e2f3ad]"}`}
    >
      <div key={active} className="absolute inset-0 animate-rise">
        {tabs[active].visual}
      </div>
    </div>
  );
  return (
    <div className={`grid items-center gap-10 lg:gap-16 ${visualFirst ? "lg:grid-cols-[1.4fr_1fr]" : "lg:grid-cols-[1fr_1.4fr]"}`}>
      {visualFirst ? (
        <>
          {panel}
          {list}
        </>
      ) : (
        <>
          {list}
          {panel}
        </>
      )}
    </div>
  );
}
