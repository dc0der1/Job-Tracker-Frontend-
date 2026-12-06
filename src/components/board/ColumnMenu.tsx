"use client";

import { useEffect, useId, useRef, useState } from "react";
import { COLUMN_COLORS, COLUMN_COLOR_LABELS, chipClassForColor, type ColumnColor } from "@/lib/columnColors";
import { STAGES, STAGE_LABELS, type Stage } from "@/lib/jobs";

type ColumnMenuProps = {
  columnName: string;
  /** Jobs in the column; they are deleted with it, so the confirmation says so. */
  jobCount?: number;
  /** What the column means for Insights; picked in the menu. */
  stage: Stage;
  onStage: (stage: Stage) => void;
  /** The name chip's colour; picked from swatches in the menu. */
  color: ColumnColor;
  onColor: (color: ColumnColor) => void;
  onRename: () => void;
  onDelete: () => Promise<void>;
};

/** "•••" button with Rename / Colour / Stage / Delete actions; delete asks for confirmation first. */
export function ColumnMenu({ columnName, jobCount = 0, stage, onStage, color, onColor, onRename, onDelete }: ColumnMenuProps) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = (returnFocus = true) => {
    setOpen(false);
    setConfirming(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  // Close on outside click or Escape while the menu is open.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setConfirming(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setConfirming(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Move focus into the menu when it opens or switches to the confirm step.
  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [open, confirming]);

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete();
    } finally {
      setDeleting(false);
      setOpen(false);
      setConfirming(false);
    }
  }

  const itemClass =
    "w-full rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors hover:bg-subtle focus-visible:bg-subtle focus-visible:outline-none";

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${columnName} column options`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className="rounded-md px-1.5 py-0.5 text-xs font-bold tracking-[1.2px] text-muted transition-colors hover:bg-border/60 hover:text-ink"
      >
        •••
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          // Pressing inside the open menu must not start dragging the column.
          data-no-drag
          aria-label={`${columnName} column options`}
          className="absolute top-full right-0 z-20 mt-1 flex w-52 flex-col gap-0.5 rounded-xl border border-border bg-surface p-1.5 shadow-[0px_12px_28px_-4px_rgba(23,23,28,0.14)]"
        >
          {confirming ? (
            <div className="flex flex-col gap-2 p-1.5">
              <p className="text-[13px] text-ink">
                Delete <span className="font-semibold">“{columnName}”</span>
                {jobCount > 0 && ` and its ${jobCount} ${jobCount === 1 ? "job" : "jobs"}`}? This can’t be undone.
              </p>
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  disabled={deleting}
                  className="rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-ink hover:bg-subtle"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="rounded-lg bg-danger px-2.5 py-1.5 text-[13px] font-semibold text-surface hover:bg-danger/90 disabled:opacity-60"
                >
                  {deleting ? "Deleting…" : "Delete"}
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                className={`${itemClass} text-ink`}
                onClick={() => {
                  close(false);
                  onRename();
                }}
              >
                Rename column
              </button>
              <div role="group" aria-labelledby={`${menuId}-color`} className="mt-1 flex flex-col gap-1.5 border-t border-border pt-1.5">
                <p id={`${menuId}-color`} className="px-2.5 pt-0.5 text-[11px] font-semibold tracking-[0.6px] text-muted uppercase">
                  Colour
                </p>
                <div className="grid grid-cols-6 gap-1.5 px-2.5 pb-1">
                  {COLUMN_COLORS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="menuitemradio"
                      aria-checked={value === color}
                      aria-label={COLUMN_COLOR_LABELS[value]}
                      title={COLUMN_COLOR_LABELS[value]}
                      onClick={() => {
                        close();
                        if (value !== color) onColor(value);
                      }}
                      className={`flex size-6 items-center justify-center rounded-md transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${chipClassForColor(value)} ${
                        value === color ? "outline-2 outline-offset-2 outline-ink" : ""
                      }`}
                    >
                      {value === color && (
                        <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12.5l4.5 4.5L19 7.5" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              </div>
              <div role="group" aria-labelledby={`${menuId}-stage`} className="mb-1 flex flex-col gap-0.5 border-y border-border py-1.5">
                <p id={`${menuId}-stage`} className="px-2.5 pt-0.5 pb-1 text-[11px] font-semibold tracking-[0.6px] text-muted uppercase">
                  Stage for Insights
                </p>
                {STAGES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="menuitemradio"
                    aria-checked={value === stage}
                    className={`${itemClass} flex items-center justify-between text-ink`}
                    onClick={() => {
                      close();
                      if (value !== stage) onStage(value);
                    }}
                  >
                    {STAGE_LABELS[value]}
                    {value === stage && (
                      <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="text-accent">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
              <button
                type="button"
                role="menuitem"
                className={`${itemClass} text-danger`}
                onClick={() => setConfirming(true)}
              >
                Delete column
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
