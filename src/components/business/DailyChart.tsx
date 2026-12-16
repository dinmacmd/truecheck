/**
 * One series of daily counts as columns: brand hue, 4px rounded tops, 2px gaps, hairline grid,
 * a tooltip per column on hover or focus, and a table for screen readers.
 */
export interface Day {
  date: string; // YYYY-MM-DD, Lagos time
  label: string; // "3 Dec"
  value: number;
  note?: string; // second line in the tooltip
}

function niceMax(n: number) {
  if (n <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(n));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * step >= n) return m * step;
  return 10 * step;
}

export function DailyChart({ days, caption, unit }: { days: Day[]; caption: string; unit: [string, string] }) {
  const max = niceMax(Math.max(0, ...days.map((d) => d.value)));
  const ticks = [max, max / 2, 0];
  const fmt = (n: number) => n.toLocaleString("en-NG");
  return (
    <figure className="flex flex-col gap-2">
      <div className="flex gap-2">
        <div aria-hidden className="flex h-44 flex-col justify-between py-0 text-right text-[11px] leading-none text-text-tertiary tabular-nums">
          {ticks.map((t) => (
            <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {fmt(t)}
            </span>
          ))}
        </div>
        <div className="relative h-44 min-w-0 flex-1">
          <div aria-hidden className="absolute inset-0 flex flex-col justify-between">
            {ticks.map((t) => (
              <div key={t} className="h-px bg-border-default" />
            ))}
          </div>
          <ol aria-hidden className="absolute inset-0 flex items-end gap-[2px]">
            {days.map((d) => (
              <li key={d.date} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
                <span
                  className="block w-full max-w-6 rounded-t-[4px] bg-brand-primary transition-opacity group-hover:opacity-80"
                  style={{ height: d.value ? `max(2px, ${(d.value / max) * 100}%)` : 0 }}
                />
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-bg-inverse px-2.5 py-1.5 text-xs leading-4 whitespace-nowrap text-white shadow-elevation-1 group-hover:block">
                  <span className="block font-semibold">{d.label}</span>
                  {fmt(d.value)} {d.value === 1 ? unit[0] : unit[1]}
                  {d.note && <span className="block text-white/70">{d.note}</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div aria-hidden className="flex justify-between pl-8 text-[11px] leading-4 text-text-tertiary">
        <span>{days[0]?.label}</span>
        <span>{days[days.length - 1]?.label}</span>
      </div>
      <figcaption className="sr-only">{caption}</figcaption>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">{unit[1]}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <th scope="row">{d.label}</th>
              <td>
                {d.value}
                {d.note ? ` (${d.note})` : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
