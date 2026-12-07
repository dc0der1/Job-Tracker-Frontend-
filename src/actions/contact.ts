"use server";

import { postJson } from "@/lib/api";
import { CONTACT_TOPICS, validateContact, type ContactFields } from "@/lib/contact";
import { MESSAGES } from "@/lib/validation";

export type ContactState = {
  sent?: boolean;
  errors?: Partial<Record<keyof ContactFields, string>>;
  formError?: string;
};

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

/** Sends the contact form's message to the support inbox (via the backend, which emails it). */
export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const fields: ContactFields = {
    topic: text(formData, "topic"),
    email: text(formData, "email").trim(),
    message: text(formData, "message").trim(),
  };
  const errors = validateContact(fields);
  if (errors) return { errors };
  if (!CONTACT_TOPICS.some((t) => t.value === fields.topic)) return { errors: { topic: "Choose what your message is about." } };

  // The Turnstile widget adds this hidden field (absent when it isn't configured).
  const turnstileToken = text(formData, "turnstileToken") || undefined;
  const result = await postJson<null>("/api/contact", { ...fields, turnstileToken });
  if (result.ok) return { sent: true };

  const body = result.body;
  if (result.status === 400 && body) {
    if (body.captcha) return { formError: body.captcha };
    const fieldErrors: ContactState["errors"] = {};
    if (body.topic) fieldErrors.topic = body.topic;
    if (body.email) fieldErrors.email = body.email;
    if (body.message) fieldErrors.message = body.message;
    if (Object.keys(fieldErrors).length > 0) return { errors: fieldErrors };
  }
  if (result.status === 0) return { formError: MESSAGES.serverUnreachable };
  if (result.status === 429) return { formError: body?.["Too many requests"] ?? MESSAGES.tooManyRequests };
  return { formError: body?.contact ?? MESSAGES.serverError };
}
