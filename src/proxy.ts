import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, isTokenUsable } from "@/lib/token";

const AUTH_PAGES = ["/login", "/signup"];

/**
 * - Visits to Cloud Run's own address (*.run.app) go to the site's real
 *   address (APP_URL), so everyone uses one domain and one set of cookies.
 * - /dashboard needs a session; without one the user is sent to /login.
 * - /login and /signup are skipped when the user already has a session.
 *
 * This only checks that a non-expired token is present. The backend verifies
 * the token's signature on every API call, so it stays the source of truth.
 */
export function proxy(request: NextRequest) {
  const moved = toSiteAddress(request);
  if (moved) return NextResponse.redirect(moved, 308);

  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/dashboard") && !AUTH_PAGES.includes(pathname)) return NextResponse.next();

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

/** The same page on APP_URL, when the request came in on a *.run.app address. */
function toSiteAddress(request: NextRequest): URL | null {
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(":")[0];
  if (!host.endsWith(".run.app") || !process.env.APP_URL) return null;
  const site = new URL(process.env.APP_URL);
  if (site.hostname === host) return null;
  return new URL(request.nextUrl.pathname + request.nextUrl.search, site);
}

export const config = {
  // Every page, but not the build's static files and images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
