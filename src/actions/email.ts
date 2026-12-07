"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiRequest, isAuthFailure, postJson } from "@/lib/api";
import { deleteSession, getSessionToken } from "@/lib/session";
import { MESSAGES } from "@/lib/validation";

export type EmailActionResult = { ok: true } | { ok: false; error: string };

function failure(result: { status: number; body?: Record<string, string> | null }): string {
  if (result.status === 0) return MESSAGES.serverUnreachable;
  if (result.status === 429) return result.body?.["Too many requests"] ?? MESSAGES.tooManyRequests;
  if (result.status === 400 && result.body) return result.body.confirm ?? result.body.token ?? MESSAGES.serverError;
  return MESSAGES.serverError;
}

/** From the "confirm your email" link. Works logged in or not: the token is the proof. */
export async function confirmEmail(token: string): Promise<EmailActionResult> {
  if (!token) return { ok: false, error: MESSAGES.confirmLinkInvalid };
  const result = await postJson<null>("/api/user/email/confirm", { token });
  if (!result.ok) return { ok: false, error: failure(result) };
  // The dashboard's "confirm your email" banner goes away.
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

/** Emails a new confirmation link to the logged-in user (a few per hour at most). */
export async function resendConfirmation(): Promise<EmailActionResult> {
  const token = await getSessionToken();
  if (!token) redirect("/login");
  const result = await apiRequest<null>("POST", "/api/account/email/confirmation", { token });
  if (!result.ok) {
    if (isAuthFailure(result)) {
      await deleteSession();
      redirect("/login");
    }
    return { ok: false, error: failure(result) };
  }
  return { ok: true };
}
