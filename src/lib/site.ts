import type { Metadata } from "next";

/**
 * The public site's identity, for metadata, the sitemap and structured data.
 * The address is fixed (not APP_URL) because these are rendered at build time,
 * when the runtime environment isn't there.
 */
export const SITE_URL = "https://jobtrackstar.com";
export const SITE_NAME = "Trackr";

/** The one-line pitch: used as the home page's description, in link previews and structured data. */
export const SITE_DESCRIPTION =
  "Free job application tracker for students and job seekers. Track every job and internship application on a Kanban board, get follow-up reminders and keep your CVs and cover letters in one place.";

/**
 * Link-preview fields shared by every page. A page that sets its own
 * `openGraph` replaces this whole object, so spread it in: { ...OPEN_GRAPH, url }.
 */
export const OPEN_GRAPH = {
  type: "website",
  siteName: SITE_NAME,
  locale: "en_US",
  title: "Trackr – Track every job application, without the spreadsheet",
  description: SITE_DESCRIPTION,
} satisfies Metadata["openGraph"];
