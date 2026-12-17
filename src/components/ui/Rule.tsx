import { cn } from "./cn";

type Variant = "double" | "thin" | "text";

const variants: Record<Variant, string> = {
  double: "border-t-[3px] border-double border-text", // opens a section
  thin: "border-t border-line", // between rows
  text: "border-t border-text", // closes a list
};

/** Section and list rules (components page: Rule). */
export function Rule({ variant = "thin", className }: { variant?: Variant; className?: string }) {
  return <hr className={cn("m-0 h-0 border-0", variants[variant], className)} />;
}

/** The printed-book double rule that opens a section. */
export function DoubleRule({ className }: { className?: string }) {
  return <Rule variant="double" className={className} />;
}
