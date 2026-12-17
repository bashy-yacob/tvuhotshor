import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "onDark" | "danger";
export type ButtonSize = "md" | "sm";

const base =
  "inline-flex items-center justify-center gap-2 rounded-btn border-[1.5px] font-semibold leading-tight no-underline cursor-pointer transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-45 aria-disabled:cursor-not-allowed aria-disabled:opacity-45";

const colors: Record<ButtonVariant, string> = {
  primary: "border-accent bg-accent text-on-accent",
  secondary: "border-accent bg-transparent text-accent",
  onDark: "border-on-dark bg-transparent text-on-dark",
  // ConfirmDialog "מחיקה" (components page).
  danger: "border-error bg-error text-on-accent",
};

// Sizes from the components page: 52px (primary 26px padding, secondary 24px),
// small 44px; the outlined button on the dark footer is 50px.
function sizeClasses(variant: ButtonVariant, size: ButtonSize): string {
  if (size === "sm") return "min-h-touch px-4 text-nav-footer";
  if (variant === "onDark") return "min-h-12.5 px-5 text-nav-footer";
  if (variant === "secondary") return "min-h-btn px-6 text-base";
  return "min-h-btn px-6.5 text-base";
}

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string): string {
  return cn(base, colors[variant], sizeClasses(variant, size), className);
}

type ButtonProps = ComponentPropsWithoutRef<"button"> & { variant?: ButtonVariant; size?: ButtonSize };

/** A real <button>. Primary: burgundy; secondary: outlined; nearly square corners. */
export function Button({ variant = "primary", size = "md", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}

type ButtonLinkProps = Omit<ComponentPropsWithoutRef<"a">, "href"> & {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
};

/** A link that looks like a button. Internal paths use next/link; tel:, mailto: and https: use <a>. */
export function ButtonLink({ href, variant = "primary", size = "md", className, ...props }: ButtonLinkProps) {
  const classes = buttonClasses(variant, size, className);
  if (href.startsWith("/")) {
    return <Link href={href} className={classes} {...props} />;
  }
  return <a href={href} className={classes} {...props} />;
}
