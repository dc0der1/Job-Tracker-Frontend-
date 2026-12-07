import type { ReactNode } from "react";

export type Job = {
  company: string;
  /** Background color of the company's letter badge. */
  brandColor: string;
  title: string;
  /** Small pills under the title, e.g. the date and the location. */
  meta: string[];
};

type JobCardProps = {
  job: Job;
  /** Makes the whole card a button (e.g. to open the job's details). */
  onOpen?: () => void;
  /** Accessible name for the open button; defaults to "company – title". */
  openLabel?: string;
  /** While choosing jobs to delete: the card becomes a checkbox instead of a button. */
  selection?: { checked: boolean; onToggle: () => void };
  /** Extra content at the bottom of the card. */
  footer?: ReactNode;
  className?: string;
};

function MetaPill({ children }: { children: string }) {
  return (
    <span className="rounded-full bg-subtle px-2 py-0.75 text-[11px] font-medium text-muted">
      {children}
    </span>
  );
}

export function JobCard({ job, onOpen, openLabel, selection, footer, className = "" }: JobCardProps) {
  const label = openLabel ?? `${job.company} – ${job.title}`;
  return (
    <article
      className={`relative flex flex-col items-start gap-2.5 rounded-xl border border-border bg-surface p-3.5 drop-shadow-[0px_2px_3px_rgba(23,23,28,0.05)] ${
        selection?.checked ? "ring-2 ring-accent " : ""
      }${
        onOpen || selection ? "transition-colors hover:border-muted/40 has-focus-visible:ring-2 has-focus-visible:ring-accent" : ""
      } ${className}`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
          style={{ backgroundColor: job.brandColor }}
        >
          {job.company.charAt(0).toUpperCase()}
        </span>
        <span className="truncate text-[13px] font-medium text-muted">{job.company}</span>
      </div>
      <h3 className="max-w-full text-sm font-semibold wrap-break-word text-ink">
        {selection ? (
          // The label's ::after covers the card, so clicking anywhere ticks the box.
          <label className="flex cursor-pointer items-start gap-2 after:absolute after:inset-0 after:rounded-xl">
            <input
              type="checkbox"
              checked={selection.checked}
              onChange={selection.onToggle}
              aria-label={label}
              className="relative z-10 mt-0.5 size-4 shrink-0 accent-accent"
            />
            {job.title}
          </label>
        ) : onOpen ? (
          // The button's ::after covers the whole card, so a click anywhere opens it
          // while the markup stays valid (no headings inside a button).
          <button
            type="button"
            onClick={onOpen}
            aria-label={label}
            className="text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none"
          >
            {job.title}
          </button>
        ) : (
          job.title
        )}
      </h3>
      {job.meta.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {job.meta.map((item) => (
            <MetaPill key={item}>{item}</MetaPill>
          ))}
        </div>
      )}
      {footer}
    </article>
  );
}
