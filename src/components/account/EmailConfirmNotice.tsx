"use client";

import { useState, useTransition } from "react";
import { resendConfirmation } from "@/actions/email";
import { Button } from "@/components/ui/Button";

/** Across the dashboard until the user clicks the link in the "confirm your email" email. */
export function EmailConfirmNotice({ email }: { email: string }) {
  const [pending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resend() {
    setError(null);
    startTransition(async () => {
      const result = await resendConfirmation();
      if (result.ok) setSent(true);
      else setError(result.error);
    });
  }

  return (
    <section
      aria-labelledby="confirm-email"
      className="mb-6 flex flex-col gap-3 rounded-[20px] border border-accent bg-accent-soft/50 p-5 md:flex-row md:items-center md:justify-between"
    >
      <div className="flex max-w-3xl flex-col gap-1">
        <h2 id="confirm-email" className="text-base font-bold text-ink">
          Confirm your email
        </h2>
        <p className="text-sm leading-relaxed text-ink/80">
          We sent a link to <span className="font-semibold text-ink">{email}</span>. Click it so we can send you
          reminders and help you get back in if you forget your password.
        </p>
        {sent && (
          <p role="status" className="text-sm font-medium text-ink">
            A new link is on its way. It can take a minute or two, so check your spam folder too.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}
      </div>
      {!sent && (
        <Button
          variant="secondary"
          size="sm"
          className="shrink-0 self-start md:self-auto"
          onClick={resend}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Sending…" : "Send a new link"}
        </Button>
      )}
    </section>
  );
}
