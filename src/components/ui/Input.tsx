import { useId, type ComponentProps, type ReactNode } from "react";

type InputProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  error?: string;
  /** Shown inside the field on the right, e.g. a "show password" button. */
  trailing?: ReactNode;
};

export function Input({ label, error, trailing, className = "", ...props }: InputProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={`flex w-full flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="text-[13px] font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`w-full rounded-[10px] border bg-surface px-3.5 py-3.25 text-[15px] text-ink outline-none transition-colors placeholder:text-muted focus:border-accent focus:ring-3 focus:ring-accent-soft ${
            error ? "border-danger" : "border-border"
          } ${trailing ? "pr-12" : ""}`}
          {...props}
        />
        {trailing && <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div>}
      </div>
      {error && (
        <p id={errorId} className="text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
