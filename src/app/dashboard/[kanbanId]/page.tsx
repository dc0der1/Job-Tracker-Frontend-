import type { Metadata } from "next";
import { Suspense } from "react";
import { BoardView } from "@/components/board/BoardView";
import { LoadError } from "@/components/ui/LoadError";
import { getBoardById } from "@/lib/board";

export const metadata: Metadata = { title: "Board – Trackr" };

// The board id is only known at request time, so (with Cache Components)
// reading it has to happen inside <Suspense>, together with loading the board.
export default function BoardPage({ params }: PageProps<"/dashboard/[kanbanId]">) {
  return (
    <Suspense fallback={<BoardSkeleton />}>
      {params.then(({ kanbanId }) => (
        <Board kanbanId={kanbanId} />
      ))}
    </Suspense>
  );
}

async function Board({ kanbanId }: { kanbanId: string }) {
  const result = await getBoardById(kanbanId);
  if (!result.ok) {
    return (
      <LoadError
        message={result.error}
        retryHref={result.notFound || result.locked ? undefined : `/dashboard/${kanbanId}`}
        planLink={result.locked}
        backToBoards
      />
    );
  }
  // Keyed by board, so switching boards never carries one board's state into another.
  return <BoardView key={result.board.kanbanId} board={result.board} />;
}

function BoardSkeleton() {
  return (
    <div aria-busy aria-label="Loading your board" className="flex flex-1 flex-col gap-4">
      <div className="h-5 w-28 animate-pulse rounded bg-subtle" />
      <div className="flex flex-1 flex-col overflow-hidden rounded-[20px] border border-border bg-surface">
        <div className="flex flex-col gap-2 border-b border-border px-6 pt-5 pb-4.5">
          <div className="h-3 w-40 animate-pulse rounded bg-subtle" />
          <div className="h-5 w-56 animate-pulse rounded bg-subtle" />
          <div className="h-3 w-72 animate-pulse rounded bg-subtle" />
        </div>
        <div className="flex flex-1 gap-4 bg-bg p-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="min-h-112.5 w-60 shrink-0 animate-pulse rounded-[14px] bg-subtle" />
          ))}
        </div>
      </div>
    </div>
  );
}
