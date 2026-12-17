import type { ReactNode } from "react";
import { cn } from "./cn";

type Props = {
  /** Small gold line above the heading, e.g. "מאמרים ובירורי הלכה". */
  kicker?: ReactNode;
  children: ReactNode;
  id?: string;
  as?: "h1" | "h2" | "h3";
  tone?: "light" | "dark";
  className?: string;
};

/** Kicker + heading, as in the sketch. Heading in Frank Ruhl Libre, burgundy on light bands. */
export function SectionHeading({ kicker, children, id, as: Tag = "h2", tone = "light", className }: Props) {
  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      {kicker && (
        <span className={cn("text-md font-bold tracking-[.06em]", tone === "light" ? "text-gold" : "text-cover-gold")}>
          {kicker}
        </span>
      )}
      <Tag
        id={id}
        className={cn(
          "m-0 font-heading text-[clamp(32px,5vw,44px)] leading-[1.15] font-bold",
          tone === "light" ? "text-accent" : "text-on-dark",
        )}
      >
        {children}
      </Tag>
    </div>
  );
}
