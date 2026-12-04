import type { Metadata } from "next";
import { Suspense } from "react";
import { BoardsView } from "@/components/boards/BoardsView";
import { LoadError } from "@/components/ui/LoadError";
import { getAccount } from "@/lib/account";
import { getBoards } from "@/lib/board";

export const metadata: Metadata = { title: "My boards – Trackr" };

/** The user's boards: open one, or create, edit and delete boards. */
export default function BoardsPage() {
  return (
    <Suspense fallback={<BoardsSkeleton />}>
      <Boards />
    </Suspense>
  );
}

async function Boards() {
  const [result, account] = await Promise.all([getBoards(), getAccount()]);
  if (!result.ok) return <LoadError message={result.error} retryHref="/dashboard" />;
  return <BoardsView boards={result.boards} maxBoards={account.ok ? account.account.maxBoards : undefined} />;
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
