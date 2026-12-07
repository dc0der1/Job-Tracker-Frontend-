"use client";

import { useEffect, useRef, useState } from "react";
import { confirmEmail } from "@/actions/email";
import { Button } from "@/components/ui/Button";

type Status = { state: "confirming" } | { state: "done" } | { state: "failed"; error: string };

/**
 * Confirms the email as soon as the page opens. It's done from the browser
 * (not while the server renders the page), so link scanners in mail apps that
 * only fetch the page don't confirm an address on the owner's behalf.
 */
export function ConfirmEmailView({ token }: { token: string }) {
  const [status, setStatus] = useState<Status>({ state: "confirming" });
  const started = useRef(false);

  useEffect(() => {
    // Once, even when React runs effects twice in development.
    if (started.current) return;
    started.current = true;
    confirmEmail(token).then(
      (result) => setStatus(result.ok ? { state: "done" } : { state: "failed", error: result.error }),
      () => setStatus({ state: "failed", error: "Something went wrong on our side. Please try again in a moment." }),
    );
  }, [token]);

  return (
    <div className="flex w-full max-w-100 flex-col gap-5">
      {status.state === "confirming" && (
        <div role="status" className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-[-0.6px] text-ink">Confirming your email…</h1>
          <p className="text-[15px] leading-relaxed text-muted">This only takes a moment.</p>
        </div>
      )}

      {status.state === "done" && (
        <div role="status" className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-[-0.6px] text-ink">Your email is confirmed</h1>
          <p className="text-[15px] leading-relaxed text-muted">
            Thanks! We can now send you reminders, and help you get back in if you forget your password.
          </p>
        </div>
      )}

      {status.state === "failed" && (
        <>
          <h1 className="text-3xl font-bold tracking-[-0.6px] text-ink">Couldn’t confirm your email</h1>
          <p
            role="alert"
            className="rounded-[10px] border border-danger/20 bg-danger/5 px-3.5 py-3 text-sm font-medium text-danger"
          >
            {status.error}
          </p>
        </>
      )}

      {status.state !== "confirming" && (
        <Button href="/dashboard" size="block">
          Go to your boards
        </Button>
      )}
    </div>
  );
}
