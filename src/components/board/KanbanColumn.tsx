import { JobCard, type Job } from "@/components/ui/JobCard";

export type ColumnDef = {
  name: string;
  /** Tailwind background class for the column's name chip. */
  chipClass: string;
};

/** The columns every new board starts with. */
export const DEFAULT_COLUMNS: ColumnDef[] = [
  { name: "Applied", chipClass: "bg-applied" },
  { name: "Interviewed", chipClass: "bg-interviewed" },
  { name: "Followed up", chipClass: "bg-followed" },
  { name: "Offer", chipClass: "bg-accent-soft" },
];

type KanbanColumnProps = {
  column: ColumnDef;
  jobs: Job[];
  /** Static columns (landing preview) render the controls as plain text. */
  interactive?: boolean;
};

export function KanbanColumn({ column, jobs, interactive = false }: KanbanColumnProps) {
  return (
    <section
      aria-label={interactive ? `${column.name} column` : undefined}
      className="flex min-h-112.5 w-60 shrink-0 flex-col items-start gap-2.5 rounded-[14px] bg-subtle p-2.5"
    >
      <header className="flex w-full items-center justify-between p-1">
        <div className="flex items-center gap-2">
          <h2 className={`rounded-md px-2 py-0.75 text-[13px] font-semibold text-ink ${column.chipClass}`}>
            {column.name}
          </h2>
          <span className="text-[13px] font-medium text-muted">{jobs.length}</span>
        </div>
        {interactive ? (
          // TODO: column menu (rename / add column right / delete column).
          <button
            type="button"
            disabled
            title="Coming soon"
            aria-label={`${column.name} column options`}
            className="rounded-md px-1 text-[12px] font-bold tracking-[1.2px] text-muted"
          >
            •••
          </button>
        ) : (
          <span className="text-[12px] font-bold tracking-[1.2px] text-muted">•••</span>
        )}
      </header>

      {jobs.map((job) => (
        <JobCard key={`${job.company}-${job.title}`} job={job} className="w-full" />
      ))}

      {interactive ? (
        // TODO: open the "add job" dialog once the jobs API exists.
        <button
          type="button"
          disabled
          title="Coming soon"
          className="rounded-md px-1.5 py-1 text-[13px] font-medium whitespace-pre text-muted"
        >
          {"+  Add job"}
        </button>
      ) : (
        <span className="px-1.5 py-1 text-[13px] font-medium whitespace-pre text-muted">{"+  Add job"}</span>
      )}
    </section>
  );
}
