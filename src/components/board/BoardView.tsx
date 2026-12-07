"use client";

import Link from "next/link";
import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type Modifier,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { clearBoardJobs, deleteBoardJobs, updateBoard } from "@/actions/boards";
import { createColumn, moveColumn } from "@/actions/columns";
import { createJob, deleteJob, moveJob, updateJob } from "@/actions/jobs";
import type { ColumnResponse, JobResponse, KanbanResponse } from "@/lib/api";
import { useRefreshOnReturn } from "@/lib/useRefreshOnReturn";
import type { BoardFields, JobFields } from "@/lib/validation";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ListActionButton, SelectionBar } from "@/components/ui/SelectionBar";
import { BoardFormDialog, type BoardSubmitResult } from "@/components/boards/BoardFormDialog";
import { ColumnNameField } from "./ColumnNameField";
import { EditableColumn, JobDragPreview, onlyOwnItems, toCardJob, type DragData } from "./EditableColumn";
import { JobDialog, type JobDialogMode, type JobSubmitResult } from "./JobDialog";
import { KanbanColumn } from "./KanbanColumn";
import { chipClass } from "@/lib/columnColors";

function AddColumn({ kanbanId, onCreated }: { kanbanId: string; onCreated: (column: ColumnResponse) => void }) {
  const [adding, setAdding] = useState(false);

  async function handleCreate(name: string): Promise<string | null> {
    const result = await createColumn(kanbanId, name);
    if (!result.ok) return result.error;
    onCreated(result.data);
    setAdding(false);
    return null;
  }

  if (adding) {
    return (
      <div className="w-60 shrink-0 self-start rounded-[14px] bg-subtle p-3">
        <ColumnNameField
          label="New column"
          submitLabel="Add column"
          onSubmit={handleCreate}
          onCancel={() => setAdding(false)}
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setAdding(true)}
      className="flex min-h-112.5 w-60 shrink-0 flex-col items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-dashed border-border text-muted transition-colors hover:border-muted/50 hover:bg-subtle/60 hover:text-ink"
    >
      <span aria-hidden className="text-2xl font-medium">
        +
      </span>
      <span className="text-[13px] font-semibold">Add column</span>
    </button>
  );
}

// ---- Board state helpers ----

const normalize = (columns: ColumnResponse[]): ColumnResponse[] =>
  [...columns]
    .sort((a, b) => a.position - b.position)
    .map((c) => ({ ...c, jobs: [...(c.jobs ?? [])].sort((a, b) => a.sortOrder - b.sortOrder) }));

/** Where a job is: its column's index and its index in that column. */
function locateJob(columns: ColumnResponse[], jobId: UniqueIdentifier) {
  for (let col = 0; col < columns.length; col++) {
    const index = columns[col].jobs.findIndex((j) => j.jobId === jobId);
    if (index >= 0) return { col, index, columnId: columns[col].columnId };
  }
  return null;
}

/** Replaces the columns the server sent back (by id), keeping everything else. */
const mergeColumns = (columns: ColumnResponse[], updated: ColumnResponse[]) =>
  columns.map((c) => {
    const fresh = updated.find((u) => u.columnId === c.columnId);
    return fresh ? normalize([fresh])[0] : c;
  });

const dragType = (data: unknown) => (data as DragData | undefined)?.type;

/** Columns only move sideways; jobs move freely. */
const columnsSideways: Modifier = ({ transform, active }) =>
  dragType(active?.data.current) === "column" ? { ...transform, y: 0 } : transform;

const columnListStrategy = onlyOwnItems(horizontalListSortingStrategy);

