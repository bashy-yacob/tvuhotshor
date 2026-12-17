import type { ReactNode } from "react";
import { cn } from "./cn";

type Props = { title: ReactNode; id?: string; className?: string; children: ReactNode };

/** A titled box in the dashboard (components page: Panel). Paper background, thin rule, square corners. */
export function Panel({ title, id, className, children }: Props) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section aria-labelledby={headingId} className={cn("border border-line bg-paper p-6", className)}>
      <h2 id={headingId} className="m-0 mb-3.5 font-heading text-panel-title leading-snug">
        {title}
      </h2>
      {children}
    </section>
  );
}
