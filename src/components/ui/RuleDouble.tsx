import { cn } from "./cn";

/** The printed-book double rule that opens a section (border: 3px double). */
export function RuleDouble({ className, tone = "text" }: { className?: string; tone?: "text" | "coverGold" }) {
  return (
    <hr
      className={cn(
        "m-0 h-0 border-0 border-t-[3px] border-double",
        tone === "text" ? "border-text" : "border-cover-gold",
        className,
      )}
    />
  );
}
