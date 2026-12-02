import Image from "next/image";
import Link from "next/link";

type LogoProps = {
  /** "dark" = ink wordmark on light backgrounds, "light" = white wordmark on dark backgrounds. */
  tone?: "dark" | "light";
};

export function Logo({ tone = "dark" }: LogoProps) {
  const isLight = tone === "light";
  return (
    <Link href="/" className="inline-flex items-center gap-[10px]" aria-label="Trackr home">
      <Image
        src={isLight ? "/icons/logo-mark-light.svg" : "/icons/logo-mark.svg"}
        alt=""
        width={30}
        height={30}
        priority
      />
      <span
        className={`text-[20px] font-extrabold tracking-[-0.4px] ${isLight ? "text-surface" : "text-ink"}`}
      >
        Trackr
      </span>
    </Link>
  );
}
