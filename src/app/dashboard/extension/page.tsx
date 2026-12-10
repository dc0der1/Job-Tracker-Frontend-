import type { Metadata } from "next";
import { Suspense } from "react";
import { extensionConnections } from "@/actions/extension";
import { ConnectSection, DisconnectAll } from "@/components/extension/ConnectExtension";
import { LoadError } from "@/components/ui/LoadError";
import { CHROME_STORE_URL, EXTENSION_RELEASED } from "@/lib/extension";

export const metadata: Metadata = { title: "Browser extension" };

const SITES = ["LinkedIn", "Indeed", "Platsbanken", "Teamtailor", "Varbi", "ReachMee", "Jobylon", "Workday", "Greenhouse", "Lever"];

/** Install and connect the extension that adds jobs as you apply. */
export default function ExtensionPage() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[26px] font-bold tracking-[-0.4px] text-ink">Browser extension</h1>
          {!EXTENSION_RELEASED && (
            <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-ink">Coming soon</span>
          )}
        </div>
        <p className="text-sm text-muted">Apply for a job, click Add, and it’s on your board. No copying details over.</p>
      </div>

      <section aria-labelledby="how" className="flex flex-col gap-3 rounded-[20px] border border-border bg-surface p-6">
        <h2 id="how" className="text-lg font-bold text-ink">
          How it works
        </h2>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-ink">
          <li>
            When you send an application on {SITES.slice(0, 3).join(", ")} or a company’s application page (
            {SITES.slice(3).join(", ")} and others), a small box asks <q>Add to Trackr?</q> with the company, role,
            place and link filled in. Check them and click Add.
          </li>
          <li>
            Applying by email or reaching out to someone directly? Click the Trackr button in your browser’s toolbar
            and fill in the quick form.
          </li>
          <li>Jobs go to the Applied column of the board you choose. A job that’s already there isn’t added twice.</li>
          <li>
            The extension only reads the job page you’re on, and only to fill in the job. It doesn’t read your email
            or follow your browsing.
          </li>
        </ul>
      </section>

      <section aria-labelledby="install" className="flex flex-col gap-3 rounded-[20px] border border-border bg-surface p-6">
        <h2 id="install" className="text-lg font-bold text-ink">
          {EXTENSION_RELEASED ? "1. Install" : "Coming soon"}
        </h2>
        {CHROME_STORE_URL ? (
          <p className="text-sm text-ink">
            Get it from the{" "}
            <a href={CHROME_STORE_URL} className="font-semibold text-accent hover:underline" target="_blank" rel="noreferrer">
              Chrome Web Store
            </a>
            . It works in Chrome, Edge and Brave.
          </p>
        ) : (
          <p className="text-sm text-muted">
            We’re getting the extension ready for the Chrome Web Store. It will be free, and work in Chrome, Edge and
            Brave. You’ll find the install link right here when it’s out.
          </p>
        )}
      </section>

      <ConnectSection released={EXTENSION_RELEASED}>
        <Suspense fallback={null}>
          <Connections />
        </Suspense>
      </ConnectSection>
    </div>
  );
}

async function Connections() {
  const result = await extensionConnections();
  if (!result.ok) return <LoadError message={result.error} retryHref="/dashboard/extension" />;
  if (result.data === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
      <p className="text-sm text-muted">
        Connected in {result.data === 1 ? "1 browser" : `${result.data} browsers`}.
      </p>
      <DisconnectAll connections={result.data} />
    </div>
  );
}
