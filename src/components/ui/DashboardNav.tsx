"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const LINKS = [
  { href: "/dashboard", label: "Boards" },
  { href: "/dashboard/documents", label: "Documents" },
  { href: "/dashboard/report", label: "Report" },
  { href: "/dashboard/plan", label: "Plan" },
] as const;

type Section = (typeof LINKS)[number]["href"];

function NavLinks({ active }: { active: Section | null }) {
  return (
    <nav aria-label="Main">
      <ul className="flex gap-1">
        {LINKS.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={href === active ? "page" : undefined}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                href === active ? "bg-subtle text-ink" : "text-muted hover:bg-subtle/60 hover:text-ink"
              }`}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function ActiveNavLinks() {
  const pathname = usePathname();
  const active =
    LINKS.find(({ href }) => href !== "/dashboard" && pathname.startsWith(href))?.href ?? "/dashboard";
  return <NavLinks active={active} />;
}

/**
 * Boards / Documents / Report / Plan tabs in the dashboard header. On a board's page the path
 * is only known at request time, so (with Cache Components) reading it needs
 * <Suspense>; until then the same links show without a highlighted tab.
 */
export function DashboardNav() {
  return (
    <Suspense fallback={<NavLinks active={null} />}>
      <ActiveNavLinks />
    </Suspense>
  );
}
