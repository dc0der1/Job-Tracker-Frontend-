"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { keepOldest } from "@/actions/account";
import type { AccountResponse } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LockIcon } from "@/components/ui/LockIcon";
import { lockedSummary } from "./lockedSummary";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/**
 * Shown across the dashboard after Premium ends, until the user decides what
 * to keep: the oldest items (already the default), or a choice of their own.
 */
export function FreePlanNotice({ account }: { account: AccountResponse }) {
  const pathname = usePathname();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const choosing = pathname === "/dashboard/plan/choose";

  async function confirmKeepOldest(): Promise<string | null> {
    const result = await keepOldest();
    if (!result.ok) return result.error;
    setConfirming(false);
    router.refresh();
    return null;
  }

  return (
    <section
      aria-labelledby="premium-ended"
      className="mb-6 flex flex-col gap-4 rounded-[20px] border border-accent bg-accent-soft/50 p-5 md:flex-row md:items-center md:justify-between"
    >
      <div className="flex max-w-3xl flex-col gap-1.5">
        <h2 id="premium-ended" className="flex items-center gap-2 text-base font-bold text-ink">
          <LockIcon className="text-ink" />
          {account.premiumEndedAt
            ? `Your Premium subscription ended on ${dateFormat.format(new Date(account.premiumEndedAt))}`
            : "Your account is over the free plan’s limits"}
        </h2>
        <p className="text-sm leading-relaxed text-ink/80">
          Nothing has been deleted. We kept your oldest boards, folders and files usable and locked the rest (
          {lockedSummary(account)}). Keep it that way, or choose what to keep yourself. You can choose once; changing it
          later needs Premium again.
        </p>
      </div>
      {!choosing && (
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button href="/dashboard/plan/choose" size="sm">
            Choose what to keep
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setConfirming(true)}>
            Keep the oldest
          </Button>
        </div>
      )}

      {confirming && (
        <ConfirmDialog
          title="Keep your oldest items?"
          confirmLabel="Keep the oldest"
          pendingLabel="Saving…"
          tone="primary"
          onConfirm={confirmKeepOldest}
          onClose={() => setConfirming(false)}
        >
          Your {lockedSummary(account)} stay locked until you upgrade to Premium. You can still delete them. You won’t be
          able to choose different items while you’re on the free plan.
        </ConfirmDialog>
      )}
    </section>
  );
}
