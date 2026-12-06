import "server-only";
import { redirect } from "next/navigation";
import { apiRequest, isAuthFailure, type InsightsResponse } from "./api";
import { getSessionToken } from "./session";

export type InsightsResult =
  | { ok: true; insights: InsightsResponse }
  | { ok: false; error: string; premium?: boolean };

/** The signed-in user's boards and jobs, for the Insights page. Premium only. */
export async function getInsights(): Promise<InsightsResult> {
  const token = await getSessionToken();
  // The session cookie can only be cleared in a route handler or action.
  if (!token) redirect("/auth/signout");
  const result = await apiRequest<InsightsResponse>("GET", "/api/insights", { token });
  if (isAuthFailure(result)) redirect("/auth/signout");
  if (result.ok) return { ok: true, insights: result.data };
  if (result.status === 402) {
    return { ok: false, premium: true, error: result.body?.premium ?? "Insights are part of Premium." };
  }
  return {
    ok: false,
    error:
      result.status === 0
        ? "We couldn’t reach the server, so your insights can’t be loaded right now."
        : "Something went wrong while loading your insights.",
  };
}
