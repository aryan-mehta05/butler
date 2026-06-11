import Link from "next/link";
import type { ComponentPropsWithoutRef, JSX, ReactNode } from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "dark"
  | "ghost"
  | "link"
  | "linkedin";
export type ButtonSize = "sm" | "md" | "lg" | "block";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-foreground hover:opacity-90",
  dark: "bg-overlay-dark text-accent-foreground hover:opacity-90",
  secondary:
    "border border-border bg-surface text-text-primary hover:bg-surface-secondary",
  ghost:
    "text-text-secondary hover:bg-surface-secondary hover:text-text-primary",
  link: "text-accent hover:opacity-80",
  linkedin: "bg-linkedin text-linkedin-foreground hover:opacity-90",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5",
  md: "px-4 py-2",
  lg: "px-5 py-2.5",
  block: "px-4 py-3",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  options: { fullWidth?: boolean; className?: string } = {},
): string {
  // The link variant is text-only — it never takes box padding.
  const padding = variant === "link" ? "" : SIZE[size];
  return [
    BASE,
    VARIANT[variant],
    padding,
    options.fullWidth ? "w-full" : "",
    options.className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
}

type BaseProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  icon?: ReactNode;
  iconPosition?: "left" | "right";
  className?: string;
  children: ReactNode;
};

type Props =
  | (BaseProps & { href: string } & Omit<
        ComponentPropsWithoutRef<"a">,
        "className" | "children"
      >)
  | (BaseProps & { href?: undefined } & Omit<
        ComponentPropsWithoutRef<"button">,
        "className" | "children"
      >);

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  icon,
  iconPosition = "left",
  className = "",
  children,
  ...rest
}: Props): JSX.Element {
  const cls = buttonClasses(variant, size, { fullWidth, className });
  const content = (
    <>
      {icon && iconPosition === "left" ? icon : null}
      {children}
      {icon && iconPosition === "right" ? icon : null}
    </>
  );

  // Polymorphic render: an href makes it a Next.js Link, otherwise a <button>.
  // The narrowing here needs a single cast per branch — TS cannot infer the
  // discriminated rest props across the union automatically.
  if (rest.href !== undefined) {
    const { href, ...anchorRest } = rest as { href: string } & Omit<
      ComponentPropsWithoutRef<"a">,
      "className" | "children"
    >;
    return (
      <Link href={href} className={cls} {...anchorRest}>
        {content}
      </Link>
    );
  }

  const buttonRest = rest as Omit<
    ComponentPropsWithoutRef<"button">,
    "className" | "children"
  >;
  return (
    <button className={cls} {...buttonRest}>
      {content}
    </button>
  );
}
