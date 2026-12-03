"use client";

import { useId, useState, type SubmitEvent } from "react";
import { FormField, fieldClass } from "@/components/ui/FormField";
import { Modal, ModalCloseButton } from "@/components/ui/Modal";
import { BOARD_LIMITS, hasErrors, validateBoard, type BoardFields, type FieldErrors } from "@/lib/validation";

/** What the owner reports back after trying to save; null = saved. */
export type BoardSubmitResult = { error?: string; fieldErrors?: FieldErrors<BoardFields> } | null;

type BoardFormDialogProps = {
  /** Omit to create a new board. */
  initial?: BoardFields;
  onSubmit: (fields: BoardFields) => Promise<BoardSubmitResult>;
  onClose: () => void;
};

/** Create a board, or edit a board's title and description. */
export function BoardFormDialog({ initial, onSubmit, onClose }: BoardFormDialogProps) {
  const [fields, setFields] = useState<BoardFields>(initial ?? { title: "", description: "" });
  const [errors, setErrors] = useState<FieldErrors<BoardFields>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const titleId = useId();
  const isEdit = initial !== undefined;

  const set = (field: keyof BoardFields) => (value: string) => {
    setFields((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    const invalid = validateBoard(fields);
    if (hasErrors(invalid)) {
      setErrors(invalid);
      form.querySelector<HTMLElement>(`[name="${Object.keys(invalid)[0]}"]`)?.focus();
      return;
    }
    setPending(true);
    setFormError(null);
    const result = await onSubmit(fields);
    setPending(false);
    if (result) {
      setErrors(result.fieldErrors ?? {});
      setFormError(result.error ?? null);
    }
  }

  const descriptionLength = fields.description.trim().length;

  return (
    <Modal titleId={titleId} onClose={onClose} busy={pending} size="sm">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-xl font-bold tracking-[-0.2px]">
            {isEdit ? "Edit board" : "New board"}
          </h2>
          <ModalCloseButton onClick={onClose} disabled={pending} />
        </div>

        {formError && (
          <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-[13px] font-medium text-danger">
            {formError}
          </p>
        )}

        <FormField label="Title *" error={errors.title} hint="Between 4 and 50 characters.">
          {(a11y) => (
            <input
              {...a11y}
              name="title"
              autoFocus
              value={fields.title}
              onChange={(e) => set("title")(e.target.value)}
              placeholder="e.g. Summer internships 2027"
              maxLength={BOARD_LIMITS.titleMax + 20}
              disabled={pending}
              className={fieldClass(errors.title)}
            />
          )}
        </FormField>

        <FormField
          label="Description"
          error={errors.description}
          hint={`${descriptionLength}/${BOARD_LIMITS.descriptionMax}`}
        >
          {(a11y) => (
            <textarea
              {...a11y}
              name="description"
              rows={3}
              value={fields.description}
              onChange={(e) => set("description")(e.target.value)}
              placeholder="What is this board for?"
              maxLength={BOARD_LIMITS.descriptionMax + 50}
              disabled={pending}
              className={`${fieldClass(errors.description)} resize-y`}
            />
          )}
        </FormField>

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
            disabled={pending}
            className="rounded-[10px] bg-ink px-4 py-2.5 text-sm font-semibold text-surface hover:bg-ink/90 disabled:opacity-60"
          >
            {pending ? "Saving…" : isEdit ? "Save changes" : "Create board"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
