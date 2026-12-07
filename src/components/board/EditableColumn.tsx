"use client";

import { useState } from "react";
import { SortableContext, useSortable, verticalListSortingStrategy, type SortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { deleteColumn, renameColumn, setColumnColor, setColumnStage } from "@/actions/columns";
import type { ColumnResponse, JobResponse } from "@/lib/api";
import { CONTACT_TYPE_LABELS, badgeColor, formatAppliedDate, formatPlace, type Stage } from "@/lib/jobs";
import { JobCard, type Job } from "@/components/ui/JobCard";
import { ColumnMenu } from "./ColumnMenu";
import { ColumnNameField } from "./ColumnNameField";
import { ColumnChip, KanbanColumn } from "./KanbanColumn";
import { chipClass, type ColumnColor } from "@/lib/columnColors";

/** Drag data, so the board can tell columns and jobs apart. */
export type DragData = { type: "column" } | { type: "job"; columnId: string };

/**
 * A list only animates while one of its own items is dragged. Without this,
 * dnd-kit would shift the columns around while a job is dragged over them
 * (and the jobs while a column is dragged).
 */
export const onlyOwnItems =
  (strategy: SortingStrategy): SortingStrategy =>
  (args) =>
    args.activeIndex === -1 ? null : strategy(args);

const jobListStrategy = onlyOwnItems(verticalListSortingStrategy);

/** A job as the shared JobCard shows it: company, position, applied date, place, follow-up, deadline and contact type. */
export function toCardJob(job: JobResponse): Job {
  return {
    company: job.company,
    brandColor: badgeColor(job.company),
    title: job.position,
    meta: [
      job.appliedDate ? formatAppliedDate(job.appliedDate) : null,
      formatPlace(job.location, job.workMode) || null,
      job.followUpDate ? `Follow up ${formatAppliedDate(job.followUpDate)}` : null,
      job.deadline ? `Closes ${formatAppliedDate(job.deadline)}` : null,
      job.contactType ? CONTACT_TYPE_LABELS[job.contactType] : null,
    ].filter((item): item is string => item !== null),
  };
}

/** While choosing jobs to delete: which are chosen, and how to tick one. */
export type JobSelection = { selected: ReadonlySet<string>; onToggle: (jobId: string) => void };

function SortableJob({ job, onOpen, selection }: { job: JobResponse; onOpen: () => void; selection?: JobSelection }) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id: job.jobId,
    data: { type: "job", columnId: job.columnId } satisfies DragData,
    // No dragging while choosing jobs: a click ticks the box instead.
    disabled: Boolean(selection),
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      // Mouse/touch drag anywhere on the card. The card itself is a button that
      // opens the job (with a "Column" picker), which is the keyboard way to move it.
      onPointerDown={(e) => listeners?.onPointerDown?.(e)}
      className={`w-full touch-manipulation ${isDragging ? "opacity-40" : ""}`}
    >
      {selection ? (
        <JobCard
          job={toCardJob(job)}
          selection={{ checked: selection.selected.has(job.jobId), onToggle: () => selection.onToggle(job.jobId) }}
          className="w-full"
        />
      ) : (
        <JobCard job={toCardJob(job)} onOpen={onOpen} className="w-full cursor-grab" />
      )}
    </div>
  );
}

type EditableColumnProps = {
  column: ColumnResponse;
  onRenamed: (column: ColumnResponse) => void;
  onDeleted: (columnId: string) => void;
  onError: (message: string) => void;
  onAddJob: (columnId: string) => void;
  onOpenJob: (job: JobResponse) => void;
  selection?: JobSelection;
};