const jobLabel = (job: JobResponse) => `${job.company} – ${job.position}`;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The signed-in user's board: columns and jobs can be added, edited, dragged and deleted. */
export function BoardView({ board }: { board: KanbanResponse }) {
  const [columns, setColumns] = useState(() => normalize(board.columns));
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<{ type: "column" | "job"; id: string } | null>(null);
  const [dialog, setDialog] = useState<JobDialogMode | null>(null);
  const [details, setDetails] = useState({ title: board.title, description: board.description });
  const [editingBoard, setEditingBoard] = useState(false);
  // The jobs ticked while choosing which to delete; null when not choosing.
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [confirm, setConfirm] = useState<"delete-selected" | "clear" | null>(null);
  // The board as it was when a job drag started, to undo the drag if saving fails.
  const beforeDrag = useRef<ColumnResponse[] | null>(null);
  const lastOverId = useRef<UniqueIdentifier | null>(null);
  // Only the newest save's response is applied, so quick successive drags
  // can't be undone by an older reply arriving late.
  const saveSeq = useRef(0);
  const dndId = useId();

  // Coming back to this board (Next.js kept it alive but hidden) re-fetches it,
  // e.g. to pick up a new title set on the boards page; take the fresh data.
  useRefreshOnReturn();
  const [source, setSource] = useState(board);
  if (board !== source) {
    setSource(board);
    setColumns(normalize(board.columns));
    setDetails({ title: board.title, description: board.description });
  }

  // Don't leave a dialog open on a page Next.js hides on navigation.
  useLayoutEffect(
    () => () => {
      setDialog(null);
      setEditingBoard(false);
      setConfirm(null);
    },
    [],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  /**
   * Columns are only compared with columns. A job goes to the column under the
   * pointer: onto the closest job in it, or onto the column itself when it's
   * empty or the pointer is below its jobs.
   */
  const collisionDetection: CollisionDetection = useCallback((args) => {
    const containers = args.droppableContainers;
    const columnsOnly = containers.filter((c) => dragType(c.data.current) === "column");

    if (dragType(args.active.data.current) === "column") {
      return closestCenter({ ...args, droppableContainers: columnsOnly });
    }

    const underPointer = pointerWithin({ ...args, droppableContainers: columnsOnly });
    const columnHit = (underPointer.length > 0 ? underPointer : rectIntersection({ ...args, droppableContainers: columnsOnly }))[0];
    if (!columnHit) return lastOverId.current ? [{ id: lastOverId.current }] : [];

    const jobsInColumn = containers.filter((c) => {
      const data = c.data.current as DragData | undefined;
      return data?.type === "job" && data.columnId === columnHit.id;
    });
    const closestJob = jobsInColumn.length > 0 ? closestCenter({ ...args, droppableContainers: jobsInColumn })[0] : undefined;

    // Below the lowest card counts as "end of the column". (Registration order
    // isn't screen order: a card just moved into the column registers last.)
    const lowestBottom = Math.max(...jobsInColumn.map((c) => args.droppableRects.get(c.id)?.bottom ?? -Infinity));
    const belowLast = args.pointerCoordinates !== null && args.pointerCoordinates.y > lowestBottom;

    const hit = closestJob && !belowLast ? closestJob : columnHit;
    lastOverId.current = hit.id;
    return [hit];
  }, []);

  // ---- Columns ----

  const replaceColumn = (updated: ColumnResponse) => setColumns((prev) => mergeColumns(prev, [updated]));

  async function finishColumnDrag({ active: dragged, over }: DragEndEvent) {
    if (!over || dragged.id === over.id) return;
    const from = columns.findIndex((c) => c.columnId === dragged.id);
    const to = columns.findIndex((c) => c.columnId === over.id);
    if (from < 0 || to < 0) return;

    const previous = columns;
    setColumns(arrayMove(columns, from, to).map((c, i) => ({ ...c, position: i })));
    setError(null);

    const seq = ++saveSeq.current;
    const result = await moveColumn(String(dragged.id), to);
    if (seq !== saveSeq.current) return;
    if (result.ok) setColumns(normalize(result.data));
    else {
      setColumns(previous);
      setError(result.error);
    }
  }

  // ---- Jobs: dragging ----

  /** While dragging a job into another column, move it there right away so the gap shows. */
  function handleDragOver({ active: dragged, over }: DragOverEvent) {
    if (dragType(dragged.data.current) !== "job" || !over) return;

    setColumns((prev) => {
      const from = locateJob(prev, dragged.id);
      const overJob = locateJob(prev, over.id);
      const toCol = overJob ? overJob.col : prev.findIndex((c) => c.columnId === over.id);
      if (!from || toCol < 0 || from.col === toCol) return prev;

      // Onto a card: before it, or after it if the dragged card is past its middle.
      let index = prev[toCol].jobs.length;
      if (overJob) {
        const rect = dragged.rect.current.translated;
        const below = rect ? rect.top > over.rect.top + over.rect.height / 2 : false;
        index = overJob.index + (below ? 1 : 0);
      }

      const job = { ...prev[from.col].jobs[from.index], columnId: prev[toCol].columnId };
      return prev.map((c, i) => {
        if (i === from.col) return { ...c, jobs: c.jobs.filter((j) => j.jobId !== job.jobId) };
        if (i === toCol) return { ...c, jobs: [...c.jobs.slice(0, index), job, ...c.jobs.slice(index)] };
        return c;
      });
    });
  }

  async function finishJobDrag({ active: dragged, over }: DragEndEvent) {
    const before = beforeDrag.current;
    beforeDrag.current = null;
    if (!before) return;
    if (!over) {
      setColumns(before); // dropped outside the board
      return;
    }

    // Reordering inside the column the card is in now: onto another card, or
    // onto the column's empty space below the cards (= to the bottom).
    let next = columns;
    const current = locateJob(next, dragged.id);
    const overJob = locateJob(next, over.id);
    if (current) {
      const lastIndex = next[current.col].jobs.length - 1;
      const target =
        overJob && overJob.col === current.col ? overJob.index : over.id === next[current.col].columnId ? lastIndex : current.index;
      if (target !== current.index) {
        next = next.map((c, i) => (i === current.col ? { ...c, jobs: arrayMove(c.jobs, current.index, target) } : c));
      }
    }

    const was = locateJob(before, dragged.id);
    const now = locateJob(next, dragged.id);
    setColumns(next);
    if (!was || !now || (was.columnId === now.columnId && was.index === now.index)) return;

    setError(null);
    const seq = ++saveSeq.current;
    const result = await moveJob(String(dragged.id), now.columnId, now.index);
    if (seq !== saveSeq.current) return;
    if (result.ok) setColumns((prev) => mergeColumns(prev, result.data));
    else {
      setColumns(before);
      setError(result.error ?? "Couldn’t move the job.");
    }
  }

  function handleDragStart({ active: dragged }: DragStartEvent) {
    const type = dragType(dragged.data.current) ?? "column";
    setActive({ type, id: String(dragged.id) });
    lastOverId.current = null;
    if (type === "job") beforeDrag.current = columns;
  }

  function handleDragEnd(event: DragEndEvent) {
    setActive(null);
    if (dragType(event.active.data.current) === "job") void finishJobDrag(event);
    else void finishColumnDrag(event);
  }

  function handleDragCancel() {
    setActive(null);
    if (beforeDrag.current) setColumns(beforeDrag.current);
    beforeDrag.current = null;
  }

  // ---- Jobs: dialog (add / edit / delete) ----

  async function submitJob(fields: JobFields, columnId: string): Promise<JobSubmitResult> {
    if (!dialog) return null;

    if (dialog.kind === "create") {
      const result = await createJob(columnId, fields);
      if (!result.ok) return { error: result.error, fieldErrors: result.fieldErrors };
      setColumns((prev) => prev.map((c) => (c.columnId === columnId ? { ...c, jobs: [...c.jobs, result.data] } : c)));
      setDialog(null);
      return null;
    }

    const { job } = dialog;
    const result = await updateJob(job.jobId, fields);
    if (!result.ok) return { error: result.error, fieldErrors: result.fieldErrors };
    setColumns((prev) =>
      prev.map((c) => ({ ...c, jobs: c.jobs.map((j) => (j.jobId === job.jobId ? { ...result.data, columnId: j.columnId } : j)) })),
    );

    // Picking another column in the dialog moves the job to the bottom of it.
    if (columnId !== job.columnId) {
      const target = columns.find((c) => c.columnId === columnId);
      const moved = await moveJob(job.jobId, columnId, target?.jobs.length ?? 0);
      if (!moved.ok) return { error: moved.error ?? "Saved, but couldn’t move the job to the new column." };
      setColumns((prev) => mergeColumns(prev, moved.data));
    }
    setDialog(null);
    return null;
  }

  async function removeJob(): Promise<string | null> {
    if (dialog?.kind !== "edit") return null;
    const { jobId } = dialog.job;
    const result = await deleteJob(jobId);
    if (!result.ok) return result.error ?? "Couldn’t delete the job.";
    setColumns((prev) => prev.map((c) => ({ ...c, jobs: c.jobs.filter((j) => j.jobId !== jobId) })));
    setDialog(null);
    return null;
  }

  // ---- Jobs: deleting several, or all of them ----

  const allJobIds = columns.flatMap((c) => c.jobs.map((j) => j.jobId));

  function toggleJob(jobId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(jobId)) next.delete(jobId);
      else next.add(jobId);
      return next;
    });
  }

  async function deleteSelectedJobs(): Promise<string | null> {
    if (!selected || selected.size === 0) return null;
    const result = await deleteBoardJobs(board.kanbanId, [...selected]);
    if (!result.ok) return result.error ?? "Couldn’t delete the jobs.";
    setColumns(normalize(result.data.columns));
    setSelected(null);
    setConfirm(null);
    return null;
  }

  async function clearColumns(): Promise<string | null> {
    const result = await clearBoardJobs(board.kanbanId);
    if (!result.ok) return result.error ?? "Couldn’t clear the columns.";
    setColumns(normalize(result.data.columns));
    setSelected(null);
    setConfirm(null);
    return null;
  }

  // ---- Board title and description ----

  async function saveBoardDetails(fields: BoardFields): Promise<BoardSubmitResult> {
    const result = await updateBoard(board.kanbanId, fields);
    if (!result.ok) return { error: result.error, fieldErrors: result.fieldErrors };
    // Only the details changed; keep the columns as they are on screen.
    setDetails({ title: result.data.title, description: result.data.description });
    setEditingBoard(false);
    return null;
  }

  // ---- Screen reader announcements ----

  const describe = (id: UniqueIdentifier) => {
    const column = columns.find((c) => c.columnId === id);
    if (column) return `${column.name} column`;
    const at = locateJob(columns, id);
    return at ? jobLabel(columns[at.col].jobs[at.index]) : "Item";
  };
  /** Where the dragged item would land, described from what it's over. */
  const whereDropped = (activeId: UniqueIdentifier, overId: UniqueIdentifier) => {
    const overJob = locateJob(columns, overId);
    if (overJob) {
      const column = columns[overJob.col];
      return `${column.name}, position ${overJob.index + 1} of ${column.jobs.length}`;
    }
    const index = columns.findIndex((c) => c.columnId === overId);
    if (index < 0) return "the board";
    if (locateJob(columns, activeId)) return `the bottom of ${columns[index].name}`;
    return `position ${index + 1} of ${columns.length}`;
  };

  const announcements: Announcements = {
    onDragStart: ({ active: a }) =>
      dragType(a.data.current) === "job"
        ? `Picked up ${describe(a.id)}.`
        : `Picked up ${describe(a.id)}. Use the left and right arrow keys to move it, Space to drop it, or Escape to cancel.`,
    onDragOver: ({ active: a, over }) => (over ? `${describe(a.id)} is over ${whereDropped(a.id, over.id)}.` : undefined),
    onDragEnd: ({ active: a, over }) => (over ? `${describe(a.id)} dropped at ${whereDropped(a.id, over.id)}.` : undefined),
    onDragCancel: ({ active: a }) => `Moving ${describe(a.id)} was cancelled.`,
  };

  const activeColumn = active?.type === "column" ? columns.find((c) => c.columnId === active.id) : undefined;
  const activeJob = active?.type === "job" ? (() => {
    const at = locateJob(columns, active.id);
    return at ? columns[at.col].jobs[at.index] : undefined;
  })() : undefined;

  return (
    <div className="flex flex-1 flex-col gap-4">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 self-start rounded-lg px-2 py-1.5 -ml-2 text-sm font-semibold text-muted transition-colors hover:bg-subtle hover:text-ink"
      >
        <span aria-hidden>←</span> All boards
      </Link>
      <div className="flex flex-1 flex-col overflow-hidden rounded-[20px] border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 pt-5 pb-4.5">
          <div className="flex min-w-0 flex-col gap-1">
            <nav aria-label="Breadcrumb">
              <ol className="flex gap-2 text-xs font-medium text-muted">
                <li>
                  <Link href="/dashboard" className="hover:text-ink hover:underline">
                    My boards
                  </Link>
                </li>
                <li aria-hidden>/</li>
                <li aria-current="page" className="truncate">
                  {details.title}
                </li>
              </ol>
            </nav>
            <h1 className="text-xl font-bold tracking-[-0.2px] wrap-break-word text-ink">{details.title}</h1>
            {details.description && <p className="text-[13px] wrap-break-word text-muted">{details.description}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {allJobIds.length > 0 && !selected && (
              <>
                <ListActionButton onClick={() => setSelected(new Set())}>Select</ListActionButton>
                <ListActionButton danger onClick={() => setConfirm("clear")}>
                  Clear columns
                </ListActionButton>
              </>
            )}
            <Button variant="secondary" size="sm" onClick={() => setEditingBoard(true)}>
              Edit board
            </Button>
            <Button
              size="sm"
              disabled={columns.length === 0}
              title={columns.length === 0 ? "Add a column first" : undefined}
              onClick={() => columns[0] && setDialog({ kind: "create", columnId: columns[0].columnId })}
            >
              + Add job
            </Button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 border-b border-danger/20 bg-danger/5 px-6 py-3 text-sm font-medium text-danger"
          >
            {error}
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-[13px] font-semibold underline-offset-2 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {selected && (
          <div className="border-b border-border px-6 py-3">
            <SelectionBar
              selected={selected.size}
              total={allJobIds.length}
              noun="jobs"
              onSelectAll={() => setSelected(new Set(allJobIds))}
              onSelectNone={() => setSelected(new Set())}
              onDelete={() => setConfirm("delete-selected")}
              onCancel={() => setSelected(null)}
            />
          </div>
        )}

        <div className="flex flex-1 overflow-x-auto bg-bg">
          <div className="flex flex-1 gap-4 p-6">
            <DndContext
              id={dndId}
              sensors={sensors}
              collisionDetection={collisionDetection}
              modifiers={[columnsSideways]}
              accessibility={{ announcements }}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
            >
              <SortableContext items={columns.map((c) => c.columnId)} strategy={columnListStrategy}>
                {columns.map((column) => (
                  <EditableColumn
                    key={column.columnId}
                    column={column}
                    onRenamed={replaceColumn}
                    onDeleted={(id) => setColumns((prev) => prev.filter((c) => c.columnId !== id))}
                    onError={setError}
                    onAddJob={(columnId) => setDialog({ kind: "create", columnId })}
                    onOpenJob={(job) => setDialog({ kind: "edit", job })}
                    selection={selected ? { selected, onToggle: toggleJob } : undefined}
                  />
                ))}
              </SortableContext>

              {/* A lifted copy follows the pointer; the original stays as a faded placeholder. */}
              <DragOverlay>
                {activeColumn && (
                  <KanbanColumn
                    column={{ name: activeColumn.name, chipClass: chipClass(activeColumn) }}
                    jobs={activeColumn.jobs.map(toCardJob)}
                    count={activeColumn.jobs.length}
                    className="h-full rotate-1 cursor-grabbing shadow-[0px_16px_32px_-8px_rgba(23,23,28,0.25)]"
                  />
                )}
                {activeJob && <JobDragPreview job={activeJob} />}
              </DragOverlay>
            </DndContext>
            <AddColumn kanbanId={board.kanbanId} onCreated={(column) => setColumns((prev) => [...prev, ...normalize([column])])} />
          </div>
        </div>

        {confirm === "delete-selected" && selected && (
          <ConfirmDialog
            title={`Delete ${plural(selected.size, "job", "jobs")}?`}
            confirmLabel="Delete jobs"
            onConfirm={deleteSelectedJobs}
            onClose={() => setConfirm(null)}
          >
            The selected {selected.size === 1 ? "job" : "jobs"} will be deleted from this board. This can’t be undone.
          </ConfirmDialog>
        )}

        {confirm === "clear" && (
          <ConfirmDialog
            title="Clear all columns?"
            confirmLabel="Clear columns"
            onConfirm={clearColumns}
            onClose={() => setConfirm(null)}
          >
            All {plural(allJobIds.length, "job", "jobs")} on “{details.title}” will be deleted. The columns stay, and
            your other boards aren’t touched. This can’t be undone.
          </ConfirmDialog>
        )}

        {editingBoard && (
          <BoardFormDialog
            initial={{ title: details.title, description: details.description ?? "" }}
            onSubmit={saveBoardDetails}
            onClose={() => setEditingBoard(false)}
          />
        )}

        {dialog && (
          <JobDialog
            // A fresh form for every job opened.
            key={dialog.kind === "edit" ? dialog.job.jobId : `new-${dialog.columnId}`}
            mode={dialog}
            columns={columns}
            onSubmit={submitJob}
            onDelete={dialog.kind === "edit" ? removeJob : undefined}
            onClose={() => setDialog(null)}
          />
        )}
      </div>
    </div>
  );
}
