"use client";
import { Check, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "./cn";

type Props = {
  message: string;
  /** Changes on every new result (e.g. the server's `at`), so the same message shows again. */
  signal?: number;
  tone?: "success" | "error";
  /** spec 6.0: "נשמר" stays for 3 seconds. */
  durationMs?: number;
};

/**
 * A short message at the bottom of the screen (components page: Toast). The live region is always
 * in the page, so a screen reader announces the text when it appears.
 */
export function Toast({ message, signal, tone = "success", durationMs = 3000 }: Props) {
  // Visible from the moment a new signal arrives until its timer marks it as done.
  const [doneFor, setDoneFor] = useState<number | undefined>(undefined);
  const visible = signal !== undefined && doneFor !== signal;

  useEffect(() => {
    if (signal === undefined) return;
    const timer = setTimeout(() => setDoneFor(signal), durationMs);
    return () => clearTimeout(timer);
  }, [signal, durationMs]);

  const Icon = tone === "success" ? Check : X;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      {visible && (
        <div
          className={cn(
            "inline-flex min-h-14 items-center gap-2.5 px-5.5 text-toast font-bold",
            tone === "success" ? "bg-success text-on-accent" : "bg-error text-on-accent",
          )}
        >
          <Icon aria-hidden="true" className="size-5.5 shrink-0" />
          {message}
        </div>
      )}
    </div>
  );
}
