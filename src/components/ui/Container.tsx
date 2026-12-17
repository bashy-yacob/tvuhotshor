import type { ComponentPropsWithoutRef } from "react";
import { cn } from "./cn";

/** Centered content column, 1200px max (spec 2.3), 24px side padding (20px on phones). */
export function Container({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={cn("mx-auto w-full max-w-content px-5 sm:px-6", className)} {...props} />;
}

/** Reading column, 720px max (articles, about, legal pages). */
export function ReadingColumn({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={cn("mx-auto w-full max-w-reading", className)} {...props} />;
}
