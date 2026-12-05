"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setReminderEmails } from "@/actions/account";

/** The switch for follow-up and deadline reminder emails. */
export function ReminderSwitch({ on, email }: { on: boolean; email: string }) {
  const [optimisticOn, setOptimisticOn] = useOptimistic(on);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle() {
    const next = !optimisticOn;
    setError(null);
    startTransition(async () => {
      setOptimisticOn(next);
      const result = await setReminderEmails(next);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <p id="reminders-label" className="text-sm text-ink">
          {optimisticOn ? (
            <>
              On. Sent to <span className="font-semibold">{email}</span> at about 8:00 on days something is due.
            </>
          ) : (
            "Off. You won’t get reminder emails."
          )}
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={optimisticOn}
          aria-labelledby="reminders-heading"
          aria-describedby="reminders-label"
          onClick={toggle}
          disabled={pending}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60 ${
            optimisticOn ? "bg-accent" : "bg-subtle ring-1 ring-border"
          }`}
        >
          <span
            aria-hidden
            className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${
              optimisticOn ? "translate-x-5.5" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>
      {error && (
        <p role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
