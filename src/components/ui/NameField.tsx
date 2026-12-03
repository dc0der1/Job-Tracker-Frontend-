"use client";

import { useId, useRef, useState, type KeyboardEvent, type SubmitEvent } from "react";

export type NameFieldProps = {
  initialValue?: string;
  label: string;
  submitLabel: string;
  /** Returns an error message to show, or null on success. */
  onSubmit: (name: string) => Promise<string | null>;
  onCancel: () => void;
  /** Compact = inline (e.g. in a column header); otherwise a stacked form with buttons. */
  variant?: "inline" | "card";
  /** Returns an error message for an invalid name, or undefined. */
  validate: (name: string) => string | undefined;
  /** The backend's limit; typing a little past it is allowed so the message can show. */
  maxLength: number;
  placeholder: string;
};

/** A one-line name field (columns, folders) that validates like the backend before saving. */
export function NameField({
  initialValue = "",
  label,
  submitLabel,
  onSubmit,
  onCancel,
  variant = "card",
  validate,
  maxLength,
  placeholder,
}: NameFieldProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // Set on Escape so the blur that follows (as the field unmounts) doesn't save.
  const cancelledRef = useRef(false);
  const id = useId();
  const errorId = `${id}-error`;

  async function submit(e?: SubmitEvent<HTMLFormElement>) {
    e?.preventDefault();
    if (pending || cancelledRef.current) return;
    const invalid = validate(value);
    if (invalid) {
      setError(invalid);
      return;
    }
    setPending(true);
    const failure = await onSubmit(value.trim());
    setPending(false);
    if (failure) setError(failure);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      cancelledRef.current = true;
      onCancel();
    }
  }

  const input = (
    <input
      id={id}
      autoFocus
      value={value}
      disabled={pending}
      maxLength={maxLength + 10}
      aria-label={variant === "inline" ? label : undefined}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      onChange={(e) => {
        setValue(e.target.value);
        if (error) setError(null);
      }}
      onKeyDown={onKeyDown}
      onFocus={(e) => e.currentTarget.select()}
      placeholder={placeholder}
      className={`w-full rounded-lg border bg-surface px-2.5 py-1.5 text-[13px] font-semibold text-ink outline-none focus:border-accent focus:ring-3 focus:ring-accent-soft disabled:opacity-60 ${
        error ? "border-danger" : "border-border"
      }`}
    />
  );

  const errorText = error && (
    <p id={errorId} role="alert" className="text-xs leading-snug text-danger">
      {error}
    </p>
  );

  if (variant === "inline") {
    return (
      // Saving on blur matches how most Kanban tools rename columns.
      <form onSubmit={submit} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && submit()} className="flex w-full flex-col gap-1">
        {input}
        {errorText}
      </form>
    );
  }

  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-2">
      <label htmlFor={id} className="text-xs font-semibold text-muted">
        {label}
      </label>
      {input}
      {errorText}
      <div className="flex gap-1.5">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-ink px-3 py-1.5 text-[13px] font-semibold text-surface hover:bg-ink/90 disabled:opacity-60"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-muted hover:bg-border/60 hover:text-ink"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
