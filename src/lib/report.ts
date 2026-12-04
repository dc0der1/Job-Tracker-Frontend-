/** Helpers for the monthly report for Arbetsförmedlingen, shared by the browser and the server. */
import type { ReportApplicationResponse, ReportResponse } from "./api";
import { formatPlace, sourceHref } from "./jobs";

/** Arbetsförmedlingen's months follow Swedish time. */
const TIME_ZONE = "Europe/Stockholm";

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export const isMonth = (value: unknown): value is string => typeof value === "string" && MONTH_PATTERN.test(value);

/** The current month in Sweden, as "2026-12". */
export function currentMonth(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit" }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}`;
}

/** "2026-12", -1 -> "2026-11". */
export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + delta;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

/** The month the report is usually needed for: the one that just ended. */
export const lastMonth = (now = new Date()) => addMonths(currentMonth(now), -1);

/** The current month and the 12 before it, newest first. */
export function monthChoices(now = new Date()): string[] {
  const current = currentMonth(now);
  return Array.from({ length: 13 }, (_, i) => addMonths(current, -i));
}

/** "2026-10" -> "October 2026"; with short, "October". */
export function formatMonth(month: string, { short = false } = {}): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", {
    month: "long",
    ...(short ? {} : { year: "numeric" }),
    timeZone: "UTC",
  });
}

/** "2026-11-14" -> "14 November 2026". */
export function formatLongDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Where the job was found, short enough for a list: a link becomes its site's name. */
export function shortSource(source: string | null): string {
  if (!source) return "";
  const href = sourceHref(source);
  return href ? new URL(href).hostname.replace(/^www\./, "") : source.trim();
}

/** One line per application, ready to paste into the activity report. */
export function applicationLine(app: ReportApplicationResponse): string {
  const place = formatPlace(app.location, app.workMode);
  const source = shortSource(app.source);
  return [
    `${app.appliedDate} – ${app.position}, ${app.company}${place ? `, ${place}` : ""}`,
    source ? `via ${source}` : null,
  ]
    .filter(Boolean)
    .join(" – ");
}

export const allApplicationLines = (report: ReportResponse) => report.applications.map(applicationLine).join("\n");

export const REPORT_COLUMNS = ["Date", "Employer", "Job title", "Location", "Work mode", "Source", "Board"] as const;

export function reportRow(app: ReportApplicationResponse): string[] {
  const workMode = formatPlace(null, app.workMode);
  return [app.appliedDate, app.company, app.position, app.location ?? "", workMode, app.source ?? "", app.board];
}

/**
 * Semicolon-separated, which is what Excel expects in Sweden, with a byte order
 * mark so å, ä and ö show correctly. Cells that a spreadsheet would run as a
 * formula are prefixed with ' so they stay plain text.
 */
export function reportCsv(report: ReportResponse): string {
  const cell = (value: string) => {
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return /[;"\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const lines = [REPORT_COLUMNS, ...report.applications.map(reportRow)].map((row) => row.map(cell).join(";"));
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

export const reportFileName = (month: string, extension: "csv" | "pdf") => `trackr-applications-${month}.${extension}`;
