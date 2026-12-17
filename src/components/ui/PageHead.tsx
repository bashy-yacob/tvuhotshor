import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import { cn } from "./cn";

type Props = {
  title: ReactNode;
  breadcrumbs?: { label: string; items: Crumb[] };
  kicker?: ReactNode;
  lead?: ReactNode;
  /** A link or button at the end of the title row. */
  action?: ReactNode;
  className?: string;
};

/** Page head: breadcrumbs, gold kicker, burgundy H1, lead line, double rule (components page: PageHead). */
export function PageHead({ title, breadcrumbs, kicker, lead, action, className }: Props) {
  return (
    <div className={cn("border-b-[3px] border-double border-text pt-11 pb-5.5", className)}>
      {breadcrumbs && <Breadcrumbs label={breadcrumbs.label} items={breadcrumbs.items} />}
      {kicker && <span className="block text-md font-bold tracking-[.06em] text-gold">{kicker}</span>}
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5">
        <h1 className="m-0 mt-0.5 font-heading text-page-title leading-[1.15] font-bold text-accent">{title}</h1>
        {action}
      </div>
      {lead && <p className="m-0 mt-2.5 max-w-190 text-lead">{lead}</p>}
    </div>
  );
}
