"use client";

import { startTransition, useActionState, useId, useState, type SubmitEvent } from "react";
import { sendContactMessage, type ContactState } from "@/actions/contact";
import { Turnstile } from "@/components/auth/Turnstile";
import { Button } from "@/components/ui/Button";
import { FormField, fieldClass } from "@/components/ui/FormField";
import { Modal, ModalCloseButton } from "@/components/ui/Modal";
import { CONTACT_MESSAGE_MAX, CONTACT_TOPICS, validateContact, type ContactFields } from "@/lib/contact";

/** "Contact" in the footer: opens the contact form. */
export function ContactButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        Contact
      </button>
      {open && <ContactDialog onClose={() => setOpen(false)} />}
    </>
  );
}

const initialState: ContactState = {};
const empty: ContactFields = { topic: "", email: "", message: "" };

/** Topic, the sender's email and a message; it's emailed to the support inbox. */
function ContactDialog({ onClose }: { onClose: () => void }) {
  const titleId = useId();
  const [state, formAction, pending] = useActionState(sendContactMessage, initialState);
  const [fields, setFields] = useState(empty);
  const [errors, setErrors] = useState<ContactState["errors"]>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);

  // Show the server action's answer (adjusting state during render, as React recommends).
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    setErrors(state.errors ?? {});
    setFormError(state.formError);
    setSent(Boolean(state.sent));
  }

  const set = (key: keyof ContactFields) => (value: string) => {
    setFields((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setFormError(undefined);
  };

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = validateContact({ ...fields, email: fields.email.trim() });
    if (found) {
      setErrors(found);
      setFormError(undefined);
      return;
    }
    const formData = new FormData(e.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <Modal titleId={titleId} onClose={onClose} busy={pending}>
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="text-xl font-bold tracking-[-0.3px]">
              {sent ? "Message sent" : "Contact us"}
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              {sent
                ? `Thanks for writing! We’ll reply to ${fields.email.trim()}, usually within a couple of days.`
                : "Found a bug, need a refund, or have an idea? We read every message."}
            </p>
          </div>
          <ModalCloseButton onClick={onClose} disabled={pending} />
        </div>

        {sent ? (
          <div className="flex justify-end">
            <Button onClick={onClose}>Done</Button>
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
            {formError && (
              <p
                role="alert"
                className="rounded-[10px] border border-danger/20 bg-danger/5 px-3.5 py-3 text-sm font-medium text-danger"
              >
                {formError}
              </p>
            )}
            <FormField label="What’s it about?" error={errors?.topic}>
              {(a11y) => (
                <select
                  {...a11y}
                  name="topic"
                  value={fields.topic}
                  onChange={(e) => set("topic")(e.target.value)}
                  disabled={pending}
                  className={fieldClass(errors?.topic)}
                >
                  <option value="" disabled>
                    Choose a topic
                  </option>
                  {CONTACT_TOPICS.map((topic) => (
                    <option key={topic.value} value={topic.value}>
                      {topic.label}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField label="Your email" error={errors?.email} hint="So we can reply to you.">
              {(a11y) => (
                <input
                  {...a11y}
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="alex@student.se"
                  value={fields.email}
                  onChange={(e) => set("email")(e.target.value)}
                  disabled={pending}
                  className={fieldClass(errors?.email)}
                />
              )}
            </FormField>
            <FormField
              label="Message"
              error={errors?.message}
              hint={
                fields.topic === "BUG"
                  ? "What did you do, what happened, and what did you expect? Your browser and device help too."
                  : fields.topic === "REFUND"
                    ? "Use the email of your Trackr account, and tell us which payment it’s about."
                    : undefined
              }
            >
              {(a11y) => (
                <textarea
                  {...a11y}
                  name="message"
                  rows={6}
                  maxLength={CONTACT_MESSAGE_MAX}
                  value={fields.message}
                  onChange={(e) => set("message")(e.target.value)}
                  placeholder="Write your message…"
                  disabled={pending}
                  className={`${fieldClass(errors?.message)} resize-y`}
                />
              )}
            </FormField>
            {/* Each answer from the server spends the token, so a new one is fetched. */}
            <Turnstile resetKey={state} />
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending} aria-busy={pending}>
                {pending ? "Sending…" : "Send message"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
