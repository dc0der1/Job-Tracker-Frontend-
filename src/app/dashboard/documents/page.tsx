import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentsView } from "@/components/documents/DocumentsView";
import { LoadError } from "@/components/ui/LoadError";
import { getAccount } from "@/lib/account";
import { getFolders } from "@/lib/folders";

export const metadata: Metadata = { title: "Documents – Trackr" };

/** The user's CVs and personal letters, in folders. */
export default function DocumentsPage({ searchParams }: PageProps<"/dashboard/documents">) {
  return (
    <Suspense fallback={<DocumentsSkeleton />}>
      <Documents searchParams={searchParams} />
    </Suspense>
  );
}

async function Documents({ searchParams }: Pick<PageProps<"/dashboard/documents">, "searchParams">) {
  const [{ folder }, result, account] = await Promise.all([searchParams, getFolders(), getAccount()]);
  if (!result.ok) return <LoadError message={result.error} retryHref="/dashboard/documents" />;
  // Without the plan the page still works; only the usage meter is left out.
  const limits = account.ok
    ? { plan: account.account.plan, maxFiles: account.account.maxFiles, maxStorage: account.account.maxStorage }
    : undefined;
  return (
    <DocumentsView
      folders={result.folders}
      initialFolderId={typeof folder === "string" ? folder : undefined}
      limits={limits}
    />
  );
}

function DocumentsSkeleton() {
  return (
    <div aria-busy aria-label="Loading your documents" className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="h-7 w-40 animate-pulse rounded bg-subtle" />
        <div className="h-4 w-80 animate-pulse rounded bg-subtle" />
      </div>
      <div className="flex flex-1 flex-col rounded-[20px] border border-border bg-surface md:flex-row">
        <div className="flex flex-col gap-2 border-b border-border bg-bg px-5 py-5 md:w-60 md:border-r md:border-b-0">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-8 animate-pulse rounded-lg bg-subtle" />
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-3.5 p-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-subtle" />
          ))}
        </div>
      </div>
    </div>
  );
}
