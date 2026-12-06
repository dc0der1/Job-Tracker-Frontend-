/**
 * The numbers on the Insights page, worked out from the jobs the API returns.
 * Pure functions, so the board and period filters are just arguments.
 */
import type { InsightJobResponse } from "./api";
import { WORK_MODE_LABELS, WORK_MODES, sourceHref, type Stage } from "./jobs";

export const PERIODS = [
  { value: "all", label: "All time" },
  { value: "30d", label: "Last 30 days" },
  { value: "3m", label: "Last 3 months" },
  { value: "12m", label: "Last 12 months" },
] as const;
export type Period = (typeof PERIODS)[number]["value"];

export const isPeriod = (value: unknown): value is Period => PERIODS.some((p) => p.value === value);

const RANK: Record<Stage, number> = { SAVED: 0, APPLIED: 1, REJECTED: 1, INTERVIEW: 2, OFFER: 3 };

export const isApplication = (job: InsightJobResponse) => RANK[job.reached] >= RANK.APPLIED;
export const gotInterview = (job: InsightJobResponse) => RANK[job.reached] >= RANK.INTERVIEW;
export const gotOffer = (job: InsightJobResponse) => job.reached === "OFFER";
/** Any answer at all: an interview, an offer or a no. */
export const gotReply = (job: InsightJobResponse) => gotInterview(job) || job.stage === "REJECTED";

/** "2026-12-06", today in Sweden. */
export const todayIn = (now: Date) => now.toLocaleDateString("en-CA", { timeZone: "Europe/Stockholm" });

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

/** Parses "2026-12-06" as midnight UTC, so date sums don't shift with time zones. */
const parseDay = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

/** The first day the period covers, or null for all time. */
export function periodStart(period: Period, today: string): string | null {
  const d = parseDay(today);
  if (period === "30d") d.setUTCDate(d.getUTCDate() - 29);
  else if (period === "3m") d.setUTCMonth(d.getUTCMonth() - 3);
  else if (period === "12m") d.setUTCMonth(d.getUTCMonth() - 12);
  else return null;
  return isoDate(d);
}

/**
 * The applications Insights counts: on the chosen board (or all), and for a
 * limited period, applied for within it. All time also counts applications
 * without an applied date.
 */
export function applicationsIn(jobs: InsightJobResponse[], boardId: string | null, period: Period, today: string) {
  const from = periodStart(period, today);
  return jobs.filter(
    (job) =>
      isApplication(job) &&
      (!boardId || job.boardId === boardId) &&
      (!from || (job.appliedDate !== null && job.appliedDate >= from && job.appliedDate <= today)),
  );
}

export type Funnel = { applications: number; replies: number; interviews: number; offers: number };

export function funnel(apps: InsightJobResponse[]): Funnel {
  return {
    applications: apps.length,
    replies: apps.filter(gotReply).length,
    interviews: apps.filter(gotInterview).length,
    offers: apps.filter(gotOffer).length,
  };
}

/** "40%"; rounds, but never shows 0% or 100% for something in between. */
export function percent(count: number, total: number): string {
  if (total === 0) return "–";
  const value = Math.round((count / total) * 100);
  if (value === 0 && count > 0) return "<1%";
  if (value === 100 && count < total) return ">99%";
  return `${value}%`;
}

export type GroupRow = { key: string; label: string; applications: number; interviews: number };

/**
 * Applications and interviews per group, most applications first. Past `limit`
 * rows the rest fold into "Other"; "Not given" always comes last.
 */
export function groupBy(
  apps: InsightJobResponse[],
  groupOf: (job: InsightJobResponse) => { key: string; label: string } | null,
  limit = 6,
): GroupRow[] {
  const rows = new Map<string, GroupRow>();
  let missing: GroupRow | null = null;
  for (const job of apps) {
    const group = groupOf(job);
    const row = group
      ? (rows.get(group.key) ?? rows.set(group.key, { ...group, applications: 0, interviews: 0 }).get(group.key)!)
      : (missing ??= { key: "", label: "Not given", applications: 0, interviews: 0 });
    row.applications++;
    if (gotInterview(job)) row.interviews++;
  }

  const sorted = [...rows.values()].sort((a, b) => b.applications - a.applications || a.label.localeCompare(b.label));
  const shown = sorted.length > limit ? sorted.slice(0, limit - 1) : sorted;
  const rest = sorted.slice(shown.length);
  if (rest.length > 0) {
    shown.push({
      key: "other",
      label: `Other (${rest.length})`,
      applications: rest.reduce((n, r) => n + r.applications, 0),
      interviews: rest.reduce((n, r) => n + r.interviews, 0),
    });
  }
  return missing ? [...shown, missing] : shown;
}

