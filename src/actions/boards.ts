"use server";

import { redirect } from "next/navigation";
import { apiRequest, isAuthFailure, type ApiResult, type KanbanResponse } from "@/lib/api";
import { deleteSession, getSessionToken } from "@/lib/session";
import { MESSAGES, hasErrors, validateBoard, type BoardFields, type FieldErrors } from "@/lib/validation";

export type BoardActionResult<T = KanbanResponse> =
  | { ok: true; data: T }
  | { ok: false; error?: string; fieldErrors?: FieldErrors<BoardFields> };

async function requireToken(): Promise<string> {
  const token = await getSessionToken();
  if (!token) redirect("/login");
  return token;
}

/** Turns a failed backend call into field errors and/or a message (or ends the session). */
async function toError(result: Extract<ApiResult<unknown>, { ok: false }>): Promise<{ ok: false; error?: string; fieldErrors?: FieldErrors<BoardFields> }> {
  if (isAuthFailure(result)) {
    await deleteSession();
    redirect("/login");
  }
  if (result.status === 0) return { ok: false, error: MESSAGES.serverUnreachable };

  // 400 bodies look like { "title": "..." }; 404 like { "Not found": "No kanban found with this id" }.
  const body = result.body ?? {};
  const fieldErrors: FieldErrors<BoardFields> = {};
  if (body.title) fieldErrors.title = body.title;
  if (body.description) fieldErrors.description = body.description;
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };

  return { ok: false, error: Object.values(body)[0] ?? MESSAGES.serverError };
}

const toBody = (fields: BoardFields) => ({
  title: fields.title.trim(),
  description: fields.description.trim() === "" ? null : fields.description.trim(),
});

export async function createBoard(fields: BoardFields): Promise<BoardActionResult> {
  const fieldErrors = validateBoard(fields);
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };

  const token = await requireToken();
  const result = await apiRequest<KanbanResponse>("POST", "/api/kanban/create", { token, body: toBody(fields) });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

export async function updateBoard(kanbanId: string, fields: BoardFields): Promise<BoardActionResult> {
  const fieldErrors = validateBoard(fields);
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };

  const token = await requireToken();
  const result = await apiRequest<KanbanResponse>("PUT", `/api/kanban/${encodeURIComponent(kanbanId)}`, {
    token,
    body: toBody(fields),
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

export async function deleteBoard(kanbanId: string): Promise<BoardActionResult<null>> {
  const token = await requireToken();
  const result = await apiRequest<null>("DELETE", `/api/kanban/${encodeURIComponent(kanbanId)}`, { token });
  return result.ok ? { ok: true, data: null } : toError(result);
}

/** Deletes several boards, with their columns and jobs, in one request. */
export async function deleteBoards(kanbanIds: string[]): Promise<BoardActionResult<null>> {
  const token = await requireToken();
  const result = await apiRequest<null>("POST", "/api/kanban/delete", { token, body: { ids: kanbanIds.map(String) } });
  return result.ok ? { ok: true, data: null } : toError(result);
}

/** Deletes the chosen jobs on one board (all or none); returns the board as it is now. */
export async function deleteBoardJobs(kanbanId: string, jobIds: string[]): Promise<BoardActionResult> {
  const token = await requireToken();
  const result = await apiRequest<KanbanResponse>("POST", `/api/kanban/${encodeURIComponent(kanbanId)}/jobs/delete`, {
    token,
    body: { ids: jobIds.map(String) },
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

/** "Clear columns": deletes every job on one board, keeping its columns. */
export async function clearBoardJobs(kanbanId: string): Promise<BoardActionResult> {
  const token = await requireToken();
  const result = await apiRequest<KanbanResponse>("POST", `/api/kanban/${encodeURIComponent(kanbanId)}/jobs/clear`, { token });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}
