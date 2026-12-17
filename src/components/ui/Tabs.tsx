import Link from "next/link";
import { cn } from "./cn";

export type TabItem = { href: string; label: string; current?: boolean };

/**
 * Filter tabs with an underline (components page: Tabs). Books and articles only;
 * the shiurim page has no tabs (spec 4.3). The page decides which tab is current.
 */
export function Tabs({ items, label, className }: { items: TabItem[]; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={cn("flex flex-wrap gap-x-7.5 border-b border-line", className)}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.current ? "page" : undefined}
          className={cn(
            "inline-flex min-h-12 items-center border-b-2 font-heading text-tab no-underline",
            item.current ? "border-accent font-bold text-accent" : "border-transparent hover:opacity-85",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
