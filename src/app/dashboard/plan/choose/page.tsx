import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChooseWhatToKeep } from "@/components/plan/ChooseWhatToKeep";
import { LoadError } from "@/components/ui/LoadError";
import { getAccount } from "@/lib/account";
import { getBoards } from "@/lib/board";
import { getFolders } from "@/lib/folders";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = { title: "Choose what to keep – Trackr" };

/** After Premium ends: pick which boards, folders and files stay usable on the free plan. */
export default function ChoosePage() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link href="/dashboard/plan" className="text-sm font-semibold text-muted hover:text-ink">
          ← Plan
        </Link>
        <h1 className="text-[26px] font-bold tracking-[-0.4px] text-ink">Choose what to keep</h1>
        <p className="max-w-2xl text-sm text-muted">
          The free plan includes {PLANS.FREE.limits.maxBoards} boards, {PLANS.FREE.limits.maxFolders} folders and{" "}
          {PLANS.FREE.limits.maxFiles} files. Pick the ones you want to keep using; the rest stay locked, not deleted,
          until you upgrade to Premium.
        </p>
      </div>
      <Suspense fallback={<div aria-busy aria-label="Loading" className="h-96 animate-pulse rounded-[20px] bg-subtle" />}>
        <Choose />
      </Suspense>
    </div>
  );
}

async function Choose() {
  const [account, boards, folders] = await Promise.all([getAccount(), getBoards(), getFolders()]);
  if (!account.ok) return <LoadError message={account.error} retryHref="/dashboard/plan/choose" />;
  if (!boards.ok) return <LoadError message={boards.error} retryHref="/dashboard/plan/choose" />;
  if (!folders.ok) return <LoadError message={folders.error} retryHref="/dashboard/plan/choose" />;

  if (!account.account.canChoose) {
    const message =
      account.account.plan === "PREMIUM"
        ? "You’re on Premium, so nothing is locked."
        : account.account.lockedBoards + account.account.lockedFolders + account.account.lockedFiles === 0
          ? "Nothing is locked, so there’s nothing to choose."
          : "You’ve already chosen what to keep. Upgrading to Premium unlocks everything again.";
    return (
      <div className="flex flex-col items-start gap-3 rounded-[20px] border border-border bg-surface p-6">
        <p className="text-base font-semibold text-ink">{message}</p>
        <Link href="/dashboard/plan" className="text-sm font-semibold text-accent hover:underline">
          Back to your plan
        </Link>
      </div>
    );
  }

  return <ChooseWhatToKeep boards={boards.boards} folders={folders.folders} limits={PLANS.FREE.limits} />;
}
