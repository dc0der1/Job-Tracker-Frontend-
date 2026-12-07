"use server";

import { redirect } from "next/navigation";
import { postJson, type LoginResponse } from "@/lib/api";
import { createSession } from "@/lib/session";
import { MESSAGES, validateEmail, validateNewPassword } from "@/lib/validation";

export type ForgotPasswordState = {
  /** The address the link was sent to (shown on the "check your email" screen). */
  sentTo?: string;
  emailError?: string;
  formError?: string;
};

export type ResetPasswordState = {
  passwordError?: string;
  formError?: string;
  /** The link can't be used any more: offer to ask for a new one. */
  linkInvalid?: boolean;
};

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

function genericFailure(result: { status: number; body?: Record<string, string> | null }) {
  if (result.status === 0) return MESSAGES.serverUnreachable;
  if (result.status === 429) return result.body?.["Too many requests"] ?? MESSAGES.tooManyRequests;
  return MESSAGES.serverError;
}

/**
 * Asks the backend to email a reset link. It answers the same whether or not
 * the address has an account, and so does this.
 */
export async function requestPasswordReset(_prev: ForgotPasswordState, formData: FormData): Promise<ForgotPasswordState> {
  const email = text(formData, "email").trim();
  const emailError = validateEmail(email);
  if (emailError) return { emailError };

  // The Turnstile widget adds this hidden field (absent when it isn't configured).
  const turnstileToken = text(formData, "turnstileToken") || undefined;
  const result = await postJson<null>("/api/user/password/forgot", { email, turnstileToken });
  if (result.ok) return { sentTo: email };

  if (result.status === 400 && result.body) {
    if (result.body.captcha) return { formError: result.body.captcha };
    if (result.body.email) return { emailError: result.body.email };
  }
  return { formError: genericFailure(result) };
}

/** Sets the new password with the link's token, then logs this browser in. */
export async function resetPassword(_prev: ResetPasswordState, formData: FormData): Promise<ResetPasswordState> {
  const token = text(formData, "token");
  const password = text(formData, "password");
  if (!token) return { formError: MESSAGES.resetLinkInvalid, linkInvalid: true };
  const passwordError = validateNewPassword(password);
  if (passwordError) return { passwordError };

  const result = await postJson<LoginResponse>("/api/user/password/reset", { token, password });
  if (!result.ok) {
    if (result.status === 400 && result.body) {
      if (result.body.reset || result.body.token) {
        return { formError: result.body.reset ?? result.body.token, linkInvalid: true };
      }
      if (result.body.password) return { passwordError: result.body.password };
    }
    return { formError: genericFailure(result) };
  }

  await createSession(result.data.token);
  redirect("/dashboard?password=changed");
}
