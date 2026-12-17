import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "onDark";

const base =
  "inline-flex min-h-btn items-center justify-center gap-2 rounded-btn border-[1.5px] px-6.5 text-base font-semibold leading-tight no-underline transition-colors";

const variants: Record<ButtonVariant, string> = {
  primary: "border-accent bg-accent text-on-accent hover:bg-dark hover:border-dark",
  secondary: "border-accent bg-transparent text-accent hover:bg-paper",
  onDark: "border-on-dark bg-transparent text-on-dark hover:bg-on-dark/10",
};

export function buttonClasses(variant: ButtonVariant = "primary", className?: string): string {
  return cn(base, variants[variant], className);
}

type ButtonProps = ComponentPropsWithoutRef<"button"> & { variant?: ButtonVariant };

/** A real <button>. Primary: burgundy; secondary: outlined (zaidy-site-design). */
export function Button({ variant = "primary", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}

type ButtonLinkProps = Omit<ComponentPropsWithoutRef<"a">, "href"> & {
  href: string;
  variant?: ButtonVariant;
  children: ReactNode;
};

/** A link that looks like a button. Internal paths use next/link; tel:, mailto: and https: use <a>. */
export function ButtonLink({ href, variant = "primary", className, ...props }: ButtonLinkProps) {
  const classes = buttonClasses(variant, className);
  if (href.startsWith("/")) {
    return <Link href={href} className={classes} {...props} />;
  }
  return <a href={href} className={classes} {...props} />;
}
