"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiRequest, isAuthFailure, type AccountResponse, type ApiResult } from "@/lib/api";
import { deleteSession, getSessionToken } from "@/lib/session";
import { MESSAGES } from "@/lib/validation";

export type ChoiceResult = { ok: true } | { ok: false; error: string };

/** What to keep usable on the free plan; everything else stays locked. */
export type FreePlanChoice = { boardIds: string[]; folderIds: string[]; documentIds: string[] };

async function requireToken(): Promise<string> {
  const token = await getSessionToken();
  if (!token) redirect("/login");
  return token;
}

async function toError(result: Extract<ApiResult<unknown>, { ok: false }>): Promise<ChoiceResult> {
  if (isAuthFailure(result)) {
    await deleteSession();
    redirect("/login");
  }
  if (result.status === 0) return { ok: false, error: MESSAGES.serverUnreachable };
  // 400 bodies look like { "choice": "Choose up to 3 boards." }.
  return { ok: false, error: result.body?.choice ?? Object.values(result.body ?? {})[0] ?? MESSAGES.serverError };
}

/** Every dashboard page shows usage and locks, so all of them need fresh data. */
function refreshDashboard() {
  revalidatePath("/dashboard", "layout");
}

/** Keeps the oldest boards, folders and files usable. Can be done once after Premium ends. */
export async function keepOldest(): Promise<ChoiceResult> {
  const token = await requireToken();
  const result = await apiRequest<AccountResponse>("POST", "/api/account/free-plan/keep-oldest", { token });
  if (!result.ok) return toError(result);
  refreshDashboard();
  return { ok: true };
}

/** Keeps exactly the chosen items usable. Can be done once after Premium ends. */
export async function chooseWhatToKeep(choice: FreePlanChoice): Promise<ChoiceResult> {
  const token = await requireToken();
  const body: FreePlanChoice = {
    boardIds: choice.boardIds.map(String),
    folderIds: choice.folderIds.map(String),
    documentIds: choice.documentIds.map(String),
  };
  const result = await apiRequest<AccountResponse>("POST", "/api/account/free-plan/choose", { token, body });
  if (!result.ok) return toError(result);
  refreshDashboard();
  redirect("/dashboard/plan?kept=chosen");
}

/** Turns follow-up and deadline reminder emails on or off. */
export async function setReminderEmails(on: boolean): Promise<ChoiceResult> {
  const token = await requireToken();
  const result = await apiRequest<AccountResponse>("PATCH", "/api/account/reminders", { token, body: { enabled: on } });
  if (!result.ok) return toError(result);
  revalidatePath("/dashboard/plan");
  return { ok: true };
}

/**
 * Deletes the account and everything in it, then logs out. `email` is the
 * account's email typed again to confirm. Only returns on failure.
 */
export async function deleteAccount(email: string): Promise<ChoiceResult> {
  const token = await requireToken();
  const result = await apiRequest<null>("POST", "/api/account/delete", { token, body: { email } });
  if (!result.ok) return toError(result);
  await deleteSession();
  redirect("/account-deleted");
}
