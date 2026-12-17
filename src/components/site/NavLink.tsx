"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";
import { isCurrent } from "./nav";

type Props = {
  href: string;
  children: ReactNode;
  className?: string;
  /** Classes added when this is the current page. */
  currentClassName?: string;
  onClick?: () => void;
};

/** Menu link that marks the current page with aria-current="page" (spec 3.2). */
export function NavLink({ href, children, className, currentClassName, onClick }: Props) {
  const pathname = usePathname();
  const current = isCurrent(pathname, href);
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn(className, current && currentClassName)}
      onClick={onClick}
    >
      {children}
    </Link>
  );
}
