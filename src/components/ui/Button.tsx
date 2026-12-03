import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "inverse" | "outline-dark";
type Size = "sm" | "md" | "lg" | "block";

const base =
  "inline-flex items-center justify-center rounded-[10px] text-[15px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-surface hover:bg-ink/90",
  secondary: "border border-border bg-surface text-ink hover:bg-subtle",
  ghost: "text-ink hover:bg-subtle",
  inverse: "bg-on-panel text-panel hover:bg-on-panel/90",
  "outline-dark": "border border-on-dark-border text-on-panel hover:bg-white/5",
};

const sizes: Record<Size, string> = {
  sm: "px-3.5 py-2.25",
  md: "px-5 py-3",
  lg: "px-6.5 py-4",
  block: "w-full px-5 py-3.75",
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
};

type ButtonAsLink = CommonProps & { href: string } & Omit<
    ComponentProps<typeof Link>,
    "href" | "className" | "children"
  >;

type ButtonAsButton = CommonProps & { href?: undefined } & Omit<
    ComponentProps<"button">,
    "className" | "children"
  >;

export type ButtonProps = ButtonAsLink | ButtonAsButton;

/** The button look, for elements Button can't render (e.g. a plain <a> that must do a full page load). */
export const buttonClasses = (variant: Variant = "primary", size: Size = "md", className = "") =>
  `${base} ${variants[variant]} ${sizes[size]} ${className}`;

export function Button(props: ButtonProps) {
  const { variant = "primary", size = "md", className = "", children } = props;
  const classes = buttonClasses(variant, size, className);

  if (props.href !== undefined) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { variant: _v, size: _s, className: _c, children: _ch, ...rest } = props;
    return (
      <Link {...rest} className={classes}>
        {children}
      </Link>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { variant: _v, size: _s, className: _c, children: _ch, ...rest } = props;
  return (
    <button type="button" {...rest} className={classes}>
      {children}
    </button>
  );
}
