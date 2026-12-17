import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { copy } from "@/lib/copy";

/** Text logo (spec 3.2). [open] the institute's emblem will sit beside the name. */
export function Logo({ size = "desktop", onClick }: { size?: "desktop" | "mobile"; onClick?: () => void }) {
  return (
    <Link
      href="/"
      aria-label={copy.header.logoLabel}
      onClick={onClick}
      className="flex flex-col items-center px-2 leading-[1.1] no-underline"
    >
      <span className={cn("font-title text-accent", size === "desktop" ? "text-logo" : "text-logo-mobile")}>
        {copy.site.name}
      </span>
      <span className={cn("mt-1 whitespace-nowrap text-muted", size === "desktop" ? "text-xs" : "text-2xs")}>
        {copy.site.tagline}
      </span>
    </Link>
  );
}
