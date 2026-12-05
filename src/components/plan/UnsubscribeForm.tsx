"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { unsubscribe } from "@/actions/unsubscribe";
import { Button } from "@/components/ui/Button";

export function UnsubscribeForm({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<{ done: true } | { error: string } | null>(null);

  if (state && "done" in state) {
    return (
      <div role="status" className="flex flex-col gap-3">
        <p className="text-sm text-ink">Done. You won’t get reminder emails anymore.</p>
        <p className="text-sm text-muted">
          Changed your mind? Turn them on again on your{" "}
          <Link href="/dashboard/plan" className="font-semibold text-accent hover:underline">
            Plan page
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted">
        Stop getting emails when a job’s follow-up date or deadline comes up? Your jobs and their dates stay as they are.
      </p>
      {state && "error" in state && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-[13px] font-medium text-danger">
          {state.error}
        </p>
      )}
      <Button
        size="block"
        disabled={pending || !token}
        onClick={() =>
          startTransition(async () => {
            const result = await unsubscribe(token);
            setState(result.ok ? { done: true } : { error: result.error });
          })
        }
      >
        {pending ? "Turning off…" : "Turn off reminder emails"}
      </Button>
    </div>
  );
}
