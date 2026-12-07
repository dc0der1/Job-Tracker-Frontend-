"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { openBillingPortal, startCheckout, type BillingState } from "@/actions/billing";
import { Button } from "@/components/ui/Button";
import { PREMIUM_PRICES } from "@/lib/plans";

const kr = (amount: number) => `${amount} kr`;

/** Monthly or yearly: each button opens Stripe's checkout for that price. */
export function UpgradeOptions() {
  const [state, action] = useActionState<BillingState, FormData>(startCheckout, {});
  const yearlySaving = PREMIUM_PRICES.MONTH * 12 - PREMIUM_PRICES.YEAR;
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-2.5 sm:grid-cols-2">
        <PriceButton interval="MONTH" price={`${kr(PREMIUM_PRICES.MONTH)} / month`} note="Billed every month" />
        <PriceButton interval="YEAR" price={`${kr(PREMIUM_PRICES.YEAR)} / year`} note={`Save ${kr(yearlySaving)}, two months free`} highlight />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <p className="text-xs leading-relaxed text-muted">
        Prices include 25% VAT. Cancel any time: Premium stays on until the end of the period you’ve paid for. Payments
        are handled securely by Stripe.
      </p>
    </form>
  );
}

function PriceButton({ interval, price, note, highlight = false }: { interval: "MONTH" | "YEAR"; price: string; note: string; highlight?: boolean }) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("interval") === interval;
  return (
    <button
      type="submit"
      name="interval"
      value={interval}
      disabled={pending}
      className={`flex flex-col items-start gap-0.5 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-70 ${
        highlight ? "border-ink bg-ink text-surface hover:bg-ink/90" : "border-border bg-surface text-ink hover:bg-subtle"
      }`}
    >
      <span className="text-[15px] font-bold">{mine ? "Opening checkout…" : price}</span>
      <span className={`text-xs ${highlight ? "text-surface/75" : "text-muted"}`}>{note}</span>
    </button>
  );
}

/** Opens Stripe's billing page: cancel, switch between monthly and yearly, change card, receipts. */
export function ManageBilling({ label = "Manage subscription" }: { label?: string }) {
  const [state, action] = useActionState<BillingState, FormData>(openBillingPortal, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <PortalButton label={label} />
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}

function PortalButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="secondary" size="sm" disabled={pending} className="self-start">
      {pending ? "Opening…" : label}
    </Button>
  );
}
