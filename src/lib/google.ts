import "server-only";

/**
 * Sign in with Google: the OpenID Connect authorization code flow, run by
 * Next.js (the browser never talks to the Spring backend). The backend then
 * verifies Google's ID token itself before signing the person in.
 *
 * Environment:
 *   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET  OAuth client from Google Cloud Console
 *   APP_URL      optional; the site's public URL, used for the redirect URI
 *                (defaults to the URL the request came in on)
 *   GOOGLE_ISSUER  optional; defaults to https://accounts.google.com
 */

const ISSUER = (process.env.GOOGLE_ISSUER ?? "https://accounts.google.com").replace(/\/$/, "");

/** The cookie that carries state, nonce and PKCE verifier from the redirect to the callback. */
export const OAUTH_COOKIE = "trackr_oauth";
export const OAUTH_COOKIE_PATH = "/auth/google";
/** How long the person has to finish signing in at Google. */
export const OAUTH_COOKIE_MAX_AGE = 10 * 60;

export type OAuthFlow = { state: string; nonce: string; verifier: string; from: "login" | "signup" };

export function googleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export const redirectUri = (requestOrigin: string) =>
  `${(process.env.APP_URL ?? requestOrigin).replace(/\/$/, "")}/auth/google/callback`;

type Discovery = { issuer: string; authorization_endpoint: string; token_endpoint: string };
let discovery: Promise<Discovery> | null = null;

/** Google's endpoints, from its OpenID Connect discovery document (fetched once). */
export function getDiscovery(): Promise<Discovery> {
  discovery ??= fetch(`${ISSUER}/.well-known/openid-configuration`, { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) throw new Error(`OIDC discovery failed: ${res.status}`);
      const doc = (await res.json()) as Discovery;
      if (doc.issuer.replace(/\/$/, "") !== ISSUER) throw new Error("OIDC discovery: unexpected issuer");
      return doc;
    })
    .catch((error: unknown) => {
      discovery = null; // try again next time
      throw error;
    });
  return discovery;
}

const base64Url = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64url");

/** A random, URL-safe string (32 bytes of entropy). */
export const randomToken = () => base64Url(crypto.getRandomValues(new Uint8Array(32)));

/** PKCE S256: base64url(SHA-256(verifier)). */
export async function codeChallenge(verifier: string) {
  return base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
}

export const encodeFlow = (flow: OAuthFlow) => Buffer.from(JSON.stringify(flow)).toString("base64url");

export function decodeFlow(value: string | undefined): OAuthFlow | null {
  if (!value) return null;
  try {
    const flow = JSON.parse(Buffer.from(value, "base64url").toString()) as Partial<OAuthFlow>;
    if (typeof flow.state !== "string" || typeof flow.nonce !== "string" || typeof flow.verifier !== "string") return null;
    return { state: flow.state, nonce: flow.nonce, verifier: flow.verifier, from: flow.from === "signup" ? "signup" : "login" };
  } catch {
    return null;
  }
}

/** Exchanges the authorization code (with the PKCE verifier) for Google's ID token. */
export async function exchangeCode(code: string, verifier: string, redirect: string): Promise<string | null> {
  const config = googleConfig();
  if (!config) return null;
  const { token_endpoint } = await getDiscovery();
  const response = await fetch(token_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirect,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code_verifier: verifier,
    }),
    cache: "no-store",
  });
  if (!response.ok) return null;
  const body = (await response.json().catch(() => null)) as { id_token?: unknown } | null;
  return typeof body?.id_token === "string" ? body.id_token : null;
}
