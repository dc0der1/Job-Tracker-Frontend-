import type { Metadata } from "next";
import { Suspense } from "react";
import { BoardsView } from "@/components/boards/BoardsView";
import { LoadError } from "@/components/ui/LoadError";
import { getAccount } from "@/lib/account";
import { getBoards } from "@/lib/board";

export const metadata: Metadata = { title: "My boards – Trackr" };

/** The user's boards: open one, or create, edit and delete boards. */
export default function BoardsPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<BoardsSkeleton />}>
      <Boards searchParams={searchParams} />
    </Suspense>
  );
}

async function Boards({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const [{ password }, result, account] = await Promise.all([searchParams, getBoards(), getAccount()]);
  // Just set a new password with a reset link (see actions/password.ts).
  const changed = password === "changed" && (
    <p role="status" className="rounded-xl bg-followed px-4 py-3 text-sm font-medium text-ink">
      Your password has been changed. You’re logged in here, and logged out on your other devices.
    </p>
  );
  if (!result.ok) return <LoadError message={result.error} retryHref="/dashboard" />;
  const view = <BoardsView boards={result.boards} maxBoards={account.ok ? account.account.maxBoards : undefined} />;
  if (!changed) return view;
  return (
    <div className="flex flex-1 flex-col gap-6">
      {changed}
      {view}
    </div>
  );
}

function BoardsSkeleton() {
  return (
    <div aria-busy aria-label="Loading your boards" className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="h-7 w-40 animate-pulse rounded bg-subtle" />
        <div className="h-4 w-24 animate-pulse rounded bg-subtle" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="min-h-48 animate-pulse rounded-[18px] bg-subtle" />
        ))}
      </div>
    </div>
  );
}
