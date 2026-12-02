import "server-only";

/**
 * Thin client for the Spring Boot backend. Only used on the server (server
 * actions), so the browser never talks to the backend directly. That also
 * means the backend needs no CORS configuration.
 */

const API_URL = (process.env.API_URL ?? "http://localhost:8080").replace(/\/$/, "");

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; body: Record<string, string> | null }
  | { ok: false; status: 0; body: null; unreachable: true };

export async function postJson<T>(path: string, payload: unknown): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch {
    return { ok: false, status: 0, body: null, unreachable: true };
  }

  const body = await response.json().catch(() => null);
  if (response.ok) return { ok: true, status: response.status, data: body as T };
  return { ok: false, status: response.status, body: isStringRecord(body) ? body : null };
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((v) => typeof v === "string")
  );
}

// Response shapes from the backend DTOs.
export type LoginResponse = { token: string; userId: string };
export type UserResponse = { id: string; username: string };
