"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { createBoard, deleteBoard, deleteBoards, updateBoard } from "@/actions/boards";
import type { KanbanResponse } from "@/lib/api";
import { useRefreshOnReturn } from "@/lib/useRefreshOnReturn";
import type { BoardFields } from "@/lib/validation";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LockIcon } from "@/components/ui/LockIcon";
import { ListActionButton, SelectionBar } from "@/components/ui/SelectionBar";
import { chipClassForPosition } from "@/components/board/KanbanColumn";
import { BoardFormDialog, type BoardSubmitResult } from "./BoardFormDialog";

type DialogState =
  | { kind: "create" }
  | { kind: "edit"; board: KanbanResponse }
  | { kind: "delete"; board: KanbanResponse }
  | { kind: "delete-many"; boards: KanbanResponse[]; all: boolean }
  | null;

/** Locked boards come without their jobs, so use the columns' counts for them. */
const columnJobs = (board: KanbanResponse, column: KanbanResponse["columns"][number]) =>
  board.locked ? column.count : (column.jobs?.length ?? 0);
const jobCount = (board: KanbanResponse) => board.columns.reduce((sum, c) => sum + columnJobs(board, c), 0);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "Their 16 columns and 42 jobs will be deleted too." */
function manyBoardsSummary(boards: KanbanResponse[]) {
  const columns = boards.reduce((sum, b) => sum + b.columns.length, 0);
  const jobs = boards.reduce((sum, b) => sum + jobCount(b), 0);
  if (columns === 0) return "";
  return `Their ${plural(columns, "column", "columns")}${jobs > 0 ? ` and ${plural(jobs, "job", "jobs")}` : ""} will be deleted too.`;
}

/** How many column chips a card shows before "+N more". */
const PREVIEW_COLUMNS = 4;

/** While choosing boards to delete: whether this one is chosen, and how to change it. */
type Selection = { checked: boolean; onToggle: () => void };

