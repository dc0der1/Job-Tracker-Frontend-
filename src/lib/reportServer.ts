import "server-only";
import { redirect } from "next/navigation";
import { apiRequest, isAuthFailure, type ReportResponse } from "./api";
import { getSessionToken } from "./session";

export type ReportResult =
  | { ok: true; report: ReportResponse }
  | { ok: false; error: string; premium?: boolean };

/** The signed-in user's applications in a month ("2026-10"). Premium only. */
export async function getReport(month: string): Promise<ReportResult> {
  const token = await getSessionToken();
  // The session cookie can only be cleared in a route handler or action.
  if (!token) redirect("/auth/signout");
  const result = await apiRequest<ReportResponse>("GET", `/api/report?month=${encodeURIComponent(month)}`, { token });
  if (isAuthFailure(result)) redirect("/auth/signout");
  if (result.ok) return { ok: true, report: result.data };
  if (result.status === 402) {
    return { ok: false, premium: true, error: result.body?.premium ?? "The report for Arbetsförmedlingen is part of Premium." };
  }
  return {
    ok: false,
    error:
      result.status === 0
        ? "We couldn’t reach the server, so your report can’t be loaded right now."
        : "Something went wrong while loading your report.",
  };
}
