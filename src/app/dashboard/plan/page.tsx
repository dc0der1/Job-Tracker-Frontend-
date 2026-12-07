import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ManageBilling, UpgradeOptions } from "@/components/plan/Billing";
import { DeleteAccount } from "@/components/plan/DeleteAccount";
import { lockedSummary } from "@/components/plan/lockedSummary";
import { ReminderSwitch } from "@/components/plan/ReminderSettings";
import { LockIcon } from "@/components/ui/LockIcon";
import { Button } from "@/components/ui/Button";
import { LoadError } from "@/components/ui/LoadError";
import { getAccount } from "@/lib/account";
import type { AccountResponse } from "@/lib/api";
import { formatFileSize } from "@/lib/documents";
import { PLANS, SUPPORT_EMAIL, formatStorageLimit, type PlanId, type PlanLimits } from "@/lib/plans";

export const metadata: Metadata = { title: "Plan – Trackr" };

/** The user's plan, how much of it is used, and what Premium adds. */
export default function PlanPage({ searchParams }: PageProps<"/dashboard/plan">) {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[26px] font-bold tracking-[-0.4px] text-ink">Plan</h1>
        <p className="text-sm text-muted">What your account includes, and how much of it you’re using.</p>
      </div>
      <Suspense fallback={<PlanSkeleton />}>
        <Plan searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Plan({ searchParams }: Pick<PageProps<"/dashboard/plan">, "searchParams">) {
  const { kept, checkout } = await searchParams;
  // Back from Stripe's checkout (via ./return, which has already confirmed the payment).
  const returned = checkout === "done";
  const result = await getAccount();
  if (!result.ok) return <LoadError message={result.error} retryHref="/dashboard/plan" />;
  const account = result.account;
  return (
    <>
      {returned &&
        (account.plan === "PREMIUM" ? (
          <p role="status" className="rounded-xl bg-followed px-4 py-3 text-sm font-medium text-ink">
            Thank you! Premium is on. Stripe is emailing a receipt to {account.email}.
          </p>
        ) : (
          <p role="status" className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-medium text-ink">
            Thanks! Your payment is being confirmed; Premium turns on in a moment. Reload this page if it hasn’t.
          </p>
        ))}
      {checkout === "cancelled" && (
        <p role="status" className="rounded-xl bg-subtle px-4 py-3 text-sm font-medium text-ink">
          Checkout cancelled. You haven’t been charged.
        </p>
      )}
      {kept === "chosen" && (
        <p role="status" className="rounded-xl bg-followed px-4 py-3 text-sm font-medium text-ink">
          Saved. The boards, folders and files you chose are ready to use.
        </p>
      )}
      <CurrentPlan account={account} />
      {hasLocked(account) && <Locked account={account} />}
      <Reminders account={account} />
      <section aria-labelledby="compare" className="flex flex-col gap-4">
        <h2 id="compare" className="text-lg font-bold text-ink">
          Compare plans
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <PlanCard id="FREE" current={account.plan === "FREE"} paymentsEnabled={account.paymentsEnabled} />
          <PlanCard id="PREMIUM" current={account.plan === "PREMIUM"} paymentsEnabled={account.paymentsEnabled} />
        </div>
      </section>
      <p className="text-sm text-muted">
        Questions about your plan, a payment or a refund? Email{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-accent hover:underline">
          {SUPPORT_EMAIL}
        </a>
        .
      </p>
      <DangerZone account={account} />
    </>
  );
}

const hasLocked = (account: AccountResponse) => account.lockedBoards + account.lockedFolders + account.lockedFiles > 0;

/** What's locked because it's beyond the free plan, and what can still be done with it. */
function Locked({ account }: { account: AccountResponse }) {
  return (
    <section
      aria-labelledby="locked"
      className="flex flex-col gap-3 rounded-[20px] border border-dashed border-border bg-surface p-6"
    >
      <h2 id="locked" className="flex items-center gap-2 text-lg font-bold text-ink">
        <LockIcon className="text-ink" />
        Locked on the free plan
      </h2>
      <p className="text-sm leading-relaxed text-muted">
        {lockedSummary(account)} {account.lockedBoards + account.lockedFolders + account.lockedFiles === 1 ? "is" : "are"}{" "}
        locked because they’re beyond the free plan. Nothing has been deleted: upgrade to Premium to use them again, or
        delete what you no longer need.
      </p>
      <ul className="flex flex-col gap-1.5 text-sm text-muted">
        {account.canChoose && (
          <li>
            <Link href="/dashboard/plan/choose" className="font-semibold text-accent hover:underline">
              Choose what to keep
            </Link>{" "}
            instead of your oldest items. You can do this once.
          </li>
        )}
        <li>
          Need a copy of a locked file? You can still open or download it from{" "}
          <Link href="/dashboard/documents" className="font-semibold text-accent hover:underline">
            Documents
          </Link>
          .
        </li>
      </ul>
    </section>
  );
}

/** Deleting the account, at the bottom of the page. */
function DangerZone({ account }: { account: AccountResponse }) {
  return (
    <section
      aria-labelledby="delete-account"
      className="flex flex-col gap-3 rounded-[20px] border border-border bg-surface p-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-col gap-1">
        <h2 id="delete-account" className="text-lg font-bold text-ink">
          Delete account
        </h2>
        <p className="text-sm leading-relaxed text-muted">
          Deletes your account with all of your boards, jobs, folders and files, for good.
        </p>
      </div>
      <DeleteAccount
        email={account.email}
        premium={account.billingInterval !== null && !account.subscriptionCancelling}
      />
    </section>
  );
}

/** Follow-up and deadline reminder emails: a switch on Premium, an explanation on Free. */
function Reminders({ account }: { account: AccountResponse }) {
  const premium = account.plan === "PREMIUM";
  return (
    <section
      aria-labelledby="reminders-heading"
      className="flex flex-col gap-3 rounded-[20px] border border-border bg-surface p-6"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="reminders-heading" className="text-lg font-bold text-ink">
          Email reminders
        </h2>
        {!premium && (
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-ink">Premium</span>
        )}
      </div>
      <p className="text-sm leading-relaxed text-muted">
        One email on the days a job’s follow-up date comes up, or its deadline is two days away or less. Set the
        dates when you add or edit a job.
      </p>
      {premium ? (
        <ReminderSwitch on={account.reminderEmails} email={account.email} />
      ) : (
        <p className="text-sm text-muted">
          You can already set follow-up dates and deadlines; with Premium you also get the emails.
        </p>
      )}
    </section>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

function CurrentPlan({ account }: { account: AccountResponse }) {
  const premium = account.plan === "PREMIUM";
  return (
    <section
      aria-labelledby="current-plan"
      className="flex flex-col gap-5 rounded-[20px] border border-border bg-surface p-6"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="current-plan" className="text-lg font-bold text-ink">
          You’re on {PLANS[account.plan].name}
        </h2>
        {premium && (account.billingPeriodEnd ?? account.premiumUntil) && (
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-ink">
            {account.billingPeriodEnd
              ? `${account.subscriptionCancelling ? "Ends" : "Renews"} ${dateFormat.format(new Date(account.billingPeriodEnd))}`
              : `Until ${dateFormat.format(new Date(account.premiumUntil!))}`}
          </span>
        )}
      </div>
      <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Usage label="Boards" used={account.boards} max={account.maxBoards} />
        <Usage label="Folders" used={account.folders} max={account.maxFolders} />
        <Usage label="Files" used={account.files} max={account.maxFiles} />
        <Usage
          label="Storage"
          used={account.storage}
          max={account.maxStorage}
          format={(used, max) => `${formatFileSize(used)} of ${formatStorageLimit(max)}`}
        />
      </dl>
      {account.canManageBilling && (
        <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">
            {account.billingInterval
              ? account.subscriptionCancelling
                ? "Your subscription is cancelled. You keep Premium until the date above, and won’t be charged again."
                : `Billed ${account.billingInterval === "YEAR" ? "yearly" : "monthly"}. Cancel, switch between monthly and yearly, or change your card any time.`
              : "Your receipts and earlier payments are on Stripe’s billing page."}
          </p>
          <ManageBilling label={account.billingInterval ? "Manage subscription" : "Billing and receipts"} />
        </div>
      )}
    </section>
  );
}

function Usage({
  label,
  used,
  max,
  format = (u, m) => `${u} of ${m}`,
}: {
  label: string;
  used: number;
  max: number;
  format?: (used: number, max: number) => string;
}) {
  const share = Math.min(1, max > 0 ? used / max : 1);
  const full = share >= 1;
  return (
    <div className="flex flex-col gap-2">
      <dt className="text-[13px] font-semibold text-muted">{label}</dt>
      <dd className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-ink">{format(used, max)}</span>
        <div
          role="meter"
          aria-label={`${label} used`}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={Math.min(used, max)}
          className="h-1.5 overflow-hidden rounded-full bg-subtle"
        >
          <div
            className={`h-full rounded-full ${full || share >= 0.9 ? "bg-danger" : "bg-accent"}`}
            style={{ width: `${Math.max(share * 100, used > 0 ? 2 : 0)}%` }}
          />
        </div>
      </dd>
    </div>
  );
}

function featureList(id: PlanId, limits: PlanLimits) {
  return [
    `${limits.maxBoards} boards`,
    `${limits.maxFolders} document folders`,
    `${limits.maxFiles} files`,
    `${formatStorageLimit(limits.maxStorage)} of storage for CVs and letters`,
    ...(id === "PREMIUM"
      ? [
          "Email reminders to follow up, and before application deadlines",
          "Monthly application report for Arbetsförmedlingen, with PDF and CSV downloads",
          "Insights: reply and interview rates, and which sources lead to interviews",
        ]
      : []),
  ];
}

function PlanCard({ id, current, paymentsEnabled }: { id: PlanId; current: boolean; paymentsEnabled: boolean }) {
  const plan = PLANS[id];
  const premium = id === "PREMIUM";
  return (
    <article
      aria-labelledby={`plan-${id}`}
      className={`flex flex-col gap-5 rounded-[20px] border bg-surface p-6 ${
        premium ? "border-accent ring-1 ring-accent" : "border-border"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 id={`plan-${id}`} className="text-lg font-bold text-ink">
          {plan.name}
        </h3>
        {current && (
          <span className="rounded-full bg-subtle px-2.5 py-1 text-xs font-semibold text-ink">Your plan</span>
        )}
      </div>

      <ul className="flex flex-col gap-2.5 text-sm text-ink">
        {featureList(id, plan.limits).map((item) => (
          <li key={item} className="flex gap-2.5">
            <Check />
            {item}
          </li>
        ))}
      </ul>

      {premium && !current && (
        <div className="mt-auto flex flex-col gap-2 pt-1">
          {paymentsEnabled ? (
            <UpgradeOptions />
          ) : (
            <>
              <Button size="block" disabled>
                Coming soon
              </Button>
              <p className="text-center text-xs text-muted">Premium isn’t available to buy yet.</p>
            </>
          )}
        </div>
      )}
    </article>
  );
}

function Check() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-accent">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function PlanSkeleton() {
  return (
    <div aria-busy aria-label="Loading your plan" className="flex flex-col gap-6">
      <div className="h-40 animate-pulse rounded-[20px] bg-subtle" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-64 animate-pulse rounded-[20px] bg-subtle" />
        <div className="h-64 animate-pulse rounded-[20px] bg-subtle" />
      </div>
    </div>
  );
}
