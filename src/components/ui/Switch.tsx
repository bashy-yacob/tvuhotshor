import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "./cn";

type Props = Omit<ComponentPropsWithoutRef<"input">, "type" | "role"> & { label: ReactNode };

/**
 * An on/off switch (components page: Switch). A real checkbox with role="switch", so it is
 * submitted with the form, works with the keyboard and is announced as on or off.
 * Off is drawn with the muted color, not a pale gray, so the control keeps 3:1 contrast.
 */
export function Switch({ label, className, id, ...props }: Props) {
  return (
    <label htmlFor={id} className={cn("inline-flex min-h-touch cursor-pointer items-center gap-3 text-base", className)}>
      <input id={id} type="checkbox" role="switch" className="peer sr-only" {...props} />
      <span
        aria-hidden="true"
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full border-2 border-muted bg-surface transition-colors",
          "after:absolute after:start-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-muted after:transition-all",
          "peer-checked:border-accent peer-checked:bg-accent peer-checked:after:start-5.5 peer-checked:after:bg-on-accent",
          "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus",
        )}
      />
      <span>{label}</span>
    </label>
  );
}
