"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { connectExtension, disconnectAllExtensions } from "@/actions/extension";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EXTENSION_SOURCE, WEB_SOURCE, type ExtensionMessage, type WebMessage } from "@/lib/extension";

type Detected = { state: "looking" } | { state: "missing" } | { state: "found"; connected: boolean; email?: string };

const isFromExtension = (event: MessageEvent): event is MessageEvent<ExtensionMessage> =>
  event.source === window && event.origin === window.location.origin && event.data?.source === EXTENSION_SOURCE;

const post = (message: WebMessage) => window.postMessage(message, window.location.origin);

/**
 * Step 2 on the Extension page: finds the extension in this browser and
 * connects it to the account. Before the extension is released, the step only
 * shows in browsers that have it (installed by hand, for testing).
 */
export function ConnectSection({ released, children }: { released: boolean; children?: ReactNode }) {
  const router = useRouter();
  const [detected, setDetected] = useState<Detected>({ state: "looking" });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Settles the "waiting for the extension to answer" promise of a connect.
  const answer = useRef<((message: ExtensionMessage) => void) | null>(null);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (!isFromExtension(event)) return;
      const message = event.data;
      if (message.type === "ready") {
        setDetected({ state: "found", connected: message.connected, email: message.email });
      } else {
        answer.current?.(message);
      }
    }
    window.addEventListener("message", onMessage);
    // The extension announces itself when the page loads; ask again in case
    // that happened before this listener was added.
    post({ source: WEB_SOURCE, type: "ping" });
    const giveUp = window.setTimeout(
      () => setDetected((current) => (current.state === "looking" ? { state: "missing" } : current)),
      2000,
    );
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(giveUp);
    };
  }, []);

  async function connect() {
    setPending(true);
    setError(null);
    const result = await connectExtension();
    if (!result.ok) {
      setError(result.error);
      setPending(false);
      return;
    }
    const reply = await new Promise<ExtensionMessage | null>((resolve) => {
      const timeout = window.setTimeout(() => resolve(null), 15000);
      answer.current = (message) => {
        window.clearTimeout(timeout);
        resolve(message);
      };
      post({ source: WEB_SOURCE, type: "connect", token: result.data.token });
    });
    answer.current = null;
    setPending(false);
    if (reply?.type === "connected") {
      setDetected({ state: "found", connected: true, email: reply.email });
      router.refresh();
    } else {
      setError(reply?.type === "connect-failed" ? reply.error : "The extension didn’t answer. Reload this page and try again.");
    }
  }

  if (!released && detected.state !== "found") return null;

  return (
    <section aria-labelledby="connect" className="flex flex-col gap-3 rounded-[20px] border border-border bg-surface p-6">
      <h2 id="connect" className="text-lg font-bold text-ink">
        2. Connect it to your account
      </h2>
      <ConnectStatus detected={detected} pending={pending} error={error} onConnect={connect} />
      {children}
    </section>
  );
}

function ConnectStatus({
  detected,
  pending,
  error,
  onConnect,
}: {
  detected: Detected;
  pending: boolean;
  error: string | null;
  onConnect: () => void;
}) {
  if (detected.state === "looking") {
    return <p className="text-sm text-muted">Looking for the extension in this browser…</p>;
  }

  if (detected.state === "missing") {
    return (
      <p className="rounded-xl bg-subtle px-4 py-3 text-sm text-ink">
        The extension isn’t installed in this browser yet (or it’s turned off). Install it, then reload this page.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {detected.connected ? (
        <p role="status" className="rounded-xl bg-followed px-4 py-3 text-sm font-medium text-ink">
          Connected{detected.email ? ` as ${detected.email}` : ""}. Jobs you apply for are ready to be added to your board.
        </p>
      ) : (
        <p className="text-sm text-ink">The extension is installed. Connect it to your account to start adding jobs.</p>
      )}
      <div>
        <Button size="sm" onClick={onConnect} disabled={pending} variant={detected.connected ? "secondary" : undefined}>
          {pending ? "Connecting…" : detected.connected ? "Connect again" : "Connect this browser"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Disconnects the extension everywhere, e.g. after using a shared computer. */
export function DisconnectAll({ connections }: { connections: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  if (connections === 0) return null;

  async function confirm(): Promise<string | null> {
    const result = await disconnectAllExtensions();
    if (!result.ok) return result.error;
    setOpen(false);
    router.refresh();
    return null;
  }

  return (
    <>
      <Button variant="secondary" size="sm" className="text-danger" onClick={() => setOpen(true)}>
        Disconnect all browsers
      </Button>
      {open && (
        <ConfirmDialog
          title="Disconnect every browser?"
          confirmLabel="Disconnect all"
          pendingLabel="Disconnecting…"
          onConfirm={confirm}
          onClose={() => setOpen(false)}
        >
          The extension stops adding jobs in all {connections === 1 ? "the browser" : `${connections} browsers`} it’s
          connected in, until you connect it again. Jobs already on your boards stay.
        </ConfirmDialog>
      )}
    </>
  );
}
