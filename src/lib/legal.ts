/**
 * Who runs Trackr, as shown on the Privacy and Terms pages. Swedish law asks a
 * paid web service to say who the seller is and how to reach them.
 */
export const OPERATOR = {
  /** The person (or business) responsible for Trackr and the data in it. */
  name: "[Your full name]",
  /** City and country. */
  location: "[City], Sweden",
} as const;

/**
 * The Privacy and Terms pages (and links to them) only show once the details
 * above are filled in; until then they answer "not found".
 */
export const LEGAL_PAGES_READY = !OPERATOR.name.startsWith("[") && !OPERATOR.location.startsWith("[");

/** When the Privacy and Terms pages last changed. Update it with every change to them. */
export const LEGAL_UPDATED = "7 December 2026";
