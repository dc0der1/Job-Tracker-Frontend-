import type { Metadata } from "next";
import { Suspense } from "react";
import { logout } from "@/actions/auth";
import { EmailConfirmNotice } from "@/components/account/EmailConfirmNotice";
import { FreePlanNotice } from "@/components/plan/FreePlanNotice";
import { Button } from "@/components/ui/Button";
import { DashboardNav } from "@/components/ui/DashboardNav";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { getAccount } from "@/lib/account";

// Private pages: never in search results.
export const metadata: Metadata = { robots: { index: false, follow: false } };

// Visitors without a session are redirected to /login by src/proxy.ts before
// anything under /dashboard renders. The pages load their data per request
// behind <Suspense>.
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-bg">
      {/* On small screens the Boards / Documents tabs get their own row below. */}
      <header className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-border bg-surface px-6 py-4 md:px-10">
        <Logo />
        <div className="order-last w-full sm:order-none sm:w-auto">
          <DashboardNav />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <form action={logout}>
            <Button type="submit" variant="secondary" size="sm">
              Log out
            </Button>
          </form>
        </div>
      </header>

      <main className="flex flex-1 flex-col px-6 py-8 md:px-10">
        <Suspense fallback={null}>
          <EmailNotice />
        </Suspense>
        <Suspense fallback={null}>
          <PlanNotice />
        </Suspense>
        {children}
      </main>
    </div>
  );
}

/** After Premium ends: what's locked, and the choice of what to keep. */
async function PlanNotice() {
  const result = await getAccount();
  if (!result.ok || !result.account.canChoose) return null;
  return <FreePlanNotice account={result.account} />;
}

/** Signed up with a password and hasn't clicked the "confirm your email" link yet. */
async function EmailNotice() {
  const result = await getAccount();
  if (!result.ok || result.account.emailConfirmed !== false) return null;
  return <EmailConfirmNotice email={result.account.email} />;
}
