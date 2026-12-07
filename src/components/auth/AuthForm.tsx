"use client";

import { LEGAL_PAGES_READY } from "@/lib/legal";
import Link from "next/link";
import { Suspense, startTransition, useActionState, useState, type ChangeEvent, type SubmitEvent } from "react";
import { login, register, type AuthFormState } from "@/actions/auth";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { GoogleButton, GoogleSignInError } from "./GoogleSignIn";
import { Turnstile } from "./Turnstile";
import {
  hasErrors,
  validateLogin,
  validateRegister,
  type FieldErrors,
  type RegisterFields,
} from "@/lib/validation";

export type AuthMode = "signup" | "login";

// Register fields are a superset of login fields, so one shape covers both forms.
type Fields = RegisterFields;
type Errors = FieldErrors<Fields>;

const copy = {
  signup: {
    heading: "Create your account",
    subheading: "Start tracking your applications in under a minute.",
    submit: "Create account",
    pending: "Creating account…",
    switchPrompt: "Already have an account?",
    switchLabel: "Log in",
    switchHref: "/login",
  },
  login: {
    heading: "Welcome back",
    subheading: "Log in to pick up where you left off.",
    submit: "Log in",
    pending: "Logging in…",
    switchPrompt: "Don’t have an account?",
    switchLabel: "Sign up",
    switchHref: "/signup",
  },
} as const;

const initialState: AuthFormState<Fields> = {};

function Tabs({ mode }: { mode: AuthMode }) {
  const tabs = [
    { mode: "signup" as const, label: "Sign up", href: "/signup" },
    { mode: "login" as const, label: "Log in", href: "/login" },
  ];
  return (
    <nav aria-label="Authentication" className="flex w-full gap-1 rounded-xl bg-subtle p-1">
      {tabs.map((tab) => {
        const active = tab.mode === mode;
        return (
          <Link
            key={tab.mode}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`flex-1 rounded-[9px] py-2.25 text-center text-sm font-semibold transition-colors ${
              active ? "bg-surface text-ink shadow-[0px_1px_3px_0px_rgba(0,0,0,0.06)]" : "text-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const text = copy[mode];
  const action = mode === "signup" ? register : login;
  const [state, formAction, pending] = useActionState(
    action as (prev: AuthFormState<Fields>, formData: FormData) => Promise<AuthFormState<Fields>>,
    initialState,
  );

  const [fields, setFields] = useState<Fields>({ username: "", email: "", password: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | undefined>();

  // When the server action answers, show its errors (adjusting state during
  // render instead of in an effect, as React recommends).
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    setErrors(state.errors ?? {});
    setFormError(state.formError);
  }

  const update = (key: keyof Fields) => (e: ChangeEvent<HTMLInputElement>) => {
    setFields((prev) => ({ ...prev, [key]: e.target.value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    if (formError) setFormError(undefined);
  };

  // Validate in the browser first for instant feedback; only valid forms reach
  // the server action (which validates again before calling the backend).
  // Submitting via startTransition (not the form's `action` prop) keeps React
  // from resetting the form, so the typed values survive a failed attempt.
  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const clientErrors =
      mode === "signup"
        ? validateRegister({ ...fields, username: fields.username.trim(), email: fields.email.trim() })
        : validateLogin({ email: fields.email.trim(), password: fields.password });
    if (hasErrors(clientErrors)) {
      setErrors(clientErrors);
      setFormError(undefined);
      return;
    }
    const formData = new FormData(e.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <div className="flex w-full max-w-100 flex-col gap-5">
      <Tabs mode={mode} />

      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-[-0.6px] text-ink">{text.heading}</h1>
        <p className="text-[15px] text-muted">{text.subheading}</p>
      </div>

      {/* Reads ?error= from the URL, which (with Cache Components) needs <Suspense>. */}
      {!formError && (
        <Suspense>
          <GoogleSignInError />
        </Suspense>
      )}

      {formError && (
        <p
          role="alert"
          className="rounded-[10px] border border-danger/20 bg-danger/5 px-3.5 py-3 text-sm font-medium text-danger"
        >
          {formError}
        </p>
      )}

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        {mode === "signup" && (
          <Input
            label="Username"
            name="username"
            autoComplete="username"
            placeholder="alexandersson"
            value={fields.username}
            onChange={update("username")}
            error={errors.username}
          />
        )}
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="alex@student.se"
          value={fields.email}
          onChange={update("email")}
          error={errors.email}
        />
        <PasswordInput
          label="Password"
          name="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
          value={fields.password}
          onChange={update("password")}
          error={errors.password}
        />
        {mode === "signup" && !errors.password && (
          <p className="-mt-3 text-[13px] text-muted">
            Use upper & lowercase letters, a number and a symbol (#?!@$%^&*-).
          </p>
        )}
        {mode === "login" && (
          <Link
            href="/forgot-password"
            className="-mt-3 self-end text-[13px] font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            Forgot password?
          </Link>
        )}
        {/* Each answer from the server spends the token, so a new one is fetched. */}
        {mode === "signup" && <Turnstile resetKey={state} />}
        <Button type="submit" size="block" disabled={pending} aria-busy={pending}>
          {pending ? text.pending : text.submit}
        </Button>
      </form>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[13px] text-muted">or</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <GoogleButton from={mode} />

      {mode === "signup" && LEGAL_PAGES_READY && (
        <p className="-mt-1 text-center text-[13px] leading-relaxed text-muted">
          By signing up, you agree to the{" "}
          <Link href="/terms" className="font-medium text-ink underline-offset-2 hover:underline">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="font-medium text-ink underline-offset-2 hover:underline">
            Privacy policy
          </Link>
          .
        </p>
      )}

      <p className="text-center text-sm text-muted">
        {text.switchPrompt}{" "}
        <Link href={text.switchHref} className="font-semibold text-accent hover:underline">
          {text.switchLabel}
        </Link>
      </p>
    </div>
  );
}
