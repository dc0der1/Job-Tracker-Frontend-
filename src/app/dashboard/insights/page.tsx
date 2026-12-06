import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ApplicationsChart } from "@/components/insights/ApplicationsChart";
import { InsightsFilters } from "@/components/insights/InsightsFilters";
import { InterviewBars, InterviewLegend } from "@/components/insights/InterviewBars";
import { LoadError } from "@/components/ui/LoadError";
import {
  PERIODS,
  applicationsIn,
  byWorkMode,
  funnel,
  groupBy,
  isPeriod,
  locationGroup,
  overTime,
  percent,
  sourceGroup,
  todayIn,
  type Period,
} from "@/lib/insights";
import { getInsights } from "@/lib/insightsServer";

export const metadata: Metadata = { title: "Insights – Trackr" };

/** Reply, interview and offer rates, and what leads to interviews. Premium. */
export default function InsightsPage({ searchParams }: PageProps<"/dashboard/insights">) {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[26px] font-bold tracking-[-0.4px] text-ink">Insights</h1>
        <p className="text-sm text-muted">How your applications are going, and which ones lead to interviews.</p>
      </div>
      <Suspense fallback={<InsightsSkeleton />}>
        <Insights searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Insights({ searchParams }: Pick<PageProps<"/dashboard/insights">, "searchParams">) {
  const { board: boardParam, period: periodParam } = await searchParams;
  const result = await getInsights();

  if (!result.ok && result.premium) return <PremiumOnly message={result.error} />;
  if (!result.ok) return <LoadError message={result.error} retryHref="/dashboard/insights" />;

  const { boards, jobs } = result.insights;
  const board = typeof boardParam === "string" && boards.some((b) => b.boardId === boardParam) ? boardParam : null;
  const period: Period = isPeriod(periodParam) ? periodParam : "all";
  const today = todayIn(new Date());
  const apps = applicationsIn(jobs, board, period, today);
  const totals = funnel(apps);
  const periodLabel = PERIODS.find((p) => p.value === period)!.label.toLowerCase();
  const undated = period === "all" ? apps.filter((a) => !a.appliedDate).length : 0;
  const chart = overTime(apps, period, today);

  return (
    <>
      <InsightsFilters boards={boards} board={board} period={period} />

      <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-ink">
        Insights go by the <span className="font-semibold">stage</span> of each column: Applied, Interview, Offer or
        Rejected. A job keeps the furthest stage it reached, so an interview still counts after you move it to Rejected.
        Change a column’s stage from its <span aria-label="options">•••</span> menu on the{" "}
        <Link href="/dashboard" className="font-semibold text-accent hover:underline">
          board
        </Link>
        .
      </p>

      {totals.applications === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[20px] border border-dashed border-border bg-surface p-10 text-center">
          <p className="text-base font-semibold text-ink">No applications {period === "all" ? "yet" : `in the ${periodLabel}`}</p>
          <p className="max-w-md text-sm text-muted">
            {period === "all"
              ? "Add jobs to a board and they show up here. Jobs in a “Not applied yet” column aren’t counted."
              : "For a period, a job counts when its “Applied on” date is in it. Try All time, or add dates to your jobs."}
          </p>
        </div>
      ) : (
        <>
          <section aria-label="Totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Applications" value={String(totals.applications)} note={board ? "on this board" : "on all boards"} />
            <Stat label="Got a reply" value={percent(totals.replies, totals.applications)} note={`${totals.replies} of ${totals.applications}, including a no`} />
            <Stat label="Got an interview" value={percent(totals.interviews, totals.applications)} note={`${totals.interviews} of ${totals.applications}`} />
            <Stat label="Got an offer" value={percent(totals.offers, totals.applications)} note={`${totals.offers} of ${totals.applications}`} />
          </section>

          <Card title={`Applications per ${chart.unit}`} note={undated > 0 ? `${undated} without an “Applied on” date aren’t in the chart.` : undefined}>
            <ApplicationsChart buckets={chart.buckets} unit={chart.unit} />
          </Card>

          <div className="flex flex-col gap-3">
            <InterviewLegend />
            <div className="grid gap-4 lg:grid-cols-2">
              <Card title="By source" note="Where you found the job or applied." className="lg:row-span-2">
                <InterviewBars label="Interviews by source" rows={groupBy(apps, (a) => sourceGroup(a.source), 8)} />
              </Card>
              <Card title="By work mode">
                <InterviewBars label="Interviews by work mode" rows={byWorkMode(apps)} />
              </Card>
              <Card title="By location">
                <InterviewBars label="Interviews by location" rows={groupBy(apps, (a) => locationGroup(a.location), 6)} />
              </Card>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-border bg-surface p-4">
      <p className="text-[13px] font-semibold text-muted">{label}</p>
      <p className="text-[28px] leading-tight font-bold tracking-[-0.5px] text-ink">{value}</p>
      <p className="text-[12px] text-muted">{note}</p>
    </div>
  );
}

function Card({ title, note, className = "", children }: { title: string; note?: string; className?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className={`flex flex-col gap-4 rounded-[20px] border border-border bg-surface p-5 ${className}`}>
      <div className="flex flex-col gap-0.5">
        <h2 className="text-base font-bold text-ink">{title}</h2>
        {note && <p className="text-[13px] text-muted">{note}</p>}
      </div>
      {children}
    </section>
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
        <li>How many of your applications got a reply, an interview and an offer.</li>
        <li>Which sources, work modes and locations lead to interviews.</li>
        <li>Your applications per week or month, across all boards or one at a time.</li>
      </ul>
      <Link href="/dashboard/plan" className="text-sm font-semibold text-accent hover:underline">
        See plans
      </Link>
    </section>
  );
}

function InsightsSkeleton() {
  return (
    <div aria-busy aria-label="Loading your insights" className="flex flex-col gap-4">
      <div className="h-10 w-80 animate-pulse rounded-[10px] bg-subtle" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-subtle" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-[20px] bg-subtle" />
    </div>
  );
}
