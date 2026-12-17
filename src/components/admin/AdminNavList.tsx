"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";
import { copy } from "@/lib/copy";
import { adminNav, isAdminCurrent, type AdminCounts } from "./nav";

/** The menu items with their counters (spec 6.0). Shared by the sidebar and the mobile drawer. */
export function AdminNavList({ counts, onNavigate }: { counts: AdminCounts; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="m-0 list-none py-2.5 ps-0">
      {adminNav.map((item) => {
        const current = isAdminCurrent(pathname, item.href);
        const count = item.counter ? counts[item.counter] : 0;
        return (
          <li key={item.href} className={cn(item.separated && "mt-2.5 border-t border-line pt-2.5")}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex min-h-12 items-center justify-between gap-2 border-s-4 px-5 text-admin-nav no-underline",
                current ? "border-accent bg-surface font-bold text-accent" : "border-transparent text-text hover:bg-surface",
              )}
            >
              {item.label}
              {count > 0 && (
                <span
                  aria-label={copy.admin.newCount(count)}
                  className="inline-flex h-6.5 min-w-6.5 items-center justify-center rounded-full bg-accent px-1.75 text-sm font-bold text-on-accent"
                >
                  {count}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
