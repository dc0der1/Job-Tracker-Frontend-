import "server-only";
import type { DocumentType } from "./documents";
import type { ContactType } from "./jobs";

/**
 * Thin client for the Spring Boot backend. Only used on the server (server
 * actions and server components), so the browser never talks to the backend
 * directly and the backend needs no CORS configuration.
 */

const API_URL = (process.env.API_URL ?? "http://localhost:8080").replace(/\/$/, "");

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; body: Record<string, string> | null };

type RequestOptions = {
  body?: unknown;
  /** JWT from the session cookie, sent as a Bearer token. */
  token?: string;
};

export async function apiRequest<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  { body, token }: RequestOptions = {},
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    // status 0 = the backend could not be reached at all.
    return { ok: false, status: 0, body: null };
  }

  // 204 No Content and error responses without JSON both parse to null.
  const data = await response.json().catch(() => null);
  if (response.ok) return { ok: true, status: response.status, data: data as T };
  return { ok: false, status: response.status, body: isStringRecord(data) ? data : null };
}

/** Sends a multipart form (e.g. a file upload). The JSON response is handled like apiRequest's. */
export async function apiUpload<T>(path: string, form: FormData, token: string): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      // No Content-Type: fetch sets multipart/form-data with the boundary itself.
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      body: form,
      cache: "no-store",
    });
  } catch {
    return { ok: false, status: 0, body: null };
  }
  const data = await response.json().catch(() => null);
  if (response.ok) return { ok: true, status: response.status, data: data as T };
  return { ok: false, status: response.status, body: isStringRecord(data) ? data : null };
}

/** The raw response (e.g. a file to pass through to the browser), or null if unreachable. */
export async function apiFetchRaw(path: string, token: string): Promise<Response | null> {
  try {
    return await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  } catch {
    return null;
  }
}

export const postJson = <T>(path: string, body: unknown, token?: string) =>
  apiRequest<T>("POST", path, { body, token });

/** The JWT was missing, expired or rejected, so the user must sign in again. */
export const isAuthFailure = (result: { ok: boolean; status: number }) =>
  !result.ok && (result.status === 401 || result.status === 403);

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((v) => typeof v === "string")
  );
}

// ---- Response shapes from the backend DTOs ----

export type LoginResponse = { token: string; userId: string };
export type UserResponse = { id: string; username: string };

export type JobResponse = {
  jobId: string;
  columnId: string;
  company: string;
  position: string;
  /** ISO date, e.g. "2026-12-03". */
  appliedDate: string | null;
  description: string | null;
  contactName: string | null;
  contactRole: string | null;
  contactType: ContactType | null;
  source: string | null;
  sortOrder: number;
};

export type ColumnResponse = {
  columnId: string;
  name: string;
  count: number;
  position: number;
  /** Top to bottom. */
  jobs: JobResponse[];
};
export type KanbanResponse = {
  kanbanId: string;
  title: string;
  description: string | null;
  columns: ColumnResponse[];
};

export type DocumentResponse = {
  documentId: string;
  folderId: string;
  fileName: string;
  type: DocumentType;
  /** Bytes. */
  size: number;
  /** ISO timestamp. */
  uploadedAt: string;
};
export type FolderResponse = {
  folderId: string;
  name: string;
  createdAt: string;
  /** Newest first. */
  documents: DocumentResponse[];
};
