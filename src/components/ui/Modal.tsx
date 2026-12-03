"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

type ModalProps = {
  /** id of the element that names the dialog (usually its heading). */
  titleId: string;
  onClose: () => void;
  /** While true, Escape and backdrop clicks don't close it (e.g. while saving). */
  busy?: boolean;
  size?: "sm" | "md";
  children: ReactNode;
};

/**
 * A modal built on the native <dialog>: focus is trapped inside, Escape and a
 * click on the backdrop close it, and the page behind is inert. Render it to
 * open it; unmount it (or let the owner's state drop it) to close it.
 */
export function Modal({ titleId, onClose, busy = false, size = "md", children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  // useLayoutEffect (not useEffect): when Next.js hides this page with
  // <Activity> on navigation, the cleanup closes the dialog right away.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      // A click on the dialog element itself (not its content) is a click on the backdrop.
      onClick={(e) => e.target === e.currentTarget && !busy && onClose()}
      className={`m-auto max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[20px] border border-border bg-surface p-0 text-ink shadow-[0px_30px_60px_-12px_rgba(23,23,28,0.35)] backdrop:bg-black/40 ${
        size === "sm" ? "w-[min(440px,calc(100vw-2rem))]" : "w-[min(640px,calc(100vw-2rem))]"
      }`}
    >
      {children}
    </dialog>
  );
}

/** The ✕ button in a modal's top-right corner. */
export function ModalCloseButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="Close"
      className="rounded-lg p-1.5 text-muted transition-colors hover:bg-subtle hover:text-ink"
    >
      <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}
