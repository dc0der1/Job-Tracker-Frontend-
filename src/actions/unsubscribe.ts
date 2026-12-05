"use server";

import { apiRequest } from "@/lib/api";
import { MESSAGES } from "@/lib/validation";

export type UnsubscribeResult = { ok: true } | { ok: false; error: string };

/** From the link in a reminder email: turns reminder emails off. No login needed. */
export async function unsubscribe(token: string): Promise<UnsubscribeResult> {
  const result = await apiRequest<{ message: string }>("POST", "/api/reminders/unsubscribe", { body: { token } });
  if (result.ok) return { ok: true };
  if (result.status === 0) return { ok: false, error: MESSAGES.serverUnreachable };
  if (result.status === 400 || result.status === 404) {
    return { ok: false, error: "This unsubscribe link isn’t valid. You can turn reminder emails off on your Plan page." };
  }
  return { ok: false, error: MESSAGES.serverError };
}
