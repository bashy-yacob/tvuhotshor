import { X } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "./cn";

type FieldProps = {
  label: ReactNode;
  htmlFor: string;
  /** Shown under the field, in red, with an icon. The control gets aria-describedby `${htmlFor}-error`. */
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** A label above a control, and the error under it (components page: Field). */
export function Field({ label, htmlFor, error, hint, className, children }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-label font-bold">
        {label}
      </label>
      {children}
      {hint && !error && (
        <span id={`${htmlFor}-hint`} className="text-md text-muted">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${htmlFor}-error`} className="flex items-center gap-1.5 text-md font-semibold text-error">
          <X aria-hidden="true" className="size-4 shrink-0" />
          {error}
        </span>
      )}
    </div>
  );
}

const control =
  "w-full rounded-btn border border-muted bg-paper px-3.5 text-base text-text aria-invalid:border-[1.5px] aria-invalid:border-error";

/** A text input. Pass aria-invalid and aria-describedby when its Field has an error. */
export function TextInput({ className, type = "text", ...props }: ComponentPropsWithoutRef<"input">) {
  return <input type={type} className={cn(control, "min-h-12.5", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentPropsWithoutRef<"select">) {
  return <select className={cn(control, "min-h-12.5 cursor-pointer", className)} {...props} />;
}

type TextareaProps = ComponentPropsWithoutRef<"textarea"> & {
  /** Current length, shown as a counter under the field together with maxLength. */
  count?: number;
};

/** A long text field with a character counter (components page: Textarea). */
export function Textarea({ className, count, maxLength, ...props }: TextareaProps) {
  return (
    <>
      <textarea
        maxLength={maxLength}
        className={cn(control, "min-h-40 resize-y py-3 leading-[1.7]", className)}
        {...props}
      />
      {maxLength !== undefined && count !== undefined && (
        <span dir="ltr" className="self-end text-md text-muted">
          {count}/{maxLength}
        </span>
      )}
    </>
  );
}
