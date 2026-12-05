"use client";

import { useId, useRef, useState, type SubmitEvent } from "react";
import { FormField, fieldClass } from "@/components/ui/FormField";
import { Modal, ModalCloseButton } from "@/components/ui/Modal";
import type { JobResponse } from "@/lib/api";
import {
  CONTACT_TYPES,
  CONTACT_TYPE_LABELS,
  FOLLOW_UP_AFTER_DAYS,
  WORK_MODES,
  WORK_MODE_LABELS,
  addDays,
  sourceHref,
  todayIso,
} from "@/lib/jobs";
import { JOB_LIMITS, hasErrors, validateJob, type FieldErrors, type JobFields } from "@/lib/validation";

export type JobDialogMode = { kind: "create"; columnId: string } | { kind: "edit"; job: JobResponse };

/** What the board reports back after trying to save; null = saved. */
export type JobSubmitResult = { error?: string; fieldErrors?: FieldErrors<JobFields> } | null;

type JobDialogProps = {
  mode: JobDialogMode;
  /** The board's columns, for the "Column" picker. */
  columns: { columnId: string; name: string }[];
  onSubmit: (fields: JobFields, columnId: string) => Promise<JobSubmitResult>;
  /** Only in edit mode; resolves to an error message, or null when deleted. */
  onDelete?: () => Promise<string | null>;
  onClose: () => void;
};

function initialFields(mode: JobDialogMode): JobFields {
  if (mode.kind === "create") {
    const today = todayIso();
    return {
      company: "",
      position: "",
      appliedDate: today,
      followUpDate: addDays(today, FOLLOW_UP_AFTER_DAYS),
      deadline: "",
      description: "",
      contactName: "",
      contactRole: "",
      contactType: "",
      source: "",
      location: "",
      workMode: "",
    };
  }
  const { job } = mode;
  return {
    company: job.company,
    position: job.position,
    appliedDate: job.appliedDate ?? "",
    description: job.description ?? "",
    contactName: job.contactName ?? "",
    contactRole: job.contactRole ?? "",
    contactType: job.contactType ?? "",
    source: job.source ?? "",
    location: job.location ?? "",
    workMode: job.workMode ?? "",
    followUpDate: job.followUpDate ?? "",
    deadline: job.deadline ?? "",
  };
}

