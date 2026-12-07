import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { confirmCheckout } from "@/lib/billingServer";

/**
 * Where Stripe's checkout sends the user back to. Confirms the payment first
 * (Stripe's webhook may arrive a moment later), then opens the plan page, so
 * the whole dashboard, nav included, already shows Premium.
 */
export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("session_id");
  if (sessionId?.startsWith("cs_")) await confirmCheckout(sessionId);
  redirect("/dashboard/plan?checkout=done");
}
