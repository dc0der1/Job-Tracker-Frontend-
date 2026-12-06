"use server";

import { redirect } from "next/navigation";
import { apiRequest, isAuthFailure, type ApiResult, type ColumnResponse } from "@/lib/api";
import { COLUMN_COLORS, type ColumnColor } from "@/lib/columnColors";
import { STAGES, type Stage } from "@/lib/jobs";
import { deleteSession, getSessionToken } from "@/lib/session";
import { MESSAGES, validateColumnName } from "@/lib/validation";

export type ColumnActionResult<T = ColumnResponse> = { ok: true; data: T } | { ok: false; error: string };

async function requireToken(): Promise<string> {
  const token = await getSessionToken();
  if (!token) redirect("/login");
  return token;
}

/** Turns a failed backend call into a message for the user (or ends the session). */
async function toError(result: Extract<ApiResult<unknown>, { ok: false }>): Promise<{ ok: false; error: string }> {
  if (isAuthFailure(result)) {
    await deleteSession();
    redirect("/login");
  }
  if (result.status === 0) return { ok: false, error: MESSAGES.serverUnreachable };
  // 400 bodies look like { "name": "Column name cannot be blank" }; 404 like
  // { "Not found": "No column found with this id" }. Show the backend's message.
  const message = result.body ? Object.values(result.body)[0] : undefined;
  return { ok: false, error: message ?? MESSAGES.serverError };
}

export async function createColumn(kanbanId: string, name: string): Promise<ColumnActionResult> {
  const invalid = validateColumnName(name);
  if (invalid) return { ok: false, error: invalid };

  const token = await requireToken();
  const result = await apiRequest<ColumnResponse>("POST", "/api/column/create", {
    token,
    body: { kanbanId, name: name.trim() },
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

export async function renameColumn(columnId: string, name: string): Promise<ColumnActionResult> {
  const invalid = validateColumnName(name);
  if (invalid) return { ok: false, error: invalid };

  const token = await requireToken();
  const result = await apiRequest<ColumnResponse>("PATCH", `/api/column/${encodeURIComponent(columnId)}`, {
    token,
    body: { name: name.trim() },
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

/** Sets the colour of the column's name chip. */
export async function setColumnColor(columnId: string, color: ColumnColor): Promise<ColumnActionResult> {
  if (!(COLUMN_COLORS as readonly string[]).includes(color)) return { ok: false, error: "Please choose a colour." };

  const token = await requireToken();
  const result = await apiRequest<ColumnResponse>("PATCH", `/api/column/${encodeURIComponent(columnId)}/color`, {
    token,
    body: { color },
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

/** Sets what the column means for Insights (Applied, Interview, Offer…). */
export async function setColumnStage(columnId: string, stage: Stage): Promise<ColumnActionResult> {
  if (!(STAGES as readonly string[]).includes(stage)) return { ok: false, error: "Please choose a stage." };

  const token = await requireToken();
  const result = await apiRequest<ColumnResponse>("PATCH", `/api/column/${encodeURIComponent(columnId)}/stage`, {
    token,
    body: { stage },
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

/** Moves a column to `position` (0 = leftmost); resolves to the board's columns in their new order. */
export async function moveColumn(columnId: string, position: number): Promise<ColumnActionResult<ColumnResponse[]>> {
  const token = await requireToken();
  const result = await apiRequest<ColumnResponse[]>(
    "PATCH",
    `/api/column/${encodeURIComponent(columnId)}/position`,
    { token, body: { position } },
  );
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

export async function deleteColumn(columnId: string): Promise<ColumnActionResult<null>> {
  const token = await requireToken();
  const result = await apiRequest<null>("DELETE", `/api/column/${encodeURIComponent(columnId)}`, { token });
  return result.ok ? { ok: true, data: null } : toError(result);
}
