import { ExternalLink as ExternalIcon } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";
import { copy } from "@/lib/copy";
import { cn } from "./cn";

type Props = Omit<ComponentPropsWithoutRef<"a">, "target" | "rel"> & {
  href: string;
  /** Hide the icon when the link already looks like a button with its own icon. */
  icon?: boolean;
};

/** External link (spec 2.7): new tab, rel="noopener", external-link icon, and a note for screen readers. */
export function ExternalLink({ className, children, icon = true, ...props }: Props) {
  return (
    <a target="_blank" rel="noopener" className={cn("inline-flex items-center gap-1.5", className)} {...props}>
      {children}
      {icon && <ExternalIcon aria-hidden="true" className="size-[1em] shrink-0" strokeWidth={2} />}
      <span className="sr-only">{copy.a11y.newTab}</span>
    </a>
  );
}
