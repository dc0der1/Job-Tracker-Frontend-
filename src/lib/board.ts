import "server-only";
import { redirect } from "next/navigation";
import { apiRequest, isAuthFailure, type KanbanResponse } from "./api";
import { getSessionToken } from "./session";

export type BoardsResult = { ok: true; boards: KanbanResponse[] } | { ok: false; error: string };
export type BoardResult =
  | { ok: true; board: KanbanResponse }
  | { ok: false; error: string; notFound?: boolean; locked?: boolean };

/** The board every new account starts with (created at sign-up). */
export const FIRST_BOARD = {
  title: "My job search",
  description: "Track every application in one place.",
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function requireToken(): Promise<string> {
  const token = await getSessionToken();
  // The session cookie can only be cleared in a route handler or action.
  if (!token) redirect("/auth/signout");
  return token;
}

/** All of the signed-in user's boards (each with its columns and jobs). */
export async function getBoards(): Promise<BoardsResult> {
  const token = await requireToken();
  const result = await apiRequest<KanbanResponse[]>("GET", "/api/kanban", { token });
  if (isAuthFailure(result)) redirect("/auth/signout");
  if (!result.ok) return { ok: false, error: loadError(result.status, "your boards") };
  return { ok: true, boards: result.data };
}

/** One board. Someone else's board, a deleted one or a malformed id all count as "not found". */
export async function getBoardById(kanbanId: string): Promise<BoardResult> {
  if (!UUID_PATTERN.test(kanbanId)) return { ok: false, notFound: true, error: NOT_FOUND };

  const token = await requireToken();
  const result = await apiRequest<KanbanResponse>("GET", `/api/kanban/${encodeURIComponent(kanbanId)}`, { token });
  if (isAuthFailure(result)) redirect("/auth/signout");
  if (!result.ok && result.status === 404) return { ok: false, notFound: true, error: NOT_FOUND };
  if (!result.ok && result.status === 423) return { ok: false, locked: true, error: result.body?.locked ?? LOCKED };
  if (!result.ok) return { ok: false, error: loadError(result.status, "this board") };
  return { ok: true, board: result.data };
}

const NOT_FOUND = "This board doesn’t exist, or it has been deleted.";
const LOCKED = "This board is locked on the free plan.";

function loadError(status: number, what: string) {
  return status === 0
    ? `We couldn’t reach the server, so ${what} can’t be loaded right now.`
    : `Something went wrong while loading ${what}.`;
}
