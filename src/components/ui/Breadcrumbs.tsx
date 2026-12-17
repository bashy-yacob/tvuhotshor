import Link from "next/link";
import { cn } from "./cn";

export type Crumb = { href?: string; label: string };

/** Breadcrumbs (components page). The last item is the current page and is not a link. */
export function Breadcrumbs({ items, label, className }: { items: Crumb[]; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={cn("text-md text-muted", className)}>
      <ol className="m-0 flex list-none flex-wrap gap-x-2.5 gap-y-1 p-0">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="inline-flex items-center gap-x-2.5">
              {last || !item.href ? (
                <span aria-current={last ? "page" : undefined} className="inline-flex min-h-touch items-center">
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className="inline-flex min-h-touch items-center no-underline hover:underline">
                  {item.label}
                </Link>
              )}
              {!last && <span aria-hidden="true">›</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
