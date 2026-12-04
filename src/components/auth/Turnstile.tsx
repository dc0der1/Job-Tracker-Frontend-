"use client";

import { useEffect, useRef } from "react";

/**
 * Cloudflare Turnstile, the "are you human" check on the sign-up form. It adds
 * a hidden `turnstileToken` field to the surrounding form, which the backend
 * checks with Cloudflare. Without NEXT_PUBLIC_TURNSTILE_SITE_KEY (local
 * development) nothing is shown and the backend, without its secret key, doesn't
 * ask for a token either.
 */

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptLoading: Promise<TurnstileApi> | undefined;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptLoading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile missing")));
    script.onerror = () => {
      scriptLoading = undefined; // allow a retry on the next mount
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(script);
  });
  return scriptLoading;
}

export const turnstileEnabled = Boolean(SITE_KEY);

/**
 * @param resetKey change it to get a fresh token, e.g. after a failed submit
 *   (a token can only be checked once).
 */
export function Turnstile({ resetKey }: { resetKey?: unknown }) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!SITE_KEY || !container.current) return;
    const element = container.current;
    let cancelled = false;
    loadTurnstile()
      .then((turnstile) => {
        if (cancelled) return;
        widgetId.current = turnstile.render(element, {
          sitekey: SITE_KEY,
          "response-field-name": "turnstileToken",
          theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
          size: "flexible",
          action: "signup",
        });
      })
      .catch(() => {
        // Without the widget the backend answers "Please complete the check…",
        // which tells the user something is off; nothing more to do here.
      });
    return () => {
      cancelled = true;
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, []);

  // A fresh token after every failed attempt.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (widgetId.current) window.turnstile?.reset(widgetId.current);
  }, [resetKey]);

  if (!SITE_KEY) return null;
  return <div ref={container} className="min-h-16.25" />;
}
