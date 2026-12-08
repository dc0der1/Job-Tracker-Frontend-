"use server";

import { redirect } from "next/navigation";
import { apiRequest, isAuthFailure } from "@/lib/api";
import { deleteSession, getSessionToken } from "@/lib/session";
import { MESSAGES } from "@/lib/validation";

export type ExtensionActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

async function requireToken(): Promise<string> {
  const token = await getSessionToken();
  if (!token) redirect("/login");
  return token;
}

async function failure(result: { ok: false; status: number; body: Record<string, string> | null }): Promise<{ ok: false; error: string }> {
  if (isAuthFailure(result)) {
    await deleteSession();
    redirect("/login");
  }
  if (result.status === 0) return { ok: false, error: MESSAGES.serverUnreachable };
  if (result.status === 429) return { ok: false, error: result.body?.["Too many requests"] ?? MESSAGES.tooManyRequests };
  return { ok: false, error: MESSAGES.serverError };
}

/** A new token for the extension in this browser. The page hands it straight to the extension. */
export async function connectExtension(): Promise<ExtensionActionResult<{ token: string }>> {
  const result = await apiRequest<{ token: string }>("POST", "/api/extension/connect", { token: await requireToken() });
  return result.ok ? { ok: true, data: result.data } : failure(result);
}

/** How many browsers have the extension connected. */
export async function extensionConnections(): Promise<ExtensionActionResult<number>> {
  const result = await apiRequest<{ connections: number }>("GET", "/api/extension/status", { token: await requireToken() });
  return result.ok ? { ok: true, data: result.data.connections } : failure(result);
}

/** Disconnects the extension in every browser. */
export async function disconnectAllExtensions(): Promise<ExtensionActionResult> {
  const result = await apiRequest<null>("POST", "/api/extension/disconnect-all", { token: await requireToken() });
  return result.ok ? { ok: true, data: null } : failure(result);
}
