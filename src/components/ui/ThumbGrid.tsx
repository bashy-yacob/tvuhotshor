import type { ReactNode } from "react";
import { cn } from "./cn";

/** A grid of thumbnails (components page: ThumbGrid). Children are ThumbItem. */
export function ThumbGrid({ children, label, className }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <ul aria-label={label} className={cn("m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-4 p-0", className)}>
      {children}
    </ul>
  );
}

type ItemProps = {
  /** The picture itself (next/image), filling a square frame. */
  image: ReactNode;
  children?: ReactNode;
  className?: string;
};

/** One thumbnail: a square frame on the surface color, and what goes under it (alt text, actions). */
export function ThumbItem({ image, children, className }: ItemProps) {
  return (
    <li className={cn("flex flex-col gap-2", className)}>
      <div className="relative aspect-square overflow-hidden border border-line bg-surface">{image}</div>
      {children}
    </li>
  );
}
