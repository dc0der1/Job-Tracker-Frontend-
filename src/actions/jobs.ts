"use server";

import { redirect } from "next/navigation";
import { apiRequest, isAuthFailure, type ApiResult, type ColumnResponse, type JobResponse } from "@/lib/api";
import { CONTACT_TYPES, WORK_MODES } from "@/lib/jobs";
import { deleteSession, getSessionToken } from "@/lib/session";
import { MESSAGES, hasErrors, validateJob, type FieldErrors, type JobFields } from "@/lib/validation";

export type JobActionResult<T = JobResponse> =
  | { ok: true; data: T }
  | { ok: false; error?: string; fieldErrors?: FieldErrors<JobFields> };

const JOB_FIELDS = new Set<string>([
  "company",
  "position",
  "appliedDate",
  "description",
  "contactName",
  "contactRole",
  "contactType",
  "source",
  "location",
  "workMode",
  "followUpDate",
  "deadline",
]);

async function requireToken(): Promise<string> {
  const token = await getSessionToken();
  if (!token) redirect("/login");
  return token;
}

/** Turns a failed backend call into field errors and/or a message (or ends the session). */
async function toError(result: Extract<ApiResult<unknown>, { ok: false }>): Promise<{ ok: false; error?: string; fieldErrors?: FieldErrors<JobFields> }> {
  if (isAuthFailure(result)) {
    await deleteSession();
    redirect("/login");
  }
  if (result.status === 0) return { ok: false, error: MESSAGES.serverUnreachable };

  // 400 validation bodies look like { "company": "Company cannot be blank" };
  // others like { "Not found": "No job found with this id" }.
  const body = result.body ?? {};
  const fieldErrors: FieldErrors<JobFields> = {};
  for (const [key, message] of Object.entries(body)) {
    if (JOB_FIELDS.has(key)) fieldErrors[key as keyof JobFields] = message;
  }
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };

  const message = Object.values(body)[0];
  return { ok: false, error: message ?? MESSAGES.serverError };
}

/** Validates the form and converts it to the backend's JSON (empty optional text -> null). */
function toDetails(fields: JobFields) {
  const optional = (value: string) => (value.trim() === "" ? null : value.trim());
  const contactType = (CONTACT_TYPES as readonly string[]).includes(fields.contactType) ? fields.contactType : null;
  return {
    company: fields.company.trim(),
    position: fields.position.trim(),
    appliedDate: fields.appliedDate || null,
    description: optional(fields.description),
    contactName: optional(fields.contactName),
    contactRole: optional(fields.contactRole),
    contactType,
    source: optional(fields.source),
    location: optional(fields.location),
    workMode: (WORK_MODES as readonly string[]).includes(fields.workMode) ? fields.workMode : null,
    followUpDate: fields.followUpDate || null,
    deadline: fields.deadline || null,
  };
}

export async function createJob(columnId: string, fields: JobFields): Promise<JobActionResult> {
  const fieldErrors = validateJob(fields);
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };

  const token = await requireToken();
  const result = await apiRequest<JobResponse>("POST", "/api/job/create", {
    token,
    body: { columnId, ...toDetails(fields) },
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

export async function updateJob(jobId: string, fields: JobFields): Promise<JobActionResult> {
  const fieldErrors = validateJob(fields);
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };

  const token = await requireToken();
  const result = await apiRequest<JobResponse>("PUT", `/api/job/${encodeURIComponent(jobId)}`, {
    token,
    body: toDetails(fields),
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

/** Moves a job to `index` (0 = top) in a column; resolves to the affected columns in their new state. */
export async function moveJob(jobId: string, columnId: string, index: number): Promise<JobActionResult<ColumnResponse[]>> {
  const token = await requireToken();
  const result = await apiRequest<ColumnResponse[]>("PATCH", `/api/job/${encodeURIComponent(jobId)}/move`, {
    token,
    body: { columnId, index },
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

export async function deleteJob(jobId: string): Promise<JobActionResult<null>> {
  const token = await requireToken();
  const result = await apiRequest<null>("DELETE", `/api/job/${encodeURIComponent(jobId)}`, { token });
  return result.ok ? { ok: true, data: null } : toError(result);
}
