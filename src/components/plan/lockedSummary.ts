import type { AccountResponse } from "@/lib/api";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "2 boards, 90 folders and 480 files", leaving out kinds with nothing locked. */
export function lockedSummary(account: Pick<AccountResponse, "lockedBoards" | "lockedFolders" | "lockedFiles">) {
  const parts = [
    account.lockedBoards > 0 && plural(account.lockedBoards, "board", "boards"),
    account.lockedFolders > 0 && plural(account.lockedFolders, "folder", "folders"),
    account.lockedFiles > 0 && plural(account.lockedFiles, "file", "files"),
  ].filter((p): p is string => typeof p === "string");
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}
