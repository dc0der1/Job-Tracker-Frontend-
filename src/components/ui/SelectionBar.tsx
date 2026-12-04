/**
 * Shown while choosing several items to delete: how many are chosen, select
 * all or none, delete them, or stop choosing.
 */
export function SelectionBar({
  selected,
  total,
  noun,
  onSelectAll,
  onSelectNone,
  onDelete,
  onCancel,
  compact = false,
}: {
  selected: number;
  total: number;
  /** Plural, e.g. "boards". */
  noun: string;
  onSelectAll: () => void;
  onSelectNone: () => void;
  onDelete: () => void;
  onCancel: () => void;
  /** For narrow places like the folder list. */
  compact?: boolean;
}) {
  const allSelected = total > 0 && selected === total;
  const link = "font-semibold text-ink underline-offset-2 hover:underline";
  return (
    <div
      role="toolbar"
      aria-label={`Selected ${noun}`}
      className={`flex flex-wrap items-center rounded-xl border border-border bg-subtle ${
        compact ? "gap-x-3 gap-y-2 px-2.5 py-2 text-xs" : "gap-x-4 gap-y-2 px-4 py-2.5 text-[13px]"
      }`}
    >
      <span role="status" className="font-semibold text-ink">
        {selected} of {total} selected
      </span>
      <button type="button" onClick={allSelected ? onSelectNone : onSelectAll} className={link}>
        {allSelected ? "Select none" : "Select all"}
      </button>
      <div className={`flex items-center gap-2 ${compact ? "w-full" : "ml-auto"}`}>
        <button
          type="button"
          onClick={onDelete}
          disabled={selected === 0}
          className="rounded-lg bg-danger px-3 py-1.5 font-semibold text-surface transition-colors hover:bg-danger/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Delete selected
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg px-3 py-1.5 font-medium text-ink hover:bg-border/60">
          Cancel
        </button>
      </div>
    </div>
  );
}

/** A small text button for the "Select" and "Delete all" actions above a list. */
export function ListActionButton({
  children,
  onClick,
  danger = false,
  small = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  /** For narrow places like the folder list. */
  small?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg font-semibold transition-colors ${small ? "px-1.5 py-1 text-xs" : "px-2.5 py-1.5 text-[13px]"} ${
        danger ? "text-danger hover:bg-danger-soft" : "text-ink hover:bg-subtle"
      }`}
    >
      {children}
    </button>
  );
}
