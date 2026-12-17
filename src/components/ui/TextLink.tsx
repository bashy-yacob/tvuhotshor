import { ArrowLeft, ExternalLink as ExternalIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { copy } from "@/lib/copy";
import { cn } from "./cn";

type Props = {
  href: string;
  children: ReactNode;
  /** "arrow": forward arrow after the text (points left). "external": opens a new tab, with the external icon. */
  icon?: "arrow" | "external" | "none";
  /** Icon before the text, for quiet links such as "הדפסה". */
  leading?: ReactNode;
  tone?: "accent" | "quiet";
  className?: string;
};

/** Burgundy text link, at least 44px tall, underline on hover (components page: TextLink). */
export function TextLink({ href, children, icon = "none", leading, tone = "accent", className }: Props) {
  const classes = cn(
    "inline-flex min-h-touch items-center gap-1.5 font-semibold no-underline hover:underline",
    tone === "accent" ? "text-accent" : "text-text",
    className,
  );
  const iconClass = "size-4.5 shrink-0";

  if (icon === "external") {
    return (
      <a href={href} target="_blank" rel="noopener" className={classes}>
        {leading}
        {children}
        <ExternalIcon aria-hidden="true" className={iconClass} />
        <span className="sr-only">{copy.a11y.newTab}</span>
      </a>
    );
  }
  const content = (
    <>
      {leading}
      {children}
      {icon === "arrow" && <ArrowLeft aria-hidden="true" className={iconClass} />}
    </>
  );
  return href.startsWith("/") ? (
    <Link href={href} className={classes}>
      {content}
    </Link>
  ) : (
    <a href={href} className={classes}>
      {content}
    </a>
  );
}
