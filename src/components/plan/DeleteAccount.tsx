"use client";

import { useId, useState } from "react";
import { deleteAccount } from "@/actions/account";
import { Button } from "@/components/ui/Button";
import { fieldClass } from "@/components/ui/FormField";
import { Modal } from "@/components/ui/Modal";

/** "Delete account": asks for the email to be typed again, then deletes everything. */
export function DeleteAccount({ email, premium }: { email: string; premium: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" size="sm" className="shrink-0 text-danger" onClick={() => setOpen(true)}>
        Delete account
      </Button>
      {open && <DeleteAccountDialog email={email} premium={premium} onClose={() => setOpen(false)} />}
    </>
  );
}

function DeleteAccountDialog({ email, premium, onClose }: { email: string; premium: boolean; onClose: () => void }) {
  const titleId = useId();
  const inputId = useId();
  const [typed, setTyped] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = typed.trim().toLowerCase() === email.toLowerCase();

  async function confirm() {
    setPending(true);
    setError(null);
    // Redirects away on success; only failures come back.
    const result = await deleteAccount(typed.trim());
    setPending(false);
    if (!result.ok) setError(result.error);
  }

  return (
    <Modal titleId={titleId} onClose={onClose} busy={pending} size="sm">
      <div className="flex flex-col gap-4 p-6">
        <h2 id={titleId} className="text-lg font-bold tracking-[-0.2px]">
          Delete your account?
        </h2>
        <div className="flex flex-col gap-2 text-sm leading-relaxed text-muted">
          <p>
            This deletes your account with all of your boards, jobs, folders and files, for good. It can&apos;t be
            undone.
          </p>
          {premium && (
            <p>
              Your Premium subscription is cancelled right away and you won&apos;t be charged again. The time left
              isn&apos;t refunded.
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={inputId} className="text-[13px] font-semibold text-ink">
            Type <span className="font-bold">{email}</span> to confirm
          </label>
          <input
            id={inputId}
            type="email"
            autoComplete="off"
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              setError(null);
            }}
            disabled={pending}
            className={fieldClass()}
          />
        </div>
        {error && (
          <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-[13px] font-medium text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            disabled={pending}
            className="rounded-[10px] px-4 py-2.5 text-sm font-medium text-ink hover:bg-subtle"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={pending || !matches}
            className="rounded-[10px] bg-danger px-4 py-2.5 text-sm font-semibold text-surface hover:bg-danger/90 disabled:opacity-50"
          >
            {pending ? "Deleting…" : "Delete my account"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
