"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { googleErrorMessage } from "@/lib/googleErrors";

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden className="shrink-0">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72A5.41 5.41 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}

/** "Continue with Google": a full page load to /auth/google, which sends the browser on to Google. */
export function GoogleButton({ from }: { from: "login" | "signup" }) {
  const [redirecting, setRedirecting] = useState(false);

  // Coming back with the browser's Back button restores this page as it was; reset the label.
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => e.persisted && setRedirecting(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  return (
    <a
      href={`/auth/google?from=${from}`}
      onClick={() => setRedirecting(true)}
      aria-busy={redirecting || undefined}
      className={buttonClasses("secondary", "block", "gap-2.5")}
    >
      <GoogleLogo />
      {redirecting ? "Redirecting to Google…" : "Continue with Google"}
    </a>
  );
}

/** Why the last Google sign-in failed (?error= on /login or /signup), if it did. */
export function GoogleSignInError() {
  const message = googleErrorMessage(useSearchParams().get("error"));
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-[10px] border border-danger/20 bg-danger/5 px-3.5 py-3 text-sm font-medium text-danger"
    >
      {message}
    </p>
  );
}
