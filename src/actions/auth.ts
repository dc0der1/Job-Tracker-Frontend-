"use server";

import { redirect } from "next/navigation";
import { apiRequest, postJson, type KanbanResponse, type LoginResponse, type UserResponse } from "@/lib/api";
import { FIRST_BOARD } from "@/lib/board";
import { createSession, deleteSession } from "@/lib/session";
import {
  MESSAGES,
  hasErrors,
  validateLogin,
  validateRegister,
  type FieldErrors,
  type LoginFields,
  type RegisterFields,
} from "@/lib/validation";

export type AuthFormState<T> = {
  /** Per-field messages shown under the inputs. */
  errors?: FieldErrors<T>;
  /** A message for the whole form, e.g. "Invalid email or password". */
  formError?: string;
};

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

function genericFailure(result: { status: number; body?: Record<string, string> | null }) {
  if (result.status === 0) return MESSAGES.serverUnreachable;
  // Rate limited: { "Too many requests": "… try again in 12 minutes." }
  if (result.status === 429) return result.body?.["Too many requests"] ?? MESSAGES.tooManyRequests;
  return MESSAGES.serverError;
}

/** Logs in against the backend and stores the JWT. Returns the token, or an error message on failure. */
async function signIn(fields: LoginFields): Promise<{ token: string } | { error: string }> {
  const result = await postJson<LoginResponse>("/api/user/login", fields);
  if (result.ok && result.data?.token) {
    await createSession(result.data.token);
    return { token: result.data.token };
  }
  if (!result.ok && result.status === 400) {
    // Backend body: { "Invalid login": "Invalid email or password" }
    return { error: result.body?.["Invalid login"] ?? MESSAGES.invalidLogin };
  }
  return { error: genericFailure(result) };
}

export async function login(
  _prev: AuthFormState<LoginFields>,
  formData: FormData,
): Promise<AuthFormState<LoginFields>> {
  const fields: LoginFields = { email: text(formData, "email").trim(), password: text(formData, "password") };

  const errors = validateLogin(fields);
  if (hasErrors(errors)) return { errors };

  const signedIn = await signIn(fields);
  if ("error" in signedIn) return { formError: signedIn.error };

  redirect("/dashboard");
}

export async function register(
  _prev: AuthFormState<RegisterFields>,
  formData: FormData,
): Promise<AuthFormState<RegisterFields>> {
  const fields: RegisterFields = {
    username: text(formData, "username").trim(),
    email: text(formData, "email").trim(),
    password: text(formData, "password"),
  };

  const errors = validateRegister(fields);
  if (hasErrors(errors)) return { errors };

  // The Turnstile widget adds this hidden field (absent when it isn't configured).
  const turnstileToken = text(formData, "turnstileToken") || undefined;
  const result = await postJson<UserResponse>("/api/user/register", { ...fields, turnstileToken });

  if (!result.ok) {
    if (result.status === 400 && result.body) {
      // Duplicate email: { "Already exists": "This email is already taken!" }
      if (result.body["Already exists"]) return { errors: { email: result.body["Already exists"] } };
      // Human check missing or failed: { "captcha": "..." }
      if (result.body.captcha) return { formError: result.body.captcha };
      // Bean validation: { "username": "...", "email": "...", "password": "..." }
      const { username, email, password } = result.body;
      if (username || email || password) return { errors: { username, email, password } };
    }
    return { formError: genericFailure(result) };
  }

  // The register endpoint doesn't return a token, so sign the new user in
  // straight away.
  const signedIn = await signIn({ email: fields.email, password: fields.password });
  if ("error" in signedIn) {
    return { formError: "Your account was created, but we couldn’t log you in automatically. Please log in." };
  }

  // Every new account starts with one board (with the default columns) and
  // lands on it. Doing this once at sign-up, rather than whenever the user has
  // no boards, means a user who deletes all their boards doesn't get one back.
  // If it fails, the boards page lets them create one themselves.
  const board = await apiRequest<KanbanResponse>("POST", "/api/kanban/create", {
    token: signedIn.token,
    body: FIRST_BOARD,
  });
  redirect(board.ok ? `/dashboard/${board.data.kanbanId}` : "/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
