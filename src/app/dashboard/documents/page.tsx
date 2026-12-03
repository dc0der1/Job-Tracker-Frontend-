import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentsView } from "@/components/documents/DocumentsView";
import { LoadError } from "@/components/ui/LoadError";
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
  const [{ folder }, result] = await Promise.all([searchParams, getFolders()]);
  if (!result.ok) return <LoadError message={result.error} retryHref="/dashboard/documents" />;
  return <DocumentsView folders={result.folders} initialFolderId={typeof folder === "string" ? folder : undefined} />;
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
