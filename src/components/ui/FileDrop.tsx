"use client";
import { Upload } from "lucide-react";
import { useId, useRef, useState } from "react";
import { copy } from "@/lib/copy";
import { Button } from "./Button";
import { cn } from "./cn";

type Props = {
  onFiles: (files: File[]) => void;
  /** e.g. "image/jpeg,image/png,image/webp" */
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  /** Error under the area, linked with aria-describedby. */
  error?: string;
  className?: string;
};

/**
 * Drop files here, or choose them (components page: FileDrop). The button opens a real file input,
 * so it works with the keyboard; dragging is an extra, not the only way.
 */
export function FileDrop({ onFiles, accept, multiple = true, disabled = false, error, className }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const errorId = useId();
  const m = copy.media;

  return (
    <div className={className}>
      <div
        onDragOver={(e) => {
          if (disabled) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!disabled && e.dataTransfer.files.length) onFiles(Array.from(e.dataTransfer.files));
        }}
        className={cn(
          "flex flex-col items-center gap-2.5 border-2 border-dashed border-muted bg-surface p-7 text-center",
          over && "border-accent bg-paper",
        )}
      >
        <Upload aria-hidden="true" className="size-7 text-muted" />
        <span>{m.dropHint}</span>
        <Button
          variant="secondary"
          size="sm"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          aria-describedby={error ? errorId : undefined}
        >
          {m.choose}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          hidden
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (files.length) onFiles(files);
          }}
        />
      </div>
      {error && (
        <p id={errorId} role="alert" className="m-0 mt-2 font-semibold text-error">
          {error}
        </p>
      )}
    </div>
  );
}
