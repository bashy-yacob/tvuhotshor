"use client";

import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "./cn";

type Props = {
  name: string;
  length?: number;
  /** Accessible name of each box, e.g. n => `ספרה ${n}`. */
  digitLabel: (n: number) => string;
  invalid?: boolean;
  describedBy?: string;
  autoFocus?: boolean;
};

/**
 * Six boxes for the login code (components page: OtpInput), left to right like the digits.
 * Typing moves to the next box, Backspace to the previous one, and pasting fills them all.
 * The form receives one value in a hidden input.
 */
export function OtpInput({ name, length = 6, digitLabel, invalid, describedBy, autoFocus }: Props) {
  const [digits, setDigits] = useState<string[]>(() => Array.from({ length }, () => ""));
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  const fill = (from: number, value: string) => {
    const clean = value.replace(/\D/g, "").slice(0, length - from);
    if (!clean) return;
    setDigits((prev) => {
      const next = [...prev];
      for (let i = 0; i < clean.length; i++) next[from + i] = clean[i] ?? "";
      return next;
    });
    boxes.current[Math.min(from + clean.length, length - 1)]?.focus();
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      e.preventDefault();
      setDigits((prev) => prev.map((d, j) => (j === i - 1 ? "" : d)));
      boxes.current[i - 1]?.focus();
    } else if (e.key === "ArrowLeft" && i > 0) {
      boxes.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < length - 1) {
      boxes.current[i + 1]?.focus();
    }
  };

  const onPaste = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    fill(i, e.clipboardData.getData("text"));
  };

  return (
    <div dir="ltr" className="flex justify-end gap-1.5 sm:gap-2">
      <input type="hidden" name={name} value={digits.join("")} />
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            boxes.current[i] = el;
          }}
          aria-label={digitLabel(i + 1)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoFocus={autoFocus && i === 0}
          maxLength={length}
          value={digit}
          onChange={(e) => {
            let value = e.target.value.replace(/\D/g, "");
            if (!value) {
              setDigits((prev) => prev.map((d, j) => (j === i ? "" : d)));
              return;
            }
            // A digit typed after an existing one replaces it; a longer value (autofill) fills onwards.
            if (digit && value.length === 2 && value.startsWith(digit)) value = value.slice(1);
            fill(i, value);
          }}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={(e) => onPaste(i, e)}
          onFocus={(e) => e.target.select()}
          className={cn(
            "min-h-14 w-11 rounded-btn sm:min-h-15 sm:w-13 border border-muted bg-paper p-0 text-center text-otp text-text",
            invalid && "border-[1.5px] border-error",
          )}
        />
      ))}
    </div>
  );
}
