import type { ReactNode } from "react";
import { cn } from "./cn";

type Props = { title: ReactNode; children?: ReactNode; action?: ReactNode; className?: string };

/** Nothing to show yet (components page: EmptyState): between a double rule and a single rule, centred. */
export function EmptyState({ title, children, action, className }: Props) {
  return (
    <div className={cn("max-w-140 border-t-[3px] border-b border-double border-t-text border-b-text px-5 py-9 text-center", className)}>
      <p className="m-0 font-heading text-empty font-bold leading-tight text-accent">{title}</p>
      {children && <div className="mt-3 text-base">{children}</div>}
      {action && <div className="mt-4.5">{action}</div>}
    </div>
  );
}
