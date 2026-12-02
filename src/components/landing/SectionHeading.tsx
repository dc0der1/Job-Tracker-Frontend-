import type { ReactNode } from "react";

type SectionHeadingProps = {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "center" | "left";
  className?: string;
};

/** Eyebrow + large heading + optional lead paragraph used by every landing section. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  className = "",
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div
      className={`flex flex-col gap-4 ${centered ? "items-center text-center" : "items-start text-left"} ${className}`}
    >
      <p className="text-[13px] font-bold tracking-[1.04px] text-accent">{eyebrow}</p>
      <h2
        className={`text-[36px] font-bold leading-[1.1] tracking-[-0.03em] text-ink md:text-[48px] ${centered ? "max-w-[760px]" : ""}`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`text-[17px] leading-[1.55] text-muted md:text-[18px] ${centered ? "max-w-[620px]" : ""}`}
        >
          {description}
        </p>
      )}
    </div>
  );
}

/** Italic serif accent word used inside headings (e.g. "without", "nothing"). */
export function SerifAccent({
  children,
  className = "text-accent",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`font-serif text-[1.13em] font-normal italic tracking-[-0.01em] ${className}`}>
      {children}
    </span>
  );
}
