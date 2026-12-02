import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";

const links = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Documents", href: "#documents" },
  { label: "FAQ", href: "#faq" },
];

export function Nav() {
  return (
    <header className="flex items-center justify-between px-6 py-[22px] md:px-10 xl:px-[120px]">
      <Logo />
      <nav aria-label="Primary" className="hidden md:block">
        <ul className="flex gap-9 text-[15px] font-medium text-muted">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="transition-colors hover:text-ink">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex items-center gap-2">
        <Button href="/login" variant="ghost" className="max-sm:hidden">
          Log in
        </Button>
        <Button href="/signup">Sign up free</Button>
      </div>
    </header>
  );
}
