import type { ReactNode } from "react";
import { cn } from "./cn";

export type StatusTone = "accent" | "gold" | "success" | "muted" | "error";

const tones: Record<StatusTone, string> = {
  accent: "text-accent",
  gold: "text-gold",
  success: "text-success",
  muted: "text-muted",
  error: "text-error",
};

/**
 * A status label (components page: StatusTag): square, framed in its own color, never a pill.
 * The text comes from lib/copy.ts (order statuses: spec 5.3; article: draft / published).
 */
export function StatusTag({ tone = "accent", children, className }: { tone?: StatusTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-block border border-current px-2.5 py-0.5 text-sm font-bold whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}
