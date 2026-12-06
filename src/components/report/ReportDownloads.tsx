"use client";

import { useState, useSyncExternalStore } from "react";
import type { Theme } from "@/lib/theme";

const DOWNLOAD_CLASS =
  "inline-flex items-center justify-center rounded-lg bg-ink px-3 py-2 text-[13px] font-semibold text-surface transition-colors hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const noSubscription = () => () => {};
/** The site's current theme; the PDF starts out matching it. */
const siteTheme = (): Theme => (document.documentElement.classList.contains("dark") ? "dark" : "light");

/** Download PDF (light or dark) and CSV for a month's report. */
export function ReportDownloads({ month }: { month: string }) {
  const site = useSyncExternalStore(noSubscription, siteTheme, (): Theme => "light");
  const [chosen, setChosen] = useState<Theme | null>(null);
  const theme = chosen ?? site;
  const href = (format: "pdf" | "csv") =>
    `/dashboard/report/export?month=${month}&format=${format}${format === "pdf" ? `&theme=${theme}` : ""}`;

  return (
    <>
      <div role="radiogroup" aria-label="PDF colours" className="flex items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5">
        {(["light", "dark"] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={theme === option}
            onClick={() => setChosen(option)}
            className={`rounded-md px-2.5 py-1.5 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
              theme === option ? "bg-subtle text-ink" : "text-muted hover:text-ink"
            }`}
          >
            {option === "light" ? "Light PDF" : "Dark PDF"}
          </button>
        ))}
      </div>
      <a href={href("pdf")} download className={DOWNLOAD_CLASS}>
        Download PDF
      </a>
      <a href={href("csv")} download className={DOWNLOAD_CLASS}>
        Download CSV
      </a>
    </>
  );
}
