import { DEFAULT_COLUMNS, KanbanColumn } from "@/components/board/KanbanColumn";
import type { Job } from "@/components/ui/JobCard";

const sampleJobs: Record<string, Job[]> = {
  "Applied": [
    { company: "Spotify", brandColor: "#1db954", title: "Backend Engineer Intern", date: "12 Nov", location: "Stockholm" },
    { company: "Klarna", brandColor: "#ff8faf", title: "Data Analyst Trainee", date: "18 Nov", location: "Remote" },
    { company: "Ericsson", brandColor: "#0a54c2", title: "Software Developer Intern", date: "21 Nov", location: "Kista" },
  ],
  "Interviewed": [
    { company: "Volvo Cars", brandColor: "#1f2a44", title: "UX Design Intern", date: "3 Dec", location: "Gothenburg" },
    { company: "King", brandColor: "#e6a700", title: "Game Programmer Intern", date: "5 Dec", location: "Stockholm" },
  ],
  "Followed up": [
    { company: "Truecaller", brandColor: "#0a7cff", title: "Android Engineer Intern", date: "28 Nov", location: "Stockholm" },
  ],
  "Offer": [
    { company: "IKEA", brandColor: "#0058a3", title: "Product Manager Trainee", date: "1 Dec", location: "Malmö" },
  ],
};

const menuItems = ["Rename column", "Add column right", "Delete column"];

/** Static, decorative preview of a Kanban board shown in the hero. */
export function BoardPreview() {
  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-[20px] border border-border bg-surface shadow-[0px_30px_60px_-12px_rgba(23,23,28,0.1)]"
    >
      <div className="flex items-center justify-between gap-4 border-b border-border px-6 pt-5 pb-4.5">
        <div className="flex flex-col gap-1">
          <p className="text-[12px] font-medium whitespace-pre text-muted">
            {"My boards  /  Summer internships 2027"}
          </p>
          <p className="text-[20px] font-bold tracking-[-0.2px] text-ink">Summer internships 2027</p>
          <p className="text-[13px] text-muted">Software and product roles in Stockholm or remote</p>
        </div>
        <div className="hidden shrink-0 gap-2 sm:flex">
          <span className="rounded-[10px] border border-border bg-surface px-3.5 py-2.25 text-[15px] font-semibold text-ink">
            Filter
          </span>
          <span className="rounded-[10px] bg-ink px-3.5 py-2.25 text-[15px] font-semibold text-surface">
            + Add job
          </span>
        </div>
      </div>

      <div className="overflow-x-auto bg-bg">
        <div className="relative flex min-w-299.5 gap-4 p-6">
          {DEFAULT_COLUMNS.map((column) => (
            <KanbanColumn key={column.name} column={column} jobs={sampleJobs[column.name] ?? []} />
          ))}

          <div className="flex min-w-px flex-1 flex-col items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-dashed border-border text-muted">
            <span className="text-[24px] font-medium">+</span>
            <span className="text-[13px] font-semibold">Add column</span>
          </div>

          {/* Column menu, shown open on "Followed up" as in the design. */}
          <div className="absolute top-16 left-156.5 flex w-45 flex-col gap-0.5 rounded-xl border border-border bg-surface p-1.5 shadow-[0px_12px_28px_-4px_rgba(23,23,28,0.14)]">
            {menuItems.map((item, i) => (
              <span
                key={item}
                className={`rounded-lg px-2.5 py-2 text-[13px] font-medium ${
                  i === 0 ? "bg-subtle" : ""
                } ${item === "Delete column" ? "text-danger" : "text-ink"}`}
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
