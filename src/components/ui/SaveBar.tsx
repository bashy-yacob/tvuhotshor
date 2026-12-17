"use client";
import { copy } from "@/lib/copy";
import { Button } from "./Button";
import { cn } from "./cn";

type Props = {
  dirty: boolean;
  pending?: boolean;
  /** Puts the form back as it was loaded. Without it there is no "ביטול". */
  onReset?: () => void;
  label?: string;
  className?: string;
};

/**
 * The save row at the bottom of a form (spec 6.0; components page: SaveBar).
 * On a computer it also floats at the bottom of the screen while the form is long.
 * Exactly as wide as the form, so its top rule lines up with the form.
 */
export function SaveBar({ dirty, pending = false, onReset, label = copy.admin.form.save, className }: Props) {
  const f = copy.admin.form;
  return (
    <div
      className={cn(
        "mt-6 flex flex-wrap items-center gap-3 border-t-2 border-text bg-bg py-4 lg:sticky lg:bottom-0 lg:z-10",
        className,
      )}
    >
      <Button type="submit" disabled={pending} aria-disabled={pending} className="min-w-50">
        {label}
      </Button>
      {onReset && (
        <Button variant="secondary" onClick={onReset} disabled={!dirty || pending}>
          {f.cancel}
        </Button>
      )}
      {dirty && <span className="ms-auto text-md text-muted">{f.unsaved}</span>}
    </div>
  );
}
