"use server";

import { redirect } from "next/navigation";
import {
  apiRequest,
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

/** Deletes several folders and their files in one request. */
export async function deleteFolders(folderIds: string[]): Promise<DocumentActionResult<null>> {
  const token = await requireToken();
  const result = await apiRequest<null>("POST", "/api/folder/delete", { token, body: { ids: folderIds.map(String) } });
  return result.ok ? { ok: true, data: null } : toError(result);
}

// ---- Documents ----

/** Where the browser uploads a file: PUT it to `url` with `headers`, then call completeUpload. */
export type UploadTicket = { documentId: string; url: string; headers: Record<string, string>; expiresAt: string };

/**
 * Step 1 of an upload: the backend checks the file's name and size and returns
 * a short-lived URL in file storage. The file itself goes straight from the
 * browser to storage, never through this server.
 */
export async function startUpload(
  folderId: string,
  file: { name: string; size: number },
): Promise<DocumentActionResult<UploadTicket>> {
  const invalid = validateFile(file);
  if (invalid) return { ok: false, error: invalid };
  const token = await requireToken();
  const result = await apiRequest<UploadTicket>("POST", "/api/document/upload-url", {
    token,
    body: { folderId, fileName: file.name, size: file.size },
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

/** Step 2, once the browser has uploaded the file: the backend checks it and saves it in the folder. */
export async function completeUpload(
  folderId: string,
  documentId: string,
  fileName: string,
): Promise<DocumentActionResult<DocumentResponse>> {
  const token = await requireToken();
  const result = await apiRequest<DocumentResponse>("POST", "/api/document/complete", {
    token,
    body: { folderId, documentId, fileName },
  });
  return result.ok ? { ok: true, data: result.data } : toError(result);
}

export async function deleteDocument(documentId: string): Promise<DocumentActionResult<null>> {
  const token = await requireToken();
  const result = await apiRequest<null>("DELETE", `/api/document/${id(documentId)}`, { token });
  return result.ok ? { ok: true, data: null } : toError(result);
}

/** Deletes several files in one request. */
export async function deleteDocuments(documentIds: string[]): Promise<DocumentActionResult<null>> {
  const token = await requireToken();
  const result = await apiRequest<null>("POST", "/api/document/delete", { token, body: { ids: documentIds.map(String) } });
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
