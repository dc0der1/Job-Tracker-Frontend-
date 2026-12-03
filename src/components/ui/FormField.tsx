import { useId, type ReactNode } from "react";

/** Shared look for inputs, selects and textareas inside dialogs. */
export const fieldClass = (error?: string) =>
  `w-full rounded-[10px] border bg-surface px-3 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-accent focus:ring-3 focus:ring-accent-soft disabled:opacity-60 ${
    error ? "border-danger" : "border-border"
  }`;

type FieldA11y = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

/**
 * Label + control + error (or hint), wired together for screen readers. The
 * control is passed as a render function so it can be any element.
 */
export function FormField({
  label,
  error,
  hint,
  className = "",
  children,
}: {
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: (a11y: FieldA11y) => ReactNode;
}) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[13px] font-semibold text-ink">
        {label}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {error ? (
        <p id={`${id}-error`} className="text-xs leading-snug text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-xs leading-snug text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
