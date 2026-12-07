"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type SubmitEvent } from "react";
import { requestPasswordReset, type ForgotPasswordState } from "@/actions/password";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { validateEmail } from "@/lib/validation";
import { Turnstile } from "./Turnstile";

const initialState: ForgotPasswordState = {};

/** "Forgot password?": asks for the email, then says to check the inbox. */
export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialState);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [sentTo, setSentTo] = useState<string | undefined>();

  // Show the server action's answer (adjusting state during render, as React recommends).
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    setEmailError(state.emailError);
    setFormError(state.formError);
    setSentTo(state.sentTo);
  }

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const error = validateEmail(email.trim());
    if (error) {
      setEmailError(error);
      setFormError(undefined);
      return;
    }
    const formData = new FormData(e.currentTarget);
    startTransition(() => formAction(formData));
  }

  if (sentTo) {
    return (
      <div className="flex w-full max-w-100 flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-[-0.6px] text-ink">Check your email</h1>
          <p className="text-[15px] leading-relaxed text-muted">
            If there’s a Trackr account for <span className="font-semibold text-ink">{sentTo}</span>, we’ve sent it a
            link to choose a new password. The link works for 30 minutes.
          </p>
        </div>
        <p className="text-sm leading-relaxed text-muted">
          Nothing after a few minutes? Check your spam folder, make sure the address is the one you signed up with, or{" "}
          <button
            type="button"
            onClick={() => setSentTo(undefined)}
            className="font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            try again
          </button>
          .
        </p>
        <BackToLogin />
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-100 flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-[-0.6px] text-ink">Reset your password</h1>
        <p className="text-[15px] leading-relaxed text-muted">
          Enter the email you signed up with, and we’ll send you a link to choose a new password.
        </p>
      </div>

      {formError && (
        <p
          role="alert"
          className="rounded-[10px] border border-danger/20 bg-danger/5 px-3.5 py-3 text-sm font-medium text-danger"
        >
          {formError}
        </p>
      )}

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="alex@student.se"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setEmailError(undefined);
            setFormError(undefined);
          }}
          error={emailError}
        />
        {/* Each answer from the server spends the token, so a new one is fetched. */}
        <Turnstile resetKey={state} />
        <Button type="submit" size="block" disabled={pending} aria-busy={pending}>
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>

      <BackToLogin />
    </div>
  );
}

function BackToLogin() {
  return (
    <p className="text-center text-sm text-muted">
      Remembered it?{" "}
      <Link href="/login" className="font-semibold text-accent hover:underline">
        Back to log in
      </Link>
    </p>
  );
}
