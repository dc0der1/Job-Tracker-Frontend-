import { axisTicks, type Bucket } from "@/lib/insights";

const plural = (n: number) => `${n} ${n === 1 ? "application" : "applications"}`;

/**
 * Applications per week or month as columns. Hover or focus a column for its
 * exact number; the busiest one is labelled, and a table view lists them all.
 */
export function ApplicationsChart({ buckets, unit }: { buckets: Bucket[]; unit: "week" | "month" }) {
  const ticks = axisTicks(Math.max(...buckets.map((b) => b.count)));
  const top = ticks[ticks.length - 1];
  const busiest = buckets.reduce((best, b) => (b.count > best.count ? b : best), buckets[0]);
  // Every label fits side by side up to about a dozen columns; past that, every other or third.
  const every = buckets.length <= 12 ? 1 : buckets.length <= 18 ? 2 : 3;

  return (
    <figure className="flex flex-col gap-3">
      <div className="flex gap-2">
        {/* Y axis: clean steps, with recessive hairlines across the plot. */}
        <div aria-hidden className="relative h-44 w-6 shrink-0 text-right text-[11px] text-muted tabular-nums">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(t / top) * 100}%` }}>
              {t}
            </span>
          ))}
        </div>
        <div className="relative flex min-w-0 flex-1 flex-col">
          <div className="relative h-44">
            {ticks.map((t) => (
              <div key={t} aria-hidden className="absolute inset-x-0 h-px bg-border" style={{ bottom: `${(t / top) * 100}%` }} />
            ))}
            <ol aria-label={`Applications per ${unit}`} className="absolute inset-0 flex items-end">
              {buckets.map((b) => {
                const label = `${b.longLabel}: ${plural(b.count)}`;
                return (
                  <li key={b.key} className="group relative flex h-full flex-1 items-end justify-center">
                    {/* The whole slot is the hover/focus target, not just the painted bar. */}
                    <div tabIndex={0} aria-label={label} className="absolute inset-0 rounded-md focus-visible:outline-2 focus-visible:outline-accent" />
                    {b === busiest && b.count > 0 && (
                      <span
                        aria-hidden
                        className="pointer-events-none absolute text-[11px] font-semibold text-ink tabular-nums"
                        style={{ bottom: `calc(${(b.count / top) * 100}% + 4px)` }}
                      >
                        {b.count}
                      </span>
                    )}
                    <div
                      aria-hidden
                      className="pointer-events-none w-[70%] max-w-6 rounded-t-[4px] bg-accent transition-opacity group-hover:opacity-80"
                      style={{ height: `${(b.count / top) * 100}%` }}
                    />
                    <div
                      role="tooltip"
                      style={{ bottom: `calc(${(b.count / top) * 100}% + 28px)` }}
                      className="pointer-events-none invisible absolute z-10 flex flex-col items-center rounded-lg border border-border bg-surface px-2.5 py-1.5 whitespace-nowrap shadow-[0px_8px_20px_-6px_rgba(23,23,28,0.2)] group-focus-within:visible group-hover:visible"
                    >
                      <span className="text-sm font-semibold text-ink tabular-nums">{b.count}</span>
                      <span className="text-[11px] text-muted">{b.longLabel}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
          <div aria-hidden className="flex border-t border-border pt-1.5">
            {buckets.map((b, i) => (
              <span key={b.key} className="flex-1 text-center text-[11px] whitespace-nowrap text-muted">
                {i % every === 0 ? b.label : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
      <details className="text-sm">
        <summary className="w-fit cursor-pointer rounded text-[13px] font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">
          Show as a table
        </summary>
        <table className="mt-2 w-full max-w-sm text-left text-[13px]">
          <thead>
            <tr className="border-b border-border text-muted">
              <th scope="col" className="py-1.5 font-semibold">
                {unit === "week" ? "Week" : "Month"}
              </th>
              <th scope="col" className="py-1.5 text-right font-semibold">
                Applications
              </th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((b) => (
              <tr key={b.key} className="border-b border-border/60 text-ink">
                <td className="py-1.5">{b.longLabel}</td>
                <td className="py-1.5 text-right tabular-nums">{b.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
