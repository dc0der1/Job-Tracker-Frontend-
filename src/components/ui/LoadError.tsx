import Link from "next/link";

/** Shown in place of a page's content when its data couldn't be loaded. */
export function LoadError({
  message,
  retryHref,
  backToBoards = false,
  planLink = false,
}: {
  message: string;
  /** A full reload of this URL, so the data is fetched again. */
  retryHref?: string;
  backToBoards?: boolean;
  /** For something locked by the free plan. */
  planLink?: boolean;
}) {
  return (
    <div
      role="alert"
      className="flex flex-1 flex-col items-center justify-center gap-4 rounded-[20px] border border-border bg-surface p-10 text-center"
    >
      <p className="text-base font-semibold text-ink">{message}</p>
      <div className="flex gap-4">
        {retryHref && (
          <a href={retryHref} className="text-sm font-semibold text-accent hover:underline">
            Try again
          </a>
        )}
        {planLink && (
          <Link href="/dashboard/plan" className="text-sm font-semibold text-accent hover:underline">
            See plans
          </Link>
        )}
        {backToBoards && (
          <Link href="/dashboard" className="text-sm font-semibold text-accent hover:underline">
            ← All boards
          </Link>
        )}
      </div>
    </div>
  );
}
