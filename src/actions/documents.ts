"use server";

import { redirect } from "next/navigation";
import {
  apiRequest,
  apiUpload,
  isAuthFailure,
  type ApiResult,
  type DocumentResponse,
  type FolderResponse,
} from "@/lib/api";
import { validateFile, validateFolderName } from "@/lib/documents";
import { deleteSession, getSessionToken } from "@/lib/session";
import { MESSAGES } from "@/lib/validation";

export type DocumentActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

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
  // 400 bodies look like { "name": "..." } or { "file": "..." }; 404 like
  // { "Not found": "No folder found with this id" }. Show the backend's message.
  const message = result.body ? Object.values(result.body)[0] : undefined;
  return { ok: false, error: message ?? MESSAGES.serverError };
}

const id = (value: string) => encodeURIComponent(value);

// ---- Folders ----

export async function createFolder(name: string): Promise<DocumentActionResult<FolderResponse>> {
  const invalid = validateFolderName(name);
  if (invalid) return { ok: false, error: invalid };
  const token = await requireToken();
  const result = await apiRequest<FolderResponse>("POST", "/api/folder/create", { token, body: { name: name.trim() } });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

export async function renameFolder(folderId: string, name: string): Promise<DocumentActionResult<FolderResponse>> {
  const invalid = validateFolderName(name);
  if (invalid) return { ok: false, error: invalid };
  const token = await requireToken();
  const result = await apiRequest<FolderResponse>("PATCH", `/api/folder/${id(folderId)}`, {
    token,
    body: { name: name.trim() },
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

export async function deleteFolder(folderId: string): Promise<DocumentActionResult<null>> {
  const token = await requireToken();
  const result = await apiRequest<null>("DELETE", `/api/folder/${id(folderId)}`, { token });
  return result.ok ? { ok: true, data: null } : toError(result);
}

// ---- Documents ----

/** Expects a form with "folderId" and "file". */
export async function uploadDocument(form: FormData): Promise<DocumentActionResult<DocumentResponse>> {
  const folderId = form.get("folderId");
  const file = form.get("file");
  if (typeof folderId !== "string" || !(file instanceof File)) return { ok: false, error: MESSAGES.serverError };
  const invalid = validateFile(file);
  if (invalid) return { ok: false, error: invalid };

  const token = await requireToken();
  const body = new FormData();
  body.set("folderId", folderId);
  body.set("file", file, file.name);
  const result = await apiUpload<DocumentResponse>("/api/document/upload", body, token);
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

export async function deleteDocument(documentId: string): Promise<DocumentActionResult<null>> {
  const token = await requireToken();
  const result = await apiRequest<null>("DELETE", `/api/document/${id(documentId)}`, { token });
  return result.ok ? { ok: true, data: null } : toError(result);
}

/** Moves a document to another of the user's folders. */
export async function moveDocument(documentId: string, folderId: string): Promise<DocumentActionResult<DocumentResponse>> {
  const token = await requireToken();
  const result = await apiRequest<DocumentResponse>("PATCH", `/api/document/${id(documentId)}/folder`, {
    token,
    body: { folderId },
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}
