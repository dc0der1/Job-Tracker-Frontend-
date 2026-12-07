import Link from "next/link";
import type { ReactNode } from "react";
import { Footer } from "@/components/landing/Footer";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LEGAL_UPDATED } from "@/lib/legal";

/** The frame for the Privacy and Terms pages: header, a readable column of text, footer. */
export function LegalPage({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <>
      <header className="flex items-center justify-between px-6 py-5.5 md:px-10 xl:px-30">
        <Logo />
        <div className="flex items-center gap-4">
          <Link href="/" className="text-sm font-medium text-muted transition-colors hover:text-ink">
            Back to Trackr
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="flex-1 px-6 pt-6 pb-16 md:px-10">
        <article className="legal mx-auto flex max-w-180 flex-col gap-4 text-[15px] leading-[1.7] text-ink/85">
          <h1 className="text-[34px] leading-tight font-bold tracking-[-0.8px] text-ink">{title}</h1>
          <p className="text-sm text-muted">Last updated {LEGAL_UPDATED}</p>
          <div className="text-base leading-[1.7] text-ink">{intro}</div>
          {children}
        </article>
      </main>
      <Footer />
    </>
  );
}

/** A numbered section of a legal page. */
export function LegalSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 pt-6">
      <h2 id={id} className="text-xl font-bold tracking-[-0.3px] text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A bulleted list in a legal page. */
export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-muted">{children}</ul>;
}

/** An inline link in a legal page. */
export function LegalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="font-medium text-accent underline-offset-2 hover:underline">
      {children}
    </a>
  );
}
