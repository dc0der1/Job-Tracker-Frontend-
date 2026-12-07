"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type SubmitEvent } from "react";
import { resetPassword, type ResetPasswordState } from "@/actions/password";
import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { MESSAGES, validateNewPassword } from "@/lib/validation";

/** The page the reset email links to: choose a new password. */
export function ResetPasswordForm({ token }: { token: string | null }) {
  const [state, formAction, pending] = useActionState(
    resetPassword,
    token ? {} : ({ formError: MESSAGES.resetLinkInvalid, linkInvalid: true } satisfies ResetPasswordState),
  );
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>(state.formError);
  const [linkInvalid, setLinkInvalid] = useState(Boolean(state.linkInvalid));

  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    setPasswordError(state.passwordError);
    setFormError(state.formError);
    setLinkInvalid(Boolean(state.linkInvalid));
  }

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const error = validateNewPassword(password);
    if (error) {
      setPasswordError(error);
      setFormError(undefined);
      return;
    }
    const formData = new FormData(e.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <div className="flex w-full max-w-100 flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-[-0.6px] text-ink">Choose a new password</h1>
        <p className="text-[15px] leading-relaxed text-muted">
          You’ll be logged in here, and logged out everywhere else.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="flex flex-col gap-1 rounded-[10px] border border-danger/20 bg-danger/5 px-3.5 py-3 text-sm font-medium text-danger"
        >
          <p>{formError}</p>
          {linkInvalid && (
            <Link href="/forgot-password" className="font-semibold text-accent hover:underline">
              Send me a new link
            </Link>
          )}
        </div>
      )}

      {!linkInvalid && (
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
          <input type="hidden" name="token" value={token ?? ""} />
          <PasswordInput
            label="New password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setPasswordError(undefined);
              setFormError(undefined);
            }}
            error={passwordError}
          />
          {!passwordError && (
            <p className="-mt-3 text-[13px] text-muted">
              Use upper & lowercase letters, a number and a symbol (#?!@$%^&*-).
            </p>
          )}
          <Button type="submit" size="block" disabled={pending} aria-busy={pending}>
            {pending ? "Saving…" : "Save new password"}
          </Button>
        </form>
      )}

      <p className="text-center text-sm text-muted">
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
