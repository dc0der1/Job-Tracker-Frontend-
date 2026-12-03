"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Next.js keeps recently visited pages alive but hidden (React <Activity>), so
 * coming back to one shows it as it was. Effects re-run when it's shown again;
 * this uses that to re-fetch the page's server data, so e.g. the boards list
 * reflects jobs added on a board in the meantime.
 *
 * Pair it with syncing local state from the refreshed props.
 */
export function useRefreshOnReturn() {
  const router = useRouter();
  const shownBefore = useRef(false);

  useEffect(() => {
    if (shownBefore.current) router.refresh();
    shownBefore.current = true;
  }, [router]);
}
