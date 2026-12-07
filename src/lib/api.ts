import "server-only";
import { headers as requestHeaders } from "next/headers";
import type { DocumentType } from "./documents";
import type { PlanId } from "./plans";
import type { ColumnColor } from "./columnColors";
import type { ContactType, Stage, WorkMode } from "./jobs";

/**
 * Thin client for the Spring Boot backend. Only used on the server (server
 * actions and server components), so the browser never talks to the backend
 * directly and the backend needs no CORS configuration.
 */

const API_URL = (process.env.API_URL ?? "http://localhost:8080").replace(/\/$/, "");

/**
 * Shared with the backend (API_PROXY_SECRET on both). With it set, the backend
 * refuses calls that don't come from this server, so nobody can skip the
 * frontend and, for example, claim any visitor address they like.
 */
const PROXY_SECRET = process.env.API_PROXY_SECRET;

/**
 * The visitor's address, so the backend's rate limits apply per visitor rather
 * than to this server as a whole. Cloud Run adds the address it received the
 * request from to the end of X-Forwarded-For. Anything before it was sent by
 * the visitor and could be made up, so only the last entry is used.
 */
async function visitorIp(): Promise<string | undefined> {
  const h = await requestHeaders();
  return h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || undefined;
}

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
  if (PROXY_SECRET) headers["X-Proxy-Secret"] = PROXY_SECRET;
  const ip = await visitorIp();
  if (ip) headers["X-Client-IP"] = ip;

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
  location: string | null;
  workMode: WorkMode | null;
  source: string | null;
  /** ISO dates. */
  followUpDate: string | null;
  deadline: string | null;
  sortOrder: number;
};

/** One application in the monthly report for Arbetsförmedlingen. */
export type ReportApplicationResponse = {
  jobId: string;
  /** ISO date. */
  appliedDate: string;
  company: string;
  position: string;
  location: string | null;
  workMode: WorkMode | null;
  source: string | null;
  /** The board the job is on. */
  board: string;
};

export type ReportResponse = {
  /** "2026-10". */
  month: string;
  /** ISO date the report is due. */
  deadline: string;
  /** Oldest first. */
  applications: ReportApplicationResponse[];
};

export type ColumnResponse = {
  columnId: string;
  name: string;
  count: number;
  position: number;
  /** What being in this column means for an application (used by Insights). */
  stage: Stage;
  /** The background of the column's name chip. */
  color: ColumnColor;
  /** Top to bottom. */
  jobs: JobResponse[];
};
export type KanbanResponse = {
  kanbanId: string;
  title: string;
  description: string | null;
  /** Beyond the free plan's limits: can only be deleted. Its columns come without jobs. */
  locked: boolean;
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
  /** Beyond the free plan's limits: can only be deleted. */
  locked: boolean;
};
export type FolderResponse = {
  folderId: string;
  name: string;
  createdAt: string;
  /** Beyond the free plan's limits: can only be deleted. */
  locked: boolean;
  /** Newest first. */
  documents: DocumentResponse[];
};

export type AccountResponse = {
  username: string;
  email: string;
  plan: PlanId;
  /** ISO timestamp; null on the free plan. */
  premiumUntil: string | null;
  /** ISO timestamp; when Premium ended, if the account had it. */
  premiumEndedAt: string | null;
  /** Usable boards; locked ones are counted in lockedBoards. */
  boards: number;
  maxBoards: number;
  folders: number;
  maxFolders: number;
  files: number;
  maxFiles: number;
  /** Bytes used. */
  storage: number;
  /** Bytes allowed. */
  maxStorage: number;
  lockedBoards: number;
  lockedFolders: number;
  lockedFiles: number;
  /** The one-time choice of what to keep on the free plan is still open. */
  canChoose: boolean;
  /** Follow-up and deadline reminder emails are on (sent on Premium only). */
  reminderEmails: boolean;
  /** Premium can be bought (Stripe is set up). */
  paymentsEnabled: boolean;
  /** While a paid subscription gives Premium: how often it's billed. */
  billingInterval: BillingInterval | null;
  /** ISO timestamp: when the paid period ends (it renews then, or ends if cancelling). */
  billingPeriodEnd: string | null;
  /** Cancelled: Premium ends at billingPeriodEnd. */
  subscriptionCancelling: boolean;
  /** Has a Stripe customer, so the billing portal (receipts, card, cancelling) can be opened. */
  canManageBilling: boolean;
  /** The email is confirmed (false: signed up with a password and hasn't clicked the link yet). */
  emailConfirmed: boolean;
};

/** One job as the Insights page sees it (GET /api/insights). */
export type InsightJobResponse = {
  jobId: string;
  boardId: string;
  appliedDate: string | null;
  /** The furthest stage it got to: SAVED, APPLIED, INTERVIEW or OFFER. */
  reached: Stage;
  /** The stage of the column it is in now (REJECTED if it was turned down). */
  stage: Stage;
  source: string | null;
  location: string | null;
  workMode: WorkMode | null;
};
export type InsightsResponse = {
  boards: { boardId: string; title: string }[];
  jobs: InsightJobResponse[];
};

export type BillingInterval = "MONTH" | "YEAR";
