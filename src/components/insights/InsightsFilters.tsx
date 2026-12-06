"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { PERIODS, type Period } from "@/lib/insights";

const SELECT_CLASS =
  "rounded-[10px] border border-border bg-surface px-3 py-2 text-sm font-medium text-ink focus-visible:outline-2 focus-visible:outline-accent";

/** Board and period filters for everything on the page, kept in the URL. */
export function InsightsFilters({
  boards,
  board,
  period,
}: {
  boards: { boardId: string; title: string }[];
  board: string | null;
  period: Period;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function set(name: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    const query = next.toString();
    startTransition(() => router.push(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  }

  return (
    <div aria-busy={pending} className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <label className="flex items-center gap-2 text-sm font-semibold text-ink">
        Period
        <select name="period" value={period} onChange={(e) => set("period", e.target.value === "all" ? null : e.target.value)} className={SELECT_CLASS}>
          {PERIODS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-w-0 items-center gap-2 text-sm font-semibold text-ink">
        Board
        <select name="board" value={board ?? ""} onChange={(e) => set("board", e.target.value || null)} className={`${SELECT_CLASS} max-w-60 truncate`}>
          <option value="">All boards</option>
          {boards.map((b) => (
            <option key={b.boardId} value={b.boardId}>
              {b.title}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
