import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { apiRequest, postJson, type KanbanResponse } from "@/lib/api";
import { FIRST_BOARD } from "@/lib/board";
import { OAUTH_COOKIE, OAUTH_COOKIE_PATH, decodeFlow, exchangeCode, redirectUri } from "@/lib/google";
import { GOOGLE_ERRORS, type GoogleErrorCode } from "@/lib/googleErrors";
import { createSession } from "@/lib/session";

type GoogleLoginResponse = { token: string; userId: string; newUser: boolean };

const sameString = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * Google redirects here after the person signs in (or cancels). Checks the
 * state, exchanges the code for Google's ID token, and lets the backend verify
 * it and sign the person in. Then it's the same as a normal login.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const cookieStore = await cookies();
  const flow = decodeFlow(cookieStore.get(OAUTH_COOKIE)?.value);
  // One use only.
  cookieStore.delete({ name: OAUTH_COOKIE, path: OAUTH_COOKIE_PATH });

  function back(code: GoogleErrorCode): never {
    redirect(`/${flow?.from ?? "login"}?error=${code}`);
  }

  if (params.get("error")) back(params.get("error") === "access_denied" ? "google_cancelled" : "google_failed");

  const state = params.get("state");
  const code = params.get("code");
  // No cookie (expired, or started in another browser) or a state that isn't ours.
  if (!flow || !state || !sameString(state, flow.state)) back("google_expired");
  if (!code) back("google_failed");

  let idToken: string | null = null;
  try {
    idToken = await exchangeCode(code, flow.verifier, redirectUri(request.nextUrl.origin));
  } catch {
    back("google_unreachable");
  }
  if (!idToken) back("google_failed");

  const result = await postJson<GoogleLoginResponse>("/api/user/google", { idToken, nonce: flow.nonce });
  if (!result.ok) {
    if (result.status === 0) back("google_unreachable");
    back(result.body?.["Invalid login"] === GOOGLE_ERRORS.google_unverified ? "google_unverified" : "google_failed");
  }
  const { token, newUser } = result.data;
  await createSession(token);

  if (!newUser) redirect("/dashboard");

  // A new account starts with one board, like signing up with a password.
  const board = await apiRequest<KanbanResponse>("POST", "/api/kanban/create", { token, body: FIRST_BOARD });
  redirect(board.ok ? `/dashboard/${board.data.kanbanId}` : "/dashboard");
}
