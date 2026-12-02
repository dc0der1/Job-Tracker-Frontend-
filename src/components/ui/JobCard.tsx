export type Job = {
  company: string;
  /** Background color of the company's letter badge. */
  brandColor: string;
  title: string;
  date: string;
  location: string;
};

type JobCardProps = {
  job: Job;
  className?: string;
};

function MetaPill({ children }: { children: string }) {
  return (
    <span className="rounded-full bg-subtle px-2 py-[3px] text-[11px] font-medium text-muted">
      {children}
    </span>
  );
}

export function JobCard({ job, className = "" }: JobCardProps) {
  return (
    <article
      className={`flex flex-col items-start gap-[10px] rounded-[12px] border border-border bg-surface p-[14px] drop-shadow-[0px_2px_3px_rgba(23,23,28,0.05)] ${className}`}
    >
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="flex size-6 items-center justify-center rounded-[6px] text-[12px] font-bold text-surface"
          style={{ backgroundColor: job.brandColor }}
        >
          {job.company.charAt(0)}
        </span>
        <span className="text-[13px] font-medium text-muted">{job.company}</span>
      </div>
      <h3 className="text-[14px] font-semibold text-ink">{job.title}</h3>
      <div className="flex gap-[6px]">
        <MetaPill>{job.date}</MetaPill>
        <MetaPill>{job.location}</MetaPill>
      </div>
    </article>
  );
}
