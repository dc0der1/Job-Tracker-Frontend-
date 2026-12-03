import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import {
  OAUTH_COOKIE,
  OAUTH_COOKIE_MAX_AGE,
  OAUTH_COOKIE_PATH,
  codeChallenge,
  encodeFlow,
  getDiscovery,
  googleConfig,
  randomToken,
  redirectUri,
} from "@/lib/google";
import type { GoogleErrorCode } from "@/lib/googleErrors";

/**
 * Starts "Continue with Google": sends the browser to Google's sign-in page.
 * state (against CSRF), nonce (ties the ID token to this sign-in) and the PKCE
 * verifier are kept in a short-lived httpOnly cookie for the callback.
 */
export async function GET(request: NextRequest) {
  const from = request.nextUrl.searchParams.get("from") === "signup" ? "signup" : "login";
  const fail = (code: GoogleErrorCode) => NextResponse.redirect(new URL(`/${from}?error=${code}`, request.url));

  const config = googleConfig();
  if (!config) return fail("google_not_configured");

  let authorizationEndpoint: string;
  try {
    authorizationEndpoint = (await getDiscovery()).authorization_endpoint;
  } catch {
    return fail("google_unreachable");
  }

  const flow = { state: randomToken(), nonce: randomToken(), verifier: randomToken(), from } as const;
  (await cookies()).set(OAUTH_COOKIE, encodeFlow(flow), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Lax, so the cookie comes along when Google redirects back (a top-level GET).
    sameSite: "lax",
    path: OAUTH_COOKIE_PATH,
    maxAge: OAUTH_COOKIE_MAX_AGE,
  });

  const url = new URL(authorizationEndpoint);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    response_type: "code",
    scope: "openid email profile",
    redirect_uri: redirectUri(request.nextUrl.origin),
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: await codeChallenge(flow.verifier),
    code_challenge_method: "S256",
    // Let people pick which Google account to use.
    prompt: "select_account",
  }).toString();
  return NextResponse.redirect(url);
}
