import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { JobCard, type Job } from "@/components/ui/JobCard";
import { chipClass } from "@/lib/columnColors";

export type ColumnDef = {
  name: string;
  /** Tailwind background and text classes for the column's name chip. */
  chipClass: string;
};

/** The default chip classes for a column at this position (before a colour is picked). */
export const chipClassForPosition = (position: number) => chipClass({ position });

/** The columns every new board starts with (also created by the backend). */
export const DEFAULT_COLUMNS: ColumnDef[] = ["Applied", "Interviewed", "Followed up", "Offer"].map(
  (name, i) => ({ name, chipClass: chipClassForPosition(i) }),
);

export function ColumnChip({ column, className = "" }: { column: ColumnDef; className?: string }) {
  return (
    <span className={`rounded-md px-2 py-0.75 text-[13px] font-semibold ${column.chipClass} ${className}`}>
      {column.name}
    </span>
  );
}

type KanbanColumnProps = {
  column: ColumnDef;
  /** Static job cards (the landing preview); the board passes its own list as children. */
  jobs?: Job[];
  /** Number shown next to the name; defaults to the number of jobs passed in. */
  count?: number;
  /** Rendered after the static jobs, before the footer (e.g. a draggable job list). */
  children?: ReactNode;
  /** Replaces the name chip (e.g. with an inline rename field). */
  title?: ReactNode;
  /** Replaces the static "•••" (e.g. with the column menu). */
  actions?: ReactNode;
  /** Replaces the static "+ Add job". */
  footer?: ReactNode;
  /** Rendered first inside the column (e.g. a drag handle positioned absolutely). */
  handle?: ReactNode;
  /** Extra props for the header row (e.g. a pointer handler that starts a drag). */
  headerProps?: HTMLAttributes<HTMLElement>;
  /** The name is a heading on the board; the landing page's decorative preview turns that off. */
  heading?: boolean;
  ref?: Ref<HTMLElement>;
  style?: CSSProperties;
  className?: string;
};

/** A Kanban column: name chip, job count, menu, job cards and an "add job" row. */
export function KanbanColumn({
  column,
  jobs = [],
  count,
  children,
  title,
  actions,
  footer,
  handle,
  headerProps,
  heading = true,
  ref,
  style,
  className = "",
}: KanbanColumnProps) {
  const Name = heading ? "h2" : "div";
  return (
    <section
      ref={ref}
      style={style}
      aria-label={`${column.name} column`}
      className={`relative flex min-h-112.5 w-60 shrink-0 flex-col items-start gap-2.5 rounded-[14px] bg-subtle p-2.5 ${className}`}
    >
      {handle}
      <header {...headerProps} className={`flex w-full items-center justify-between gap-2 p-1 ${headerProps?.className ?? ""}`}>
        <div className="flex min-w-0 items-center gap-2">
          {title ?? (
            <Name className="min-w-0">
              <ColumnChip column={column} />
            </Name>
          )}
          <span className="text-[13px] font-medium text-muted">{count ?? jobs.length}</span>
        </div>
        {actions ?? <span className="text-xs font-bold tracking-[1.2px] text-muted">•••</span>}
      </header>

      {jobs.map((job) => (
        <JobCard key={`${job.company}-${job.title}`} job={job} className="w-full" />
      ))}

      {children}

      {footer ?? (
        <span className="px-1.5 py-1 text-[13px] font-medium whitespace-pre text-muted">{"+  Add job"}</span>
      )}
    </section>
  );
}
