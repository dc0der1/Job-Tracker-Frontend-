import type { Metadata } from "next";
import { logout } from "@/actions/auth";
import { DEFAULT_COLUMNS, KanbanColumn } from "@/components/board/KanbanColumn";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";

export const metadata: Metadata = { title: "Dashboard – Trackr" };

// Access is guarded by src/proxy.ts: visitors without a session are redirected
// to /login before this page renders.
export default function DashboardPage() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-bg">
      <header className="flex items-center justify-between border-b border-border bg-surface px-6 py-4 md:px-10">
        <Logo />
        <form action={logout}>
          <Button type="submit" variant="secondary" size="sm">
            Log out
          </Button>
        </form>
      </header>

      <main className="flex flex-1 flex-col px-6 py-8 md:px-10">
        <div className="flex flex-1 flex-col overflow-hidden rounded-[20px] border border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 pt-5 pb-4.5">
            <div className="flex flex-col gap-1">
              <p className="text-[12px] font-medium whitespace-pre text-muted">{"My boards  /  My job search"}</p>
              <h1 className="text-[20px] font-bold tracking-[-0.2px] text-ink">My job search</h1>
              <p className="text-[13px] text-muted">
                Your board starts with the default columns. Add a job to start tracking.
              </p>
            </div>
            {/* TODO: enable once the jobs API exists. */}
            <Button size="sm" disabled title="Coming soon">
              + Add job
            </Button>
          </div>

          <div className="flex flex-1 overflow-x-auto bg-bg">
            <div className="flex flex-1 gap-4 p-6">
              {DEFAULT_COLUMNS.map((column) => (
                <KanbanColumn key={column.name} column={column} jobs={[]} interactive />
              ))}
              {/* TODO: add-column flow. */}
              <button
                type="button"
                disabled
                title="Coming soon"
                className="flex min-h-112.5 w-60 shrink-0 flex-col items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-dashed border-border text-muted"
              >
                <span className="text-[24px] font-medium">+</span>
                <span className="text-[13px] font-semibold">Add column</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
