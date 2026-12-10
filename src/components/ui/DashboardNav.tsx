"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { EXTENSION_RELEASED } from "@/lib/extension";

const LINKS = [
  { href: "/dashboard", label: "Boards" },
  { href: "/dashboard/documents", label: "Documents" },
  { href: "/dashboard/report", label: "Report" },
  { href: "/dashboard/insights", label: "Insights" },
  { href: "/dashboard/extension", label: "Extension", soon: !EXTENSION_RELEASED },
  { href: "/dashboard/plan", label: "Plan" },
] as const;

type Section = (typeof LINKS)[number]["href"];

function NavLinks({ active }: { active: Section | null }) {
  return (
    // On narrow phones the tabs scroll sideways instead of widening the page.
    <nav aria-label="Main" className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none]">
      <ul className="flex gap-0.5 sm:gap-1">
        {LINKS.map(({ href, label, ...link }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={href === active ? "page" : undefined}
              className={`block rounded-lg px-2 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors sm:px-3 sm:text-sm ${
                href === active ? "bg-subtle text-ink" : "text-muted hover:bg-subtle/60 hover:text-ink"
              }`}
            >
              {label}
              {"soon" in link && link.soon && (
                <span className="ml-1.5 rounded-full bg-accent-soft px-1.5 py-0.5 align-middle text-[10px] font-bold text-ink">
                  Soon
                </span>
              )}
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
 * Boards / Documents / Report / Insights / Plan tabs in the dashboard header. On a board's page the path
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
