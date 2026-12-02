"use server";

import { redirect } from "next/navigation";
import { postJson, type LoginResponse, type UserResponse } from "@/lib/api";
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

function genericFailure(result: { status: number }) {
  return result.status === 0 ? MESSAGES.serverUnreachable : MESSAGES.serverError;
}

/** Logs in against the backend and stores the JWT. Returns an error message on failure. */
async function signIn(fields: LoginFields): Promise<string | null> {
  const result = await postJson<LoginResponse>("/api/user/login", fields);
  if (result.ok && result.data?.token) {
    await createSession(result.data.token);
    return null;
  }
  if (!result.ok && result.status === 400) {
    // Backend body: { "Invalid login": "Invalid email or password" }
    return result.body?.["Invalid login"] ?? MESSAGES.invalidLogin;
  }
  return genericFailure(result);
}

export async function login(
  _prev: AuthFormState<LoginFields>,
  formData: FormData,
): Promise<AuthFormState<LoginFields>> {
  const fields: LoginFields = { email: text(formData, "email").trim(), password: text(formData, "password") };

  const errors = validateLogin(fields);
  if (hasErrors(errors)) return { errors };

  const failure = await signIn(fields);
  if (failure) return { formError: failure };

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

  const result = await postJson<UserResponse>("/api/user/register", fields);

  if (!result.ok) {
    if (result.status === 400 && result.body) {
      // Duplicate email: { "Already exists": "This email is already taken!" }
      if (result.body["Already exists"]) return { errors: { email: result.body["Already exists"] } };
      // Bean validation: { "username": "...", "email": "...", "password": "..." }
      const { username, email, password } = result.body;
      if (username || email || password) return { errors: { username, email, password } };
    }
    return { formError: genericFailure(result) };
  }

  // The register endpoint doesn't return a token, so sign the new user in
  // straight away and take them to their dashboard.
  const failure = await signIn({ email: fields.email, password: fields.password });
  if (failure) {
    return { formError: "Your account was created, but we couldn’t log you in automatically. Please log in." };
  }

  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