/** Job sites people often write by name; links to them group under the same name. */
const KNOWN_SOURCES: Record<string, string> = {
  linkedin: "LinkedIn",
  platsbanken: "Platsbanken",
  arbetsförmedlingen: "Platsbanken",
  arbetsformedlingen: "Platsbanken",
  indeed: "Indeed",
  glassdoor: "Glassdoor",
  jobbsafari: "Jobbsafari",
  academicwork: "Academic Work",
  "academic work": "Academic Work",
  referral: "Referral",
};

/** Turns "jobs.se.linkedin.com" into "linkedin.com". */
function siteOf(host: string): string {
  const parts = host.replace(/^www\./, "").split(".");
  return parts.length > 2 ? parts.slice(-2).join(".") : parts.join(".");
}

/** Groups links by site (LinkedIn, Platsbanken…) and free text by its wording, ignoring case. */
export function sourceGroup(source: string | null): { key: string; label: string } | null {
  const text = source?.trim();
  if (!text) return null;
  const href = sourceHref(text);
  const name = href ? siteOf(new URL(href).hostname) : text;
  const known = KNOWN_SOURCES[name.toLowerCase()] ?? KNOWN_SOURCES[name.toLowerCase().split(".")[0]];
  const label = known ?? name;
  return { key: label.toLowerCase(), label };
}

export function locationGroup(location: string | null): { key: string; label: string } | null {
  const text = location?.trim();
  return text ? { key: text.toLowerCase(), label: text } : null;
}

/** Remote, hybrid and on-site in a fixed order (only the ones used), then "Not given". */
export function byWorkMode(apps: InsightJobResponse[]): GroupRow[] {
  const rows = groupBy(apps, (job) => (job.workMode ? { key: job.workMode, label: WORK_MODE_LABELS[job.workMode] } : null), 10);
  const order = ["REMOTE", "HYBRID", "ON_SITE", ""] satisfies (string | (typeof WORK_MODES)[number])[];
  return rows.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
}

export type Bucket = { key: string; label: string; longLabel: string; count: number };

/**
 * Applications per week (for up to three months) or per month, ending today.
 * All time starts at the first applied date, and shows at most two years.
 */
export function overTime(apps: InsightJobResponse[], period: Period, today: string): { unit: "week" | "month"; buckets: Bucket[] } {
  const dated = apps.map((a) => a.appliedDate).filter((d): d is string => d !== null && d <= today);
  const end = parseDay(today);

  if (period === "30d" || period === "3m") {
    const start = parseDay(periodStart(period, today)!);
    // Weeks start on Monday.
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    const buckets: Bucket[] = [];
    for (const d = start; d <= end; d.setUTCDate(d.getUTCDate() + 7)) {
      const from = isoDate(d);
      const to = new Date(d);
      to.setUTCDate(to.getUTCDate() + 6);
      const until = isoDate(to);
      buckets.push({
        key: from,
        label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
        longLabel: `Week of ${d.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}`,
        count: dated.filter((day) => day >= from && day <= until).length,
      });
    }
    return { unit: "week", buckets };
  }

  const months = period === "12m" ? 12 : 24;
  const first = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - (months - 1), 1));
  if (period === "all") {
    const earliest = dated.reduce((min, d) => (d < min ? d : min), today);
    const e = parseDay(earliest);
    const firstUsed = new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth(), 1));
    // At least six months, so a new account still gets a readable chart.
    const sixBack = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 5, 1));
    const start = firstUsed < sixBack ? firstUsed : sixBack;
    if (start > first) first.setTime(start.getTime());
  }

  const buckets: Bucket[] = [];
  for (const d = first; d <= end; d.setUTCMonth(d.getUTCMonth() + 1)) {
    const month = isoDate(d).slice(0, 7);
    buckets.push({
      key: month,
      label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
      longLabel: d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }),
      count: dated.filter((day) => day.startsWith(month)).length,
    });
  }
  return { unit: "month", buckets };
}

/** Clean y-axis steps (0, 2, 4…) that reach at least the highest bar. */
export function axisTicks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / 3;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  // Whole applications only, so never a step below 1.
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rough)!);
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: top / step + 1 }, (_, i) => i * step);
}
