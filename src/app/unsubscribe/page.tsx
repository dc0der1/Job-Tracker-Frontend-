import type { Metadata } from "next";
import { Suspense } from "react";
import { UnsubscribeForm } from "@/components/plan/UnsubscribeForm";
import { Logo } from "@/components/ui/Logo";

export const metadata: Metadata = { title: "Reminder emails", robots: { index: false, follow: false } };

/**
 * From the link at the bottom of a reminder email. The email is turned off only
 * after pressing the button, so link checkers in mail apps can't do it by opening the link.
 */
export default function UnsubscribePage({ searchParams }: PageProps<"/unsubscribe">) {
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center gap-10 bg-bg px-6 py-12">
      <Logo />
      <div className="flex w-full max-w-md flex-col gap-4 rounded-[20px] border border-border bg-surface p-8">
        <h1 className="text-xl font-bold tracking-[-0.2px] text-ink">Reminder emails</h1>
        <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-subtle" />}>
          <Unsubscribe searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Unsubscribe({ searchParams }: Pick<PageProps<"/unsubscribe">, "searchParams">) {
  const { token } = await searchParams;
  return <UnsubscribeForm token={typeof token === "string" ? token : ""} />;
}
