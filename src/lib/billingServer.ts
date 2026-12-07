import "server-only";
import { apiRequest } from "./api";
import { getSessionToken } from "./session";

/**
 * Confirms the checkout the user just came back from, so Premium shows as on
 * straight away (Stripe's webhook may arrive a moment later). Returns whether
 * the backend accepted it; it's safe to repeat.
 */
export async function confirmCheckout(sessionId: string): Promise<boolean> {
  const token = await getSessionToken();
  if (!token) return false;
  const result = await apiRequest<null>("POST", "/api/billing/checkout/sync", { token, body: { sessionId } });
  return result.ok;
}
