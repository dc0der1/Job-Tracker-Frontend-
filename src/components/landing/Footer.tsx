import Link from "next/link";
import { LEGAL_PAGES_READY } from "@/lib/legal";
import { ContactButton } from "./ContactDialog";

const linkClass = "transition-colors hover:text-ink";

export function Footer() {
  return (
    <footer className="px-6 pt-8 pb-12 md:px-10 xl:px-30">
      <div className="mx-auto flex max-w-300 flex-col gap-4 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">© 2026 Trackr. Made for the job hunt.</p>
        <ul className="flex gap-7 text-sm text-muted">
          {LEGAL_PAGES_READY && (
            <>
              <li>
                <Link href="/privacy" className={linkClass}>
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/terms" className={linkClass}>
                  Terms
                </Link>
              </li>
            </>
          )}
          <li>
            <ContactButton className={`cursor-pointer ${linkClass}`} />
          </li>
        </ul>
      </div>
    </footer>
  );
}
