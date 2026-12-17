"use client";
import Image from "next/image";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { copy } from "@/lib/copy";
import type { MediaItem } from "@/lib/media";
import { MediaLibraryDialog } from "./MediaLibraryDialog";

type Props = {
  /** Name of the hidden input that carries the media id (empty = no image). */
  name: string;
  label: string;
  value: MediaItem | null;
  onChange: (item: MediaItem | null) => void;
  error?: string;
};

/**
 * An image field in a dashboard form (spec 6.11): opens the same media library,
 * to choose an image or upload a new one. The form submits only the media id.
 */
export function MediaPicker({ name, label, value, onChange, error }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const m = copy.media;

  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-label`} className="text-label font-bold">
        {label}
      </span>
      <input type="hidden" name={name} value={value?.id ?? ""} />
      <div className="flex flex-wrap items-end gap-4">
        <div className="relative flex size-36 items-center justify-center overflow-hidden border border-line bg-surface text-center text-md text-muted">
          {value ? <Image src={value.src} alt={value.alt} fill sizes="144px" className="object-contain" /> : m.none}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" size="sm" onClick={() => setOpen(true)} aria-describedby={`${id}-label`}>
            {value ? m.replace : m.pick}
          </Button>
          {value && (
            <Button variant="secondary" size="sm" onClick={() => onChange(null)}>
              {m.clear}
            </Button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="m-0 font-semibold text-error">
          {error}
        </p>
      )}

      <MediaLibraryDialog open={open} onClose={() => setOpen(false)} onChoose={onChange} selectedId={value?.id} />
    </div>
  );
}
