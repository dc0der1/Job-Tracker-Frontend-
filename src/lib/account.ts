import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { apiRequest, isAuthFailure, type AccountResponse } from "./api";
import { getSessionToken } from "./session";

export type AccountResult = { ok: true; account: AccountResponse } | { ok: false; error: string };

/**
 * The signed-in user's plan, its limits and how much is in use. Cached per
 * request, since the dashboard layout and the page may both need it.
 */
export const getAccount = cache(async (): Promise<AccountResult> => {
  const token = await getSessionToken();
  // The session cookie can only be cleared in a route handler or action.
  if (!token) redirect("/auth/signout");
  const result = await apiRequest<AccountResponse>("GET", "/api/account", { token });
  if (isAuthFailure(result)) redirect("/auth/signout");
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.status === 0
          ? "We couldn’t reach the server, so your plan can’t be loaded right now."
          : "Something went wrong while loading your plan.",
    };
  }
  return { ok: true, account: result.data };
});
