"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Switches the report to another month (kept in the URL, so it can be bookmarked). */
export function MonthPicker({ month, choices }: { month: string; choices: { value: string; label: string }[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <label className="flex items-center gap-2 text-sm font-semibold text-ink">
      Month
      <select
        name="month"
        value={month}
        aria-busy={pending}
        onChange={(e) => {
          const next = e.target.value;
          startTransition(() => router.push(`/dashboard/report?month=${next}`));
        }}
        className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm font-medium text-ink focus-visible:outline-2 focus-visible:outline-accent"
      >
        {choices.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
    </label>
  );
}
