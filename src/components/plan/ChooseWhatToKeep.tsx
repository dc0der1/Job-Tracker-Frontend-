"use client";

import { useState, type ReactNode } from "react";
import { chooseWhatToKeep } from "@/actions/account";
import type { FolderResponse, KanbanResponse } from "@/lib/api";
import { formatFileSize } from "@/lib/documents";
import { formatStorageLimit, type PlanLimits } from "@/lib/plans";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FileTypeBadge } from "@/components/ui/FileTypeBadge";
import { FolderIcon } from "@/components/ui/FolderIcon";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const jobCount = (board: KanbanResponse) =>
  board.columns.reduce((sum, c) => sum + (board.locked ? c.count : (c.jobs?.length ?? 0)), 0);

function toggle(set: Set<string>, id: string, on: boolean) {
  const next = new Set(set);
  if (on) next.add(id);
  else next.delete(id);
  return next;
}

/**
 * Checkboxes for the boards, folders and files to keep on the free plan, with
 * live counts against its limits. Starts from what's usable now (the oldest).
 * Files can only be kept in a kept folder.
 */
export function ChooseWhatToKeep({
  boards,
  folders,
  limits,
}: {
  boards: KanbanResponse[];
  folders: FolderResponse[];
  limits: PlanLimits;
}) {
  const [boardIds, setBoardIds] = useState(() => new Set(boards.filter((b) => !b.locked).map((b) => b.kanbanId)));
  const [folderIds, setFolderIds] = useState(() => new Set(folders.filter((f) => !f.locked).map((f) => f.folderId)));
  const [documentIds, setDocumentIds] = useState(
    () => new Set(folders.flatMap((f) => f.documents).filter((d) => !d.locked).map((d) => d.documentId)),
  );
  const [confirming, setConfirming] = useState(false);

  const keptDocuments = folders
    .filter((f) => folderIds.has(f.folderId))
    .flatMap((f) => f.documents)
    .filter((d) => documentIds.has(d.documentId));
  const storage = keptDocuments.reduce((sum, d) => sum + d.size, 0);

  const over = {
    boards: boardIds.size > limits.maxBoards,
    folders: folderIds.size > limits.maxFolders,
    files: keptDocuments.length > limits.maxFiles,
    storage: storage > limits.maxStorage,
  };
  const valid = !Object.values(over).some(Boolean);

  function setFolder(folder: FolderResponse, on: boolean) {
    setFolderIds((prev) => toggle(prev, folder.folderId, on));
    // A folder that isn't kept can't keep its files.
    if (!on) {
      setDocumentIds((prev) => {
        const next = new Set(prev);
        folder.documents.forEach((d) => next.delete(d.documentId));
        return next;
      });
    }
  }

  async function submit(): Promise<string | null> {
    const result = await chooseWhatToKeep({
      boardIds: [...boardIds],
      folderIds: [...folderIds],
      documentIds: keptDocuments.map((d) => d.documentId),
    });
    // On success the action redirects to the Plan page.
    return result.ok ? null : result.error;
  }

  return (
    <div className="flex flex-col gap-6 pb-28">
      <Section
        id="choose-boards"
        title="Boards"
        count={`${boardIds.size} of ${limits.maxBoards}`}
        over={over.boards}
        empty={boards.length === 0 ? "You don’t have any boards." : null}
      >
        {boards.map((board) => (
          <Option
            key={board.kanbanId}
            checked={boardIds.has(board.kanbanId)}
            onChange={(on) => setBoardIds((prev) => toggle(prev, board.kanbanId, on))}
            label={board.title}
            detail={`${plural(board.columns.length, "column", "columns")} · ${plural(jobCount(board), "job", "jobs")}`}
          />
        ))}
      </Section>

      <Section
        id="choose-folders"
        title="Folders and files"
        count={`${folderIds.size} of ${limits.maxFolders} folders · ${keptDocuments.length} of ${limits.maxFiles} files · ${formatFileSize(storage)} of ${formatStorageLimit(limits.maxStorage)}`}
        over={over.folders || over.files || over.storage}
        empty={folders.length === 0 ? "You don’t have any folders." : null}
        hint="Files can only be kept in a folder you keep."
      >
        {folders.map((folder) => {
          const kept = folderIds.has(folder.folderId);
          return (
            <li key={folder.folderId} className="flex flex-col gap-2">
              <Option
                as="div"
                checked={kept}
                onChange={(on) => setFolder(folder, on)}
                icon={<FolderIcon />}
                label={folder.name}
                detail={plural(folder.documents.length, "file", "files")}
              />
              {kept && folder.documents.length > 0 && (
                <ul aria-label={`Files in ${folder.name}`} className="ml-8 flex flex-col gap-2">
                  {folder.documents.map((document) => (
                    <Option
                      key={document.documentId}
                      checked={documentIds.has(document.documentId)}
                      onChange={(on) => setDocumentIds((prev) => toggle(prev, document.documentId, on))}
                      icon={<FileTypeBadge type={document.type} />}
                      label={document.fileName}
                      detail={formatFileSize(document.size)}
                    />
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </Section>

      {/* Stays in view while scrolling long lists. The button is on the left, so badges hosts put in the
          bottom-right corner (like Netlify's) can't cover it. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 px-6 py-4 backdrop-blur md:px-10">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <button
            type="button"
            disabled={!valid}
            onClick={() => setConfirming(true)}
            className="rounded-[10px] bg-ink px-5 py-2.75 text-sm font-semibold text-surface transition-colors hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Keep these
          </button>
          <p className={`text-sm ${valid ? "text-muted" : "font-semibold text-danger"}`} role="status">
            {valid
              ? `Keeping ${plural(boardIds.size, "board", "boards")}, ${plural(folderIds.size, "folder", "folders")} and ${plural(keptDocuments.length, "file", "files")}.`
              : overMessage(over, limits)}
          </p>
        </div>
      </div>

      {confirming && (
        <ConfirmDialog
          title="Keep these and lock the rest?"
          confirmLabel="Keep these"
          pendingLabel="Saving…"
          tone="primary"
          onConfirm={submit}
          onClose={() => setConfirming(false)}
        >
          Everything you didn’t pick stays locked, not deleted, until you upgrade to Premium. You can only choose once
          while you’re on the free plan.
        </ConfirmDialog>
      )}
    </div>
  );
}

function overMessage(over: Record<"boards" | "folders" | "files" | "storage", boolean>, limits: PlanLimits) {
  if (over.boards) return `Choose up to ${limits.maxBoards} boards.`;
  if (over.folders) return `Choose up to ${limits.maxFolders} folders.`;
  if (over.files) return `Choose up to ${limits.maxFiles} files.`;
  return `The chosen files take more than ${formatStorageLimit(limits.maxStorage)}.`;
}

function Section({
  id,
  title,
  count,
  over,
  empty,
  hint,
  children,
}: {
  id: string;
  title: string;
  count: string;
  over: boolean;
  empty: string | null;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 rounded-[20px] border border-border bg-surface p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 id={id} className="text-lg font-bold text-ink">
            {title}
          </h2>
          {hint && <p className="text-xs text-muted">{hint}</p>}
        </div>
        <p className={`text-sm font-semibold ${over ? "text-danger" : "text-muted"}`}>{count}</p>
      </div>
      {empty ? <p className="text-sm text-muted">{empty}</p> : <ul className="flex flex-col gap-2">{children}</ul>}
    </section>
  );
}

function Option({
  checked,
  onChange,
  label,
  detail,
  icon,
  as = "li",
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  detail: string;
  icon?: ReactNode;
  /** "div" when the caller already wraps it in an <li>. */
  as?: "li" | "div";
}) {
  const Tag = as;
  return (
    <Tag>
      <label
        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.75 transition-colors ${
          checked ? "border-accent bg-accent-soft/40" : "border-border hover:bg-subtle/60"
        }`}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="size-4 shrink-0 accent-accent"
        />
        {icon}
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{label}</span>
        <span className="shrink-0 text-xs text-muted">{detail}</span>
      </label>
    </Tag>
  );
}
