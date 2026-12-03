"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type MenuAction = { label: string; onSelect: () => void; danger?: boolean };

type ActionMenuProps = {
  /** Accessible name of the "•••" button, e.g. "My job search board options". */
  label: string;
  actions: MenuAction[];
  className?: string;
};

/** A "•••" button that opens a small menu of actions. */
export function ActionMenu({ label, actions, className = "" }: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close it when Next.js hides the page on navigation, so it isn't still open on return.
  useLayoutEffect(() => () => setOpen(false), []);

  // Close on outside click or Escape; move focus into the menu when it opens.
  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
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

  return (
    <div ref={rootRef} className={`relative shrink-0 ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="rounded-md px-1.5 py-0.5 text-xs font-bold tracking-[1.2px] text-muted transition-colors hover:bg-border/60 hover:text-ink"
      >
        •••
      </button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={label}
          className="absolute top-full right-0 z-20 mt-1 flex w-44 flex-col gap-0.5 rounded-xl border border-border bg-surface p-1.5 shadow-[0px_12px_28px_-4px_rgba(23,23,28,0.14)]"
        >
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                action.onSelect();
              }}
              className={`w-full rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors hover:bg-subtle focus-visible:bg-subtle focus-visible:outline-none ${
                action.danger ? "text-danger" : "text-ink"
              }`}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
