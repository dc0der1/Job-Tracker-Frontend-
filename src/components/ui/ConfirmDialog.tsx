"use client";

import { useId, useState, type ReactNode } from "react";
import { Modal } from "./Modal";

type ConfirmDialogProps = {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  /** Resolves to an error message to show, or null when done. */
  onConfirm: () => Promise<string | null>;
  onClose: () => void;
  /** "danger" (the default) for deleting; "primary" for other one-way choices. */
  tone?: "danger" | "primary";
  /** Shown on the confirm button while waiting. */
  pendingLabel?: string;
};

/** "Are you sure?" for destructive actions. The safe choice gets focus first. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  onConfirm,
  onClose,
  tone = "danger",
  pendingLabel = "Deleting…",
}: ConfirmDialogProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();

  async function confirm() {
    setPending(true);
    setError(null);
    const failure = await onConfirm();
    setPending(false);
    if (failure) setError(failure);
  }

  return (
    <Modal titleId={titleId} onClose={onClose} busy={pending} size="sm">
      <div className="flex flex-col gap-4 p-6">
        <h2 id={titleId} className="text-lg font-bold tracking-[-0.2px]">
          {title}
        </h2>
        <div className="text-sm leading-relaxed text-muted">{children}</div>
        {error && (
          <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-[13px] font-medium text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            disabled={pending}
            className="rounded-[10px] px-4 py-2.5 text-sm font-medium text-ink hover:bg-subtle"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={pending}
            className={`rounded-[10px] px-4 py-2.5 text-sm font-semibold text-surface disabled:opacity-60 ${
              tone === "danger" ? "bg-danger hover:bg-danger/90" : "bg-ink hover:bg-ink/90"
            }`}
          >
            {pending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