function BoardCard({
  board,
  onEdit,
  onDelete,
  selection,
}: {
  board: KanbanResponse;
  onEdit: () => void;
  onDelete: () => void;
  selection?: Selection;
}) {
  const columns = [...board.columns].sort((a, b) => a.position - b.position);
  const jobs = jobCount(board);

  return (
    <article
      className={`group relative flex min-h-48 w-full flex-col gap-4 rounded-[18px] border p-5 transition-[border-color,box-shadow] ${
        selection?.checked ? "ring-2 ring-accent " : ""
      }${
        board.locked
          ? "border-dashed border-border bg-bg"
          : "border-border bg-surface hover:border-muted/40 hover:shadow-[0px_12px_28px_-12px_rgba(23,23,28,0.18)] has-focus-visible:ring-2 has-focus-visible:ring-accent"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          {board.locked && (
            <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.88px] text-muted">
              <LockIcon />
              LOCKED
            </span>
          )}
          <h2 className={`text-[17px] font-bold tracking-[-0.2px] wrap-break-word ${board.locked ? "text-muted" : "text-ink"}`}>
            {selection ? (
              // The label's ::after covers the card, so clicking anywhere ticks the box.
              <label className="flex cursor-pointer items-start gap-2.5 after:absolute after:inset-0 after:rounded-[18px]">
                <input
                  type="checkbox"
                  checked={selection.checked}
                  onChange={selection.onToggle}
                  className="relative z-10 mt-1 size-4 shrink-0 accent-accent"
                />
                {board.title}
              </label>
            ) : board.locked ? (
              board.title
            ) : (
              // The link's ::after covers the card, so clicking anywhere opens the board.
              <Link
                href={`/dashboard/${board.kanbanId}`}
                className="after:absolute after:inset-0 after:rounded-[18px] focus-visible:outline-none"
              >
                {board.title}
              </Link>
            )}
          </h2>
          {board.description ? (
            <p className="line-clamp-2 text-[13px] leading-relaxed text-muted">{board.description}</p>
          ) : (
            <p className="text-[13px] text-muted/70 italic">No description</p>
          )}
        </div>
        {/* Above the stretched link, so the menu stays clickable. */}
        {!selection && (
        <ActionMenu
          label={`${board.title} board options`}
          className="relative z-10"
          actions={[
            ...(board.locked ? [] : [{ label: "Edit board", onSelect: onEdit }]),
            { label: "Delete board", onSelect: onDelete, danger: true },
          ]}
        />
        )}
      </div>

      {columns.length > 0 && (
        <ul aria-label="Columns" className="flex flex-wrap gap-1.5">
          {columns.slice(0, PREVIEW_COLUMNS).map((column) => (
            <li
              key={column.columnId}
              className={`rounded-md px-2 py-0.75 text-xs font-semibold text-ink ${chipClassForPosition(column.position)}`}
            >
              {column.name} <span className="font-medium text-muted">{columnJobs(board, column)}</span>
            </li>
          ))}
          {columns.length > PREVIEW_COLUMNS && (
            <li className="rounded-md bg-subtle px-2 py-0.75 text-xs font-medium text-muted">
              +{columns.length - PREVIEW_COLUMNS} more
            </li>
          )}
        </ul>
      )}

      <p className="mt-auto text-xs font-medium text-muted">
        {plural(columns.length, "column", "columns")} · {plural(jobs, "job", "jobs")}
      </p>
    </article>
  );
}

/** The signed-in user's boards: open one, or create, edit and delete boards. */
export function BoardsView({
  boards: initialBoards,
  maxBoards,
}: {
  boards: KanbanResponse[];
  /** The plan's board limit; left out if the plan couldn't be loaded. */
  maxBoards?: number;
}) {
  const router = useRouter();
  const [boards, setBoards] = useState(initialBoards);
  const [dialog, setDialog] = useState<DialogState>(null);
  /** Chosen boards while choosing several to delete; null when not choosing. */
  const [selected, setSelected] = useState<Set<string> | null>(null);

  // Coming back to this page re-fetches the boards (job counts may have
  // changed); take the fresh list when it arrives.
  useRefreshOnReturn();
  const [source, setSource] = useState(initialBoards);
  if (initialBoards !== source) {
    setSource(initialBoards);
    setBoards(initialBoards);
  }

  // Don't leave a dialog open (or boards chosen) on a page Next.js hides on navigation.
  useLayoutEffect(
    () => () => {
      setDialog(null);
      setSelected(null);
    },
    [],
  );

  async function submitBoard(fields: BoardFields): Promise<BoardSubmitResult> {
    if (dialog?.kind === "edit") {
      const result = await updateBoard(dialog.board.kanbanId, fields);
      if (!result.ok) return { error: result.error, fieldErrors: result.fieldErrors };
      setBoards((prev) => prev.map((b) => (b.kanbanId === result.data.kanbanId ? result.data : b)));
      setDialog(null);
      return null;
    }

    const result = await createBoard(fields);
    if (!result.ok) return { error: result.error, fieldErrors: result.fieldErrors };
    setBoards((prev) => [...prev, result.data]);
    setDialog(null);
    // Like GitHub Projects: a new board opens right away.
    router.push(`/dashboard/${result.data.kanbanId}`);
    return null;
  }

  async function confirmDelete(): Promise<string | null> {
    if (dialog?.kind !== "delete") return null;
    const { kanbanId } = dialog.board;
    const result = await deleteBoard(kanbanId);
    if (!result.ok) return result.error ?? "Couldn’t delete the board.";
    setBoards((prev) => prev.filter((b) => b.kanbanId !== kanbanId));
    setDialog(null);
    return null;
  }

  async function confirmDeleteMany(): Promise<string | null> {
    if (dialog?.kind !== "delete-many") return null;
    const ids = dialog.boards.map((b) => b.kanbanId);
    const result = await deleteBoards(ids);
    if (!result.ok) return result.error ?? "Couldn’t delete the boards.";
    const gone = new Set(ids);
    setBoards((prev) => prev.filter((b) => !gone.has(b.kanbanId)));
    setSelected(null);
    setDialog(null);
    return null;
  }

  const toggle = (kanbanId: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(kanbanId)) next.delete(kanbanId);
      else next.add(kanbanId);
      return next;
    });

  const usable = boards.filter((b) => !b.locked);
  const locked = boards.filter((b) => b.locked);
  const card = (board: KanbanResponse) => (
    <li key={board.kanbanId} className="flex">
      <BoardCard
        board={board}
        onEdit={() => setDialog({ kind: "edit", board })}
        onDelete={() => setDialog({ kind: "delete", board })}
        selection={
          selected ? { checked: selected.has(board.kanbanId), onToggle: () => toggle(board.kanbanId) } : undefined
        }
      />
    </li>
  );

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] font-bold tracking-[-0.4px] text-ink">My boards</h1>
          <p className="text-sm text-muted">
            {boards.length === 0
              ? "Create a board for each job search, like summer internships or graduate programs."
              : maxBoards === undefined
                ? plural(usable.length, "board", "boards")
                : `${usable.length} of ${maxBoards} boards`}
            {locked.length > 0 && ` · ${locked.length} locked`}
            {maxBoards !== undefined && usable.length >= maxBoards && (
              <>
                {" · "}
                <Link href="/dashboard/plan" className="font-semibold text-accent hover:underline">
                  Need more?
                </Link>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {boards.length > 0 && !selected && (
            <>
              <ListActionButton onClick={() => setSelected(new Set())}>Select</ListActionButton>
              <ListActionButton danger onClick={() => setDialog({ kind: "delete-many", boards, all: true })}>
                Delete all
              </ListActionButton>
            </>
          )}
          <Button size="sm" onClick={() => setDialog({ kind: "create" })}>
            + New board
          </Button>
        </div>
      </div>

      {selected && (
        <SelectionBar
          selected={selected.size}
          total={boards.length}
          noun="boards"
          onSelectAll={() => setSelected(new Set(boards.map((b) => b.kanbanId)))}
          onSelectNone={() => setSelected(new Set())}
          onDelete={() =>
            setDialog({ kind: "delete-many", boards: boards.filter((b) => selected.has(b.kanbanId)), all: false })
          }
          onCancel={() => setSelected(null)}
        />
      )}

      {boards.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-[20px] border-[1.5px] border-dashed border-border p-10 text-center">
          <p className="text-base font-semibold text-ink">You don’t have any boards yet</p>
          <p className="max-w-sm text-sm text-muted">
            A board starts with the columns Applied, Interviewed, Followed up and Offer. You can change them later.
          </p>
          <Button onClick={() => setDialog({ kind: "create" })} className="mt-2">
            Create your first board
          </Button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {usable.map(card)}
          <li className="flex">
            <button
              type="button"
              onClick={() => setDialog({ kind: "create" })}
              className="flex min-h-48 flex-1 flex-col items-center justify-center gap-1.5 rounded-[18px] border-[1.5px] border-dashed border-border text-muted transition-colors hover:border-muted/50 hover:bg-subtle/60 hover:text-ink"
            >
              <span aria-hidden className="text-2xl font-medium">
                +
              </span>
              <span className="text-[13px] font-semibold">New board</span>
            </button>
          </li>
        </ul>
      )}

      {locked.length > 0 && (
        <section aria-labelledby="locked-boards" className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="locked-boards" className="flex items-center gap-2 text-base font-bold text-ink">
              <LockIcon className="text-ink" />
              Locked on the free plan
            </h2>
            <p className="text-sm text-muted">
              These boards are kept safe but can’t be opened or changed. You can delete them, or{" "}
              <Link href="/dashboard/plan" className="font-semibold text-accent hover:underline">
                upgrade to Premium
              </Link>{" "}
              to use them again.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{locked.map(card)}</ul>
        </section>
      )}

      {(dialog?.kind === "create" || dialog?.kind === "edit") && (
        <BoardFormDialog
          key={dialog.kind === "edit" ? dialog.board.kanbanId : "new"}
          initial={
            dialog.kind === "edit"
              ? { title: dialog.board.title, description: dialog.board.description ?? "" }
              : undefined
          }
          onSubmit={submitBoard}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.kind === "delete-many" && (
        <ConfirmDialog
          title={
            dialog.all
              ? `Delete all ${plural(dialog.boards.length, "board", "boards")}?`
              : `Delete ${plural(dialog.boards.length, "board", "boards")}?`
          }
          confirmLabel={dialog.all ? "Delete all boards" : "Delete boards"}
          onConfirm={confirmDeleteMany}
          onClose={() => setDialog(null)}
        >
          {manyBoardsSummary(dialog.boards)} This can’t be undone.
        </ConfirmDialog>
      )}

      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title={`Delete “${dialog.board.title}”?`}
          confirmLabel="Delete board"
          onConfirm={confirmDelete}
          onClose={() => setDialog(null)}
        >
          Its {plural(dialog.board.columns.length, "column", "columns")}
          {jobCount(dialog.board) > 0 && ` and ${plural(jobCount(dialog.board), "job", "jobs")}`} will be deleted too. This
          can’t be undone.
        </ConfirmDialog>
      )}
    </div>
  );
}
