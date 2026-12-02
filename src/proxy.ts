import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, isTokenUsable } from "@/lib/token";

const AUTH_PAGES = ["/login", "/signup"];

/**
 * Route guard:
 * - /dashboard needs a session; without one the user is sent to /login.
 * - /login and /signup are skipped when the user already has a session.
 *
 * This only checks that a non-expired token is present. The backend verifies
 * the token's signature on every API call, so it stays the source of truth.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const signedIn = isTokenUsable(token);

  if (pathname.startsWith("/dashboard") && !signedIn) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    if (token) response.cookies.delete(SESSION_COOKIE); // expired or malformed
    return response;
  }

  if (AUTH_PAGES.includes(pathname) && signedIn) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/signup"],
};