/** A board column: drag to reorder, rename, delete, and a sortable list of its jobs. */
export function EditableColumn({ column, onRenamed, onDeleted, onError, onAddJob, onOpenJob, selection }: EditableColumnProps) {
  const [editing, setEditing] = useState(false);
  const def = { name: column.name, chipClass: chipClass(column) };
  // While renaming, the column can't be picked up (so selecting text in the
  // field doesn't drag it), but things can still be dropped on it.
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: column.columnId,
    data: { type: "column" } satisfies DragData,
    disabled: { draggable: editing, droppable: false },
  });

  async function handleRename(name: string): Promise<string | null> {
    if (name === column.name) {
      setEditing(false);
      return null;
    }
    const result = await renameColumn(column.columnId, name);
    if (!result.ok) return result.error;
    onRenamed(result.data);
    setEditing(false);
    return null;
  }

  async function handleStage(stage: Stage) {
    const result = await setColumnStage(column.columnId, stage);
    if (result.ok) onRenamed(result.data);
    else onError(result.error);
  }

  async function handleColor(color: ColumnColor) {
    const result = await setColumnColor(column.columnId, color);
    if (result.ok) onRenamed(result.data);
    else onError(result.error);
  }

  async function handleDelete() {
    const result = await deleteColumn(column.columnId);
    if (result.ok) onDeleted(column.columnId);
    else onError(result.error);
  }

  return (
    <KanbanColumn
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`group ${isDragging ? "opacity-40" : ""}`}
      column={def}
      // Live while dragging; the backend keeps its own count in sync.
      count={column.jobs.length}
      // Like GitHub Projects, the whole header is a drag area for the mouse; a
      // short movement threshold (see the sensors) keeps clicks working.
      headerProps={{
        className: editing ? "" : "cursor-grab",
        onPointerDown: (e) => {
          if ((e.target as Element).closest("[data-no-drag]")) return;
          listeners?.onPointerDown?.(e);
        },
      }}
      // Keyboard users move the column with this handle (Space, arrows, Space).
      handle={
        editing ? null : (
          <button
            ref={setActivatorNodeRef}
            {...attributes}
            onKeyDown={(e) => listeners?.onKeyDown?.(e)}
            aria-label={`Move ${column.name} column`}
            title="Drag to move"
            className="absolute top-0.5 left-1/2 flex h-2.5 w-8 -translate-x-1/2 cursor-grab items-center justify-center rounded text-muted opacity-0 transition-opacity group-hover:opacity-100 hover:text-ink focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            <svg aria-hidden width="14" height="6" viewBox="0 0 14 6" fill="currentColor">
              {[1, 7, 13].flatMap((x) => [1, 5].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1" />))}
            </svg>
          </button>
        )
      }
      title={
        editing ? (
          <ColumnNameField
            variant="inline"
            label={`Rename ${column.name} column`}
            submitLabel="Save"
            initialValue={column.name}
            onSubmit={handleRename}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <h2 className="min-w-0">
            <button
              type="button"
              title="Rename column"
              onClick={() => setEditing(true)}
              className="max-w-full truncate rounded-md text-left transition-shadow hover:ring-2 hover:ring-border focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              <ColumnChip column={def} className="block truncate" />
            </button>
          </h2>
        )
      }
      actions={
        editing ? null : (
          <ColumnMenu
            columnName={column.name}
            jobCount={column.jobs.length}
            stage={column.stage}
            onStage={handleStage}
            color={column.color}
            onColor={handleColor}
            onRename={() => setEditing(true)}
            onDelete={handleDelete}
          />
        )
      }
      footer={
        <button
          type="button"
          onClick={() => onAddJob(column.columnId)}
          aria-label={`Add job to ${column.name}`}
          className="w-full rounded-md px-1.5 py-1 text-left text-[13px] font-medium whitespace-pre text-muted transition-colors hover:bg-border/60 hover:text-ink"
        >
          {"+  Add job"}
        </button>
      }
    >
      <SortableContext items={column.jobs.map((j) => j.jobId)} strategy={jobListStrategy}>
        {column.jobs.length > 0 && (
          <ul aria-label={`Jobs in ${column.name}`} className="flex w-full flex-col gap-2.5">
            {column.jobs.map((job) => (
              <li key={job.jobId}>
                <SortableJob job={job} onOpen={() => onOpenJob(job)} selection={selection} />
              </li>
            ))}
          </ul>
        )}
      </SortableContext>
    </KanbanColumn>
  );
}

/** The lifted copy of a job that follows the pointer. */
export function JobDragPreview({ job }: { job: JobResponse }) {
  return (
    <JobCard
      job={toCardJob(job)}
      className="w-full rotate-2 cursor-grabbing shadow-[0px_16px_32px_-8px_rgba(23,23,28,0.3)]"
    />
  );
}
