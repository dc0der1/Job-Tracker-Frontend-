"use server";

import { redirect } from "next/navigation";
import { apiRequest, isAuthFailure, type BillingInterval } from "@/lib/api";
import { deleteSession, getSessionToken } from "@/lib/session";
import { MESSAGES } from "@/lib/validation";

export type BillingState = { error?: string };

async function requireToken(): Promise<string> {
  const token = await getSessionToken();
  if (!token) redirect("/login");
  return token;
}

/** Asks the backend for a Stripe page and sends the user there; or explains why not. */
async function goToStripe(path: string, body?: unknown): Promise<BillingState> {
  const token = await requireToken();
  const result = await apiRequest<{ url: string }>("POST", path, { token, body });
  if (isAuthFailure(result)) {
    await deleteSession();
    redirect("/login");
  }
  if (result.ok) redirect(result.data.url);
  if (result.status === 0) return { error: MESSAGES.serverUnreachable };
  return { error: result.body?.billing ?? MESSAGES.serverError };
}

/** Starts paying for Premium on Stripe's checkout page. */
export async function startCheckout(_: BillingState, form: FormData): Promise<BillingState> {
  const interval: BillingInterval = form.get("interval") === "YEAR" ? "YEAR" : "MONTH";
  return goToStripe("/api/billing/checkout", { interval });
}

/** Opens Stripe's page for cancelling, changing card or plan, and receipts. */
export async function openBillingPortal(): Promise<BillingState> {
  return goToStripe("/api/billing/portal");
}
