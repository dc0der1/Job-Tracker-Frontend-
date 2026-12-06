import { percent, type GroupRow } from "@/lib/insights";

/** The two parts of each bar, shown once per page above the groups. */
export function InterviewLegend() {
  return (
    <ul aria-label="Bar colours" className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-2.5 rounded-[3px] bg-accent" />
        Led to an interview
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-2.5 rounded-[3px] bg-accent/30" />
        No interview (yet)
      </li>
    </ul>
  );
}

/**
 * One row per group: a bar as long as its number of applications, the part
 * that led to an interview filled in, and the interview rate at the end. The
 * counts are written out too, so a 1-of-1 "100%" reads as the small sample it is.
 */
export function InterviewBars({ rows, label }: { rows: GroupRow[]; label: string }) {
  const most = Math.max(...rows.map((r) => r.applications));
  return (
    <ul aria-label={label} className="flex flex-col gap-3">
      {rows.map((row) => {
        const width = (row.applications / most) * 100;
        const filled = row.applications === 0 ? 0 : (row.interviews / row.applications) * 100;
        return (
          <li key={row.key || "none"} className="flex flex-col gap-1">
            <p className="flex min-w-0 items-baseline gap-1.5 text-[13px]">
              <span className={`min-w-0 truncate font-semibold ${row.key ? "text-ink" : "text-muted"}`} title={row.label}>
                {row.label}
              </span>
              <span aria-hidden className="shrink-0 text-muted tabular-nums">
                · {row.interviews} of {row.applications}
              </span>
            </p>
            <div className="flex items-center gap-2.5">
              <div aria-hidden className="flex h-2.5 min-w-0 flex-1">
                <div className="flex h-full gap-0.5" style={{ width: `${width}%` }}>
                  {filled > 0 && <div className="h-full rounded-l-[4px] bg-accent last:rounded-r-[4px]" style={{ width: `${filled}%` }} />}
                  {filled < 100 && <div className="h-full flex-1 rounded-r-[4px] bg-accent/30 first:rounded-l-[4px]" />}
                </div>
              </div>
              <span className="w-10 shrink-0 text-right text-[13px] font-semibold text-ink tabular-nums">
                <span className="sr-only">
                  {row.interviews} of {row.applications} led to an interview,{" "}
                </span>
                {percent(row.interviews, row.applications)}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
