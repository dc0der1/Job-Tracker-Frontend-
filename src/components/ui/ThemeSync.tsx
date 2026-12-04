"use client";

import { useLayoutEffect } from "react";
import { THEME_STORAGE_KEY, applyTheme, resolveTheme } from "@/lib/theme";

/**
 * Re-applies the saved theme once React has taken over the page.
 *
 * The inline script in <head> sets the "dark" class before the first paint,
 * but if React has to rebuild the document while hydrating (for example
 * because the host added markup of its own, like Netlify's badge script after
 * </html>), it resets <html>'s classes to what the server rendered, and dark
 * mode is lost. This runs after that and before the browser paints, so the
 * user's choice always wins.
 */
export function ThemeSync() {
  useLayoutEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      // Storage blocked: fall back to the OS preference.
    }
    applyTheme(resolveTheme(saved));
  }, []);
  return null;
}
