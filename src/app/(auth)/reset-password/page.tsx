import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Choose a new password – Trackr",
  // The link's token is in this page's address: never pass it on to other sites, or to search engines.
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

/** Opened from the reset email: /reset-password?token=… */
export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    // Reading the address's ?token= needs <Suspense> with Cache Components.
    <Suspense>
      <Form searchParams={searchParams} />
    </Suspense>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={typeof token === "string" && token ? token : null} />;
}
