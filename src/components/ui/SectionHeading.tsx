import type { ReactNode } from "react";
import { cn } from "./cn";

type Props = {
  /** Small gold line above the heading, e.g. "מאמרים ובירורי הלכה". */
  kicker?: ReactNode;
  children: ReactNode;
  id?: string;
  as?: "h1" | "h2" | "h3";
  /** A "לכל..." link at the end of the row (use TextLink with icon="arrow"). */
  action?: ReactNode;
  /** Double rule under the heading row. */
  rule?: boolean;
  tone?: "light" | "dark";
  className?: string;
};

/** Gold kicker + burgundy H2, with an optional link at the end (components page: SectionHeading). */
export function SectionHeading({ kicker, children, id, as: Tag = "h2", action, rule = false, tone = "light", className }: Props) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-6 gap-y-3",
        rule && (tone === "light" ? "border-b-[3px] border-double border-text pb-3.5" : "border-b-[3px] border-double border-cover-gold pb-3.5"),
        className,
      )}
    >
      <div className="flex flex-col gap-0.5">
        {kicker && (
          <span className={cn("text-md font-bold tracking-[.06em]", tone === "light" ? "text-gold" : "text-cover-gold")}>
            {kicker}
          </span>
        )}
        <Tag
          id={id}
          className={cn("m-0 font-heading text-h2 leading-[1.15] font-bold", tone === "light" ? "text-accent" : "text-on-dark")}
        >
          {children}
        </Tag>
      </div>
      {action}
    </div>
  );
}
