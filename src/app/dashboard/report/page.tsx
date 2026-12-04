import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CopyButton } from "@/components/report/CopyButton";
import { MonthPicker } from "@/components/report/MonthPicker";
import { LoadError } from "@/components/ui/LoadError";
import type { ReportApplicationResponse, ReportResponse } from "@/lib/api";
import { badgeColor, formatPlace, sourceHref } from "@/lib/jobs";
import {
  allApplicationLines,
  applicationLine,
  currentMonth,
  formatLongDate,
  formatMonth,
  isMonth,
  lastMonth,
  monthChoices,
  shortSource,
} from "@/lib/report";
import { getReport } from "@/lib/reportServer";

export const metadata: Metadata = { title: "Report – Trackr" };

/** A month's applications, ready for the activity report to Arbetsförmedlingen. */
export default function ReportPage({ searchParams }: PageProps<"/dashboard/report">) {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[26px] font-bold tracking-[-0.4px] text-ink">Report</h1>
        <p className="text-sm text-muted">
          Your applications month by month, ready for your activity report to Arbetsförmedlingen.
        </p>
      </div>
      <Suspense fallback={<ReportSkeleton />}>
        <Report searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Report({ searchParams }: Pick<PageProps<"/dashboard/report">, "searchParams">) {
  const { month: param } = await searchParams;
  const now = new Date();
  const choices = monthChoices(now);
  const month = isMonth(param) ? param : lastMonth(now);
  const result = await getReport(month);

  if (!result.ok && result.premium) return <PremiumOnly message={result.error} />;
  if (!result.ok) return <LoadError message={result.error} retryHref={`/dashboard/report?month=${month}`} />;

  const report = result.report;
  const options = (choices.includes(month) ? choices : [month, ...choices]).map((value) => ({
    value,
    label: value === currentMonth(now) ? `${formatMonth(value)} (so far)` : formatMonth(value),
  }));
  const count = report.applications.length;
  const exportHref = (format: "pdf" | "csv") => `/dashboard/report/export?month=${month}&format=${format}`;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <MonthPicker month={month} choices={options} />
        {count > 0 && (
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            <CopyButton text={allApplicationLines(report)} label="Copy all" copiedLabel="Copied all" className="py-2" />
            <a href={exportHref("pdf")} download className={DOWNLOAD_CLASS}>
              Download PDF
            </a>
            <a href={exportHref("csv")} download className={DOWNLOAD_CLASS}>
              Download CSV
            </a>
          </div>
        )}
      </div>

      <Deadline report={report} now={now} />

      {count === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[20px] border border-dashed border-border bg-surface p-10 text-center">
          <p className="text-base font-semibold text-ink">No applications in {formatMonth(month)}</p>
          <p className="max-w-md text-sm text-muted">
            Jobs show up here when their “Applied on” date is in this month, from all of your boards.
          </p>
        </div>
      ) : (
        <ol aria-label={`Applications in ${formatMonth(month)}`} className="flex flex-col gap-2.5">
          {report.applications.map((app) => (
            <Application key={app.jobId} app={app} />
          ))}
        </ol>
      )}
    </>
  );
}

const DOWNLOAD_CLASS =
  "inline-flex items-center justify-center rounded-lg bg-ink px-3 py-2 text-[13px] font-semibold text-surface transition-colors hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function Deadline({ report, now }: { report: ReportResponse; now: Date }) {
  const count = report.applications.length;
  const monthName = formatMonth(report.month, { short: true });
  const due = formatLongDate(report.deadline);
  const today = now.toLocaleDateString("en-CA", { timeZone: "Europe/Stockholm" });
  const inProgress = report.month === currentMonth(now);
  const overdue = !inProgress && today > report.deadline;
  return (
    <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-ink">
      <span className="font-semibold">
        {count} {count === 1 ? "application" : "applications"}
      </span>{" "}
      ·{" "}
      {inProgress
        ? `${monthName} isn’t over yet. Its report is due by ${due}.`
        : overdue
          ? `${monthName}’s report was due by ${due}.`
          : `${monthName}’s report is due by ${due}.`}{" "}
      Copy the applications into your activity report on arbetsformedlingen.se.
    </p>
  );
}

function Application({ app }: { app: ReportApplicationResponse }) {
  const place = formatPlace(app.location, app.workMode);
  const source = shortSource(app.source);
  const href = app.source ? sourceHref(app.source) : null;
  const [y, m, d] = app.appliedDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-border bg-surface p-4">
      <time dateTime={app.appliedDate} className="w-14 shrink-0 text-sm font-semibold text-ink">
        {date}
      </time>
      <div className="flex min-w-0 flex-1 basis-60 items-start gap-3">
        <span
          aria-hidden
          className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
          style={{ backgroundColor: badgeColor(app.company) }}
        >
          {app.company.charAt(0).toUpperCase()}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-sm font-semibold wrap-break-word text-ink">{app.position}</p>
          <p className="text-[13px] wrap-break-word text-muted">
            {[app.company, place].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>
      <dl className="flex min-w-0 flex-wrap gap-x-5 gap-y-1 text-[13px]">
        <div className="flex gap-1.5">
          <dt className="text-muted">Source</dt>
          <dd className="max-w-48 truncate font-medium text-ink">
            {href ? (
              <a href={href} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                {source}
              </a>
            ) : (
              source || "–"
            )}
          </dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-muted">Board</dt>
          <dd className="max-w-40 truncate font-medium text-ink">{app.board}</dd>
        </div>
      </dl>
      <CopyButton text={applicationLine(app)} ariaLabel={`Copy ${app.position} at ${app.company}`} className="ml-auto" />
    </li>
  );
}

function PremiumOnly({ message }: { message: string }) {
  return (
    <section
      aria-labelledby="premium-only"
      className="flex flex-col items-start gap-4 rounded-[20px] border border-accent bg-surface p-6 ring-1 ring-accent"
    >
      <h2 id="premium-only" className="text-lg font-bold text-ink">
        {message}
      </h2>
      <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted">
        <li>Every application in a month, from all of your boards, with the date, employer, job title and location.</li>
        <li>A copy button for each application, to paste it straight into your activity report.</li>
        <li>Download the month as a PDF or a CSV for your own records.</li>
      </ul>
      <Link href="/dashboard/plan" className="text-sm font-semibold text-accent hover:underline">
        See plans
      </Link>
    </section>
  );
}

function ReportSkeleton() {
  return (
    <div aria-busy aria-label="Loading your report" className="flex flex-col gap-3">
      <div className="h-10 w-64 animate-pulse rounded-[10px] bg-subtle" />
      <div className="h-12 animate-pulse rounded-xl bg-subtle" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-20 animate-pulse rounded-xl bg-subtle" />
      ))}
    </div>
  );
}