/** Modal form to add a job or view/edit/delete one. */
export function JobDialog({ mode, columns, onSubmit, onDelete, onClose }: JobDialogProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [fields, setFields] = useState(() => initialFields(mode));
  const [columnId, setColumnId] = useState(mode.kind === "create" ? mode.columnId : mode.job.columnId);
  const [errors, setErrors] = useState<FieldErrors<JobFields>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const titleId = useId();
  const isEdit = mode.kind === "edit";

  // While the follow-up date is still the suggested one (a week after applying),
  // it moves along with the applied date.
  const [followUpTouched, setFollowUpTouched] = useState(mode.kind === "edit");

  const set = (field: keyof JobFields) => (value: string) => {
    if (field === "followUpDate") setFollowUpTouched(true);
    setFields((prev) => ({
      ...prev,
      [field]: value,
      ...(field === "appliedDate" && !followUpTouched ? { followUpDate: addDays(value, FOLLOW_UP_AFTER_DAYS) } : {}),
    }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const invalid = validateJob(fields);
    if (hasErrors(invalid)) {
      setErrors(invalid);
      // Move focus to the first invalid field.
      const first = Object.keys(invalid)[0];
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setPending(true);
    setFormError(null);
    const result = await onSubmit(fields, columnId);
    setPending(false);
    if (result) {
      setErrors(result.fieldErrors ?? {});
      setFormError(result.error ?? null);
    }
  }

  async function handleDelete() {
    if (!onDelete) return;
    setPending(true);
    const error = await onDelete();
    setPending(false);
    if (error) {
      setFormError(error);
      setConfirmingDelete(false);
    }
  }

  const sourceLink = fields.source ? sourceHref(fields.source) : null;

  return (
    <Modal titleId={titleId} onClose={onClose} busy={pending}>
      <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="text-xl font-bold tracking-[-0.2px]">
              {isEdit ? "Job details" : "Add a job"}
            </h2>
            <p className="text-[13px] text-muted">Fields marked * are required.</p>
          </div>
          <ModalCloseButton onClick={onClose} disabled={pending} />
        </div>

        {formError && (
          <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-[13px] font-medium text-danger">
            {formError}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Company *" error={errors.company}>
            {(a11y) => (
              <input
                {...a11y}
                name="company"
                autoFocus
                value={fields.company}
                onChange={(e) => set("company")(e.target.value)}
                placeholder="e.g. Spotify"
                maxLength={JOB_LIMITS.company.max + 20}
                disabled={pending}
                className={fieldClass(errors.company)}
              />
            )}
          </FormField>
          <FormField label="Position *" error={errors.position}>
            {(a11y) => (
              <input
                {...a11y}
                name="position"
                value={fields.position}
                onChange={(e) => set("position")(e.target.value)}
                placeholder="e.g. Backend Engineer Intern"
                maxLength={JOB_LIMITS.position.max + 20}
                disabled={pending}
                className={fieldClass(errors.position)}
              />
            )}
          </FormField>
          <FormField label="Column">
            {(a11y) => (
              <select
                {...a11y}
                name="columnId"
                value={columnId}
                onChange={(e) => setColumnId(e.target.value)}
                disabled={pending}
                className={fieldClass()}
              >
                {columns.map((c) => (
                  <option key={c.columnId} value={c.columnId}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField label="Applied on" error={errors.appliedDate}>
            {(a11y) => (
              <input
                {...a11y}
                type="date"
                name="appliedDate"
                value={fields.appliedDate}
                max={todayIso()}
                onChange={(e) => set("appliedDate")(e.target.value)}
                disabled={pending}
                className={fieldClass(errors.appliedDate)}
              />
            )}
          </FormField>
          <FormField label="Follow up on" error={errors.followUpDate} hint="Premium emails you a reminder that day.">
            {(a11y) => (
              <input
                {...a11y}
                type="date"
                name="followUpDate"
                value={fields.followUpDate}
                onChange={(e) => set("followUpDate")(e.target.value)}
                disabled={pending}
                className={fieldClass(errors.followUpDate)}
              />
            )}
          </FormField>
          <FormField label="Deadline" error={errors.deadline} hint="When the application closes.">
            {(a11y) => (
              <input
                {...a11y}
                type="date"
                name="deadline"
                value={fields.deadline}
                onChange={(e) => set("deadline")(e.target.value)}
                disabled={pending}
                className={fieldClass(errors.deadline)}
              />
            )}
          </FormField>
          <FormField label="Location" error={errors.location}>
            {(a11y) => (
              <input
                {...a11y}
                name="location"
                value={fields.location}
                onChange={(e) => set("location")(e.target.value)}
                placeholder="e.g. Stockholm"
                maxLength={JOB_LIMITS.location.max + 20}
                disabled={pending}
                className={fieldClass(errors.location)}
              />
            )}
          </FormField>
          <FormField label="Work mode" error={errors.workMode}>
            {(a11y) => (
              <select
                {...a11y}
                name="workMode"
                value={fields.workMode}
                onChange={(e) => set("workMode")(e.target.value)}
                disabled={pending}
                className={fieldClass(errors.workMode)}
              >
                <option value="">Not set</option>
                {WORK_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {WORK_MODE_LABELS[mode]}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField
            label="Source"
            error={errors.source}
            hint="Where you found the job: a link, or e.g. “Career fair”."
            className="sm:col-span-2"
          >
            {(a11y) => (
              <div className="flex items-center gap-2">
                <input
                  {...a11y}
                  name="source"
                  value={fields.source}
                  onChange={(e) => set("source")(e.target.value)}
                  placeholder="https://…"
                  maxLength={JOB_LIMITS.source.max + 20}
                  disabled={pending}
                  className={fieldClass(errors.source)}
                />
                {sourceLink && (
                  <a
                    href={sourceLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 rounded-[10px] px-2.5 py-2.5 text-[13px] font-semibold text-accent hover:bg-subtle"
                  >
                    Open ↗
                  </a>
                )}
              </div>
            )}
          </FormField>
          <FormField label="Description" error={errors.description} className="sm:col-span-2">
            {(a11y) => (
              <textarea
                {...a11y}
                name="description"
                rows={4}
                value={fields.description}
                onChange={(e) => set("description")(e.target.value)}
                placeholder="Notes about the role, the team, the interview process…"
                maxLength={JOB_LIMITS.description.max + 50}
                disabled={pending}
                className={`${fieldClass(errors.description)} resize-y`}
              />
            )}
          </FormField>
        </div>

        <fieldset className="flex flex-col gap-3 rounded-[14px] border border-border p-4">
          <legend className="px-1 text-[13px] font-semibold text-ink">Contact</legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Name" error={errors.contactName}>
              {(a11y) => (
                <input
                  {...a11y}
                  name="contactName"
                  value={fields.contactName}
                  onChange={(e) => set("contactName")(e.target.value)}
                  placeholder="Who you talked to"
                  maxLength={JOB_LIMITS.contactName.max + 20}
                  disabled={pending}
                  className={fieldClass(errors.contactName)}
                />
              )}
            </FormField>
            <FormField label="Their position" error={errors.contactRole}>
              {(a11y) => (
                <input
                  {...a11y}
                  name="contactRole"
                  value={fields.contactRole}
                  onChange={(e) => set("contactRole")(e.target.value)}
                  placeholder="e.g. Recruiter"
                  maxLength={JOB_LIMITS.contactRole.max + 20}
                  disabled={pending}
                  className={fieldClass(errors.contactRole)}
                />
              )}
            </FormField>
            <FormField label="Type of contact" error={errors.contactType}>
              {(a11y) => (
                <select
                  {...a11y}
                  name="contactType"
                  value={fields.contactType}
                  onChange={(e) => set("contactType")(e.target.value)}
                  disabled={pending}
                  className={fieldClass(errors.contactType)}
                >
                  <option value="">Not set</option>
                  {CONTACT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {CONTACT_TYPE_LABELS[type]}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          {isEdit && onDelete ? (
            confirmingDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-[13px] text-ink">Delete this job?</span>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={pending}
                  autoFocus
                  className="rounded-lg bg-danger px-3 py-2 text-[13px] font-semibold text-surface hover:bg-danger/90 disabled:opacity-60"
                >
                  {pending ? "Deleting…" : "Delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={pending}
                  className="rounded-lg px-3 py-2 text-[13px] font-medium text-ink hover:bg-subtle"
                >
                  Keep it
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                disabled={pending}
                className="rounded-lg px-3 py-2 text-[13px] font-semibold text-danger hover:bg-danger-soft"
              >
                Delete job
              </button>
            )
          ) : (
            <span />
          )}
          <div className="flex gap-2">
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
              disabled={pending || confirmingDelete}
              className="rounded-[10px] bg-ink px-4 py-2.5 text-sm font-semibold text-surface hover:bg-ink/90 disabled:opacity-60"
            >
              {pending && !confirmingDelete ? "Saving…" : isEdit ? "Save changes" : "Add job"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
