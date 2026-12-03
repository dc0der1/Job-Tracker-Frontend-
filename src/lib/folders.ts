import "server-only";
import { redirect } from "next/navigation";
import { apiRequest, isAuthFailure, type FolderResponse } from "./api";
import { getSessionToken } from "./session";

export type FoldersResult = { ok: true; folders: FolderResponse[] } | { ok: false; error: string };

/** The signed-in user's document folders (oldest first), each with its files' details. */
export async function getFolders(): Promise<FoldersResult> {
  const token = await getSessionToken();
  // The session cookie can only be cleared in a route handler or action.
  if (!token) redirect("/auth/signout");
  const result = await apiRequest<FolderResponse[]>("GET", "/api/folder", { token });
  if (isAuthFailure(result)) redirect("/auth/signout");
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.status === 0
          ? "We couldn’t reach the server, so your documents can’t be loaded right now."
          : "Something went wrong while loading your documents.",
    };
  }
  return { ok: true, folders: result.data };
}
