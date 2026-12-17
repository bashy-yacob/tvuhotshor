import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "./cn";

type Props = { tone?: "info" | "error"; title?: ReactNode; children: ReactNode; className?: string; id?: string };

/**
 * A message inside the page (components page: Notice). Info: gold rule at the start, role=status.
 * Error: red frame and icon, role=alert, so a screen reader announces it.
 */
export function Notice({ tone = "info", title, children, className, id }: Props) {
  if (tone === "error") {
    return (
      <div
        id={id}
        role="alert"
        className={cn("flex max-w-140 items-start gap-3 border-2 border-error bg-error-bg px-4.5 py-3.5 text-base text-error", className)}
      >
        <X aria-hidden="true" className="mt-1 size-5 shrink-0" />
        <div>
          {title && <b>{title} </b>}
          {children}
        </div>
      </div>
    );
  }
  return (
    <div id={id} role="status" className={cn("max-w-140 border-s-[3px] border-gold bg-paper px-4 py-3 text-base", className)}>
      {title && <b>{title} </b>}
      {children}
    </div>
  );
}
