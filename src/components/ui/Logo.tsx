import Image from "next/image";
import Link from "next/link";

type LogoProps = {
  /**
   * "dark" = ink wordmark that follows the theme (dark on light pages, light in dark mode);
   * "light" = white wordmark for the always-dark panels.
   */
  tone?: "dark" | "light";
};

const markProps = { width: 30, height: 30, priority: true } as const;

export function Logo({ tone = "dark" }: LogoProps) {
  const isLight = tone === "light";
  return (
    <Link href="/" className="inline-flex items-center gap-2.5" aria-label="Trackr home">
      {isLight ? (
        <Image src="/icons/logo-mark-light.svg" alt="" {...markProps} />
      ) : (
        // Both marks are rendered and CSS picks one, so the right mark shows on first paint.
        <>
          <Image src="/icons/logo-mark.svg" alt="" {...markProps} className="dark:hidden" />
          <Image src="/icons/logo-mark-light.svg" alt="" {...markProps} className="hidden dark:block" />
        </>
      )}
      <span
        className={`text-xl font-extrabold tracking-[-0.4px] ${isLight ? "text-on-panel" : "text-ink"}`}
      >
        Trackr
      </span>
    </Link>
  );
}
