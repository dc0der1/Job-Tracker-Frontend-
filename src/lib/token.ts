export const SESSION_COOKIE = "trackr_session";

/**
 * Reads the `exp` claim of a JWT without verifying the signature. Only used for
 * routing decisions (is the session obviously expired?). The backend verifies
 * the signature on every API request, so this is never a security check.
 */
export function getTokenExpiry(token: string): Date | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const { exp } = JSON.parse(json) as { exp?: unknown };
    return typeof exp === "number" ? new Date(exp * 1000) : null;
  } catch {
    return null;
  }
}

export function isTokenUsable(token: string | undefined): boolean {
  if (!token) return false;
  const expiry = getTokenExpiry(token);
  return expiry !== null && expiry.getTime() > Date.now();
}
