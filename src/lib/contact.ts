import { validateEmail } from "@/lib/validation";

/** What a contact message can be about. The values match the backend's ContactRequest. */
export const CONTACT_TOPICS = [
  { value: "BUG", label: "Bug report" },
  { value: "REFUND", label: "Refund" },
  { value: "FEEDBACK", label: "Feedback" },
  { value: "FEATURE", label: "Feature request" },
  { value: "OTHER", label: "Other" },
] as const;

/** Same limit as the backend. */
export const CONTACT_MESSAGE_MAX = 5000;

export type ContactFields = { topic: string; email: string; message: string };

/** Errors per field, or null when the form can be sent. Used in the browser and in the server action. */
export function validateContact(fields: ContactFields): Partial<Record<keyof ContactFields, string>> | null {
  const errors: Partial<Record<keyof ContactFields, string>> = {};
  if (!fields.topic) errors.topic = "Choose what your message is about.";
  const emailError = validateEmail(fields.email);
  if (emailError) errors.email = emailError;
  if (!fields.message.trim()) errors.message = "Write your message.";
  else if (fields.message.length > CONTACT_MESSAGE_MAX)
    errors.message = `Your message is too long (at most ${CONTACT_MESSAGE_MAX} characters).`;
  return Object.keys(errors).length > 0 ? errors : null;
}
