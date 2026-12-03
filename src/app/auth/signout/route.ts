import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/token";

/**
 * Clears a session the backend no longer accepts and sends the user to /login.
 * Server components can't delete cookies, so they redirect here instead.
 * (Without clearing it, /login would bounce a still-unexpired token back to
 * /dashboard in a loop.)
 */
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/login", request.url));
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
