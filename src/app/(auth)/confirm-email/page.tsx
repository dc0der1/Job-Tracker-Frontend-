import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmEmailView } from "@/components/auth/ConfirmEmailView";

export const metadata: Metadata = {
  title: "Confirm your email – Trackr",
  // The link's token is in this page's address: never pass it on to other sites, or to search engines.
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

/** Opened from the "confirm your email" email: /confirm-email?token=… */
export default function ConfirmEmailPage({ searchParams }: PageProps<"/confirm-email">) {
  return (
    // Reading the address's ?token= needs <Suspense> with Cache Components.
    <Suspense>
      <View searchParams={searchParams} />
    </Suspense>
  );
}

async function View({ searchParams }: Pick<PageProps<"/confirm-email">, "searchParams">) {
  const { token } = await searchParams;
  return <ConfirmEmailView token={typeof token === "string" ? token : ""} />;
}
