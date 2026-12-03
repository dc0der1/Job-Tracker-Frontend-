"use client";

import { useId, useState, type SubmitEvent } from "react";
import type { DocumentResponse, FolderResponse } from "@/lib/api";
import { FolderIcon } from "@/components/ui/FolderIcon";
import { Modal, ModalCloseButton } from "@/components/ui/Modal";

type MoveDocumentDialogProps = {
  document: DocumentResponse;
  folders: FolderResponse[];
  /** Resolves to an error message to show, or null when moved. */
  onMove: (folderId: string) => Promise<string | null>;
  onClose: () => void;
};

/** Pick which folder a file should be in. */
export function MoveDocumentDialog({ document, folders, onMove, onClose }: MoveDocumentDialogProps) {
  const others = folders.filter((f) => f.folderId !== document.folderId);
  const [target, setTarget] = useState(others[0]?.folderId ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || !target) return;
    setPending(true);
    setError(null);
    const failure = await onMove(target);
    setPending(false);
    if (failure) setError(failure);
  }

  return (
    <Modal titleId={titleId} onClose={onClose} busy={pending} size="sm">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="min-w-0 text-xl font-bold tracking-[-0.2px] wrap-break-word">
            Move “{document.fileName}”
          </h2>
          <ModalCloseButton onClick={onClose} disabled={pending} />
        </div>

        {error && (
          <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-[13px] font-medium text-danger">
            {error}
          </p>
        )}

        <fieldset className="flex flex-col gap-2" disabled={pending}>
          <legend className="mb-2 text-[13px] font-semibold text-ink">Move to</legend>
          {folders.map((folder) => {
            const current = folder.folderId === document.folderId;
            return (
              <label
                key={folder.folderId}
                className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-sm font-medium transition-colors ${
                  current
                    ? "cursor-not-allowed border-border text-muted"
                    : target === folder.folderId
                      ? "cursor-pointer border-accent bg-accent-soft/50 text-ink"
                      : "cursor-pointer border-border text-ink hover:bg-subtle/60"
                }`}
              >
                <input
                  type="radio"
                  name="folder"
                  value={folder.folderId}
                  checked={target === folder.folderId}
                  disabled={current}
                  onChange={() => setTarget(folder.folderId)}
                  className="accent-accent"
                />
                <FolderIcon className={current ? "text-muted" : "text-ink"} />
                <span className="min-w-0 flex-1 truncate">{folder.name}</span>
                {current && <span className="shrink-0 text-xs">Current folder</span>}
              </label>
            );
          })}
        </fieldset>

        <div className="flex justify-end gap-2 border-t border-border pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="rounded-[10px] px-4 py-2.5 text-sm font-medium text-ink hover:bg-subtle"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending || !target}
            className="rounded-[10px] bg-ink px-4 py-2.5 text-sm font-semibold text-surface hover:bg-ink/90 disabled:opacity-60"
          >
            {pending ? "Moving…" : "Move file"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
