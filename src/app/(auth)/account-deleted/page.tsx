import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Account deleted – Trackr", robots: { index: false, follow: false } };

/** Where "Delete account" ends up, logged out. */
export default function AccountDeletedPage() {
  return (
    <div className="flex w-full max-w-100 flex-col gap-5">
      <div role="status" className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-[-0.6px] text-ink">Your account has been deleted</h1>
        <p className="text-[15px] leading-relaxed text-muted">
          Your boards, jobs, folders and files are gone, and you’ve been logged out. We’ve sent a confirmation to your
          email. Good luck with the job hunt!
        </p>
      </div>
      <Button href="/" size="block">
        Go to the home page
      </Button>
    </div>
  );
}
