/** Job helpers shared by the browser and the server (no server-only imports). */

/** Mirrors the backend's ContactType enum. */
export const CONTACT_TYPES = ["EMAIL", "PHONE", "IN_PERSON", "LINKEDIN", "OTHER"] as const;
export type ContactType = (typeof CONTACT_TYPES)[number];

export const CONTACT_TYPE_LABELS: Record<ContactType, string> = {
  EMAIL: "Email",
  PHONE: "Phone",
  IN_PERSON: "In person",
  LINKEDIN: "LinkedIn",
  OTHER: "Other",
};

/** Mirrors the backend's WorkMode enum. */
export const WORK_MODES = ["ON_SITE", "REMOTE", "HYBRID"] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  ON_SITE: "On-site",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
};

/** What being in a column means for an application; set per column, used by Insights. */
export const STAGES = ["SAVED", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABELS: Record<Stage, string> = {
  SAVED: "Not applied yet",
  APPLIED: "Applied",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  REJECTED: "Rejected",
};

/** "Stockholm (Hybrid)", "Remote", "Stockholm", or "" when neither is set. */
export function formatPlace(location: string | null, workMode: WorkMode | null): string {
  const mode = workMode ? WORK_MODE_LABELS[workMode] : "";
  if (location && mode) return `${location} (${mode})`;
  return location || mode;
}

/** Badge colors for the company's initial; each company always gets the same one. */
const BADGE_COLORS = ["#1db954", "#e4572e", "#0a54c2", "#1f2a44", "#c48a00", "#0a7cff", "#7c4dff", "#00897b", "#d81b60"];

export function badgeColor(company: string): string {
  let hash = 0;
  for (const char of company.trim().toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return BADGE_COLORS[Math.abs(hash) % BADGE_COLORS.length];
}

/** "2026-11-12" -> "12 Nov" (the year is added when it isn't the current one). */
export function formatAppliedDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(y === new Date().getFullYear() ? {} : { year: "numeric" }),
  });
}

/** The follow-up date suggested for a new application: a week after applying. */
export const FOLLOW_UP_AFTER_DAYS = 7;

/** "2026-12-03" + 7 -> "2026-12-10" ("" stays ""). */
export function addDays(iso: string, days: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** Today's date as YYYY-MM-DD in the user's own time zone. */
export function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Turns a source into a link only when it is an http(s) URL. */
export function sourceHref(source: string): string | null {
  try {
    const url = new URL(source.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}
