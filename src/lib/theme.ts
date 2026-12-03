/** localStorage key holding the user's choice: "light" or "dark". */
export const THEME_STORAGE_KEY = "trackr-theme";

export type Theme = "light" | "dark";

/** The saved choice, or the OS preference when nothing has been saved yet. */
export function resolveTheme(saved: string | null): Theme {
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

/**
 * Runs in <head> before the page paints, so a dark-mode user never sees a
 * flash of the light theme. Kept tiny and dependency-free on purpose; it
 * mirrors resolveTheme + applyTheme above.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;
