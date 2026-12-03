/** Why a Google sign-in didn't work, as passed back to /login or /signup in ?error=. Client-safe. */
export const GOOGLE_ERRORS = {
  google_cancelled: "Google sign-in was cancelled.",
  google_expired: "Your Google sign-in took too long or was started in another tab. Please try again.",
  google_failed: "We couldn’t sign you in with Google. Please try again.",
  // Same wording as GoogleAuthService.EMAIL_NOT_VERIFIED in the backend.
  google_unverified: "Your Google email address isn’t verified, so it can’t be used to sign in.",
  google_not_configured: "Google sign-in isn’t set up on this server yet.",
  google_unreachable: "We couldn’t reach the server. Please check your connection and try again.",
} as const;

export type GoogleErrorCode = keyof typeof GOOGLE_ERRORS;

export const googleErrorMessage = (code: string | null): string | null =>
  code && code in GOOGLE_ERRORS ? GOOGLE_ERRORS[code as GoogleErrorCode] : null;
