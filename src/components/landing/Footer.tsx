import Link from "next/link";

// TODO: point these at real pages once they exist.
const links = [
  { label: "Privacy", href: "#" },
  { label: "Terms", href: "#" },
  { label: "Contact", href: "#" },
];

export function Footer() {
  return (
    <footer className="px-6 pt-8 pb-12 md:px-10 xl:px-[120px]">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-4 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-muted">© 2026 Trackr. Made for the job hunt.</p>
        <ul className="flex gap-7 text-[14px] text-muted">
          {links.map((link) => (
            <li key={link.label}>
              <Link href={link.href} className="transition-colors hover:text-ink">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
