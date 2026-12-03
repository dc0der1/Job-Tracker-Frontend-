import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, getTokenExpiry } from "./token";

/** Stores the backend JWT in an httpOnly cookie so client-side JS can't read it. */
export async function createSession(token: string) {
  const expiresAt = getTokenExpiry(token);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Match the JWT's own expiry; fall back to the backend default of 24h.
    expires: expiresAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
}

/** The JWT for the current request, if the user is signed in. */
export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
