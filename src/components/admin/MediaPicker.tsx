"use client";
import { X } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { listImagesForPicker } from "@/actions/media";
import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/Field";
import { copy } from "@/lib/copy";
import type { MediaItem } from "@/lib/media";
import { ImageUploader } from "./ImageUploader";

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
const SEARCH_DELAY_MS = 300;

export function MediaPicker({ name, label, value, onChange, error }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  // The search runs 300ms after the last keystroke, not on every one.
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{ items: MediaItem[]; total: number; pageSize: number }>();
  const [loading, startLoad] = useTransition();
  const id = useId();
  const m = copy.media;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(q), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    if (!open) return;
    startLoad(async () => setResult(await listImagesForPicker(query, page)));
  }, [open, query, page]);

  function choose(item: MediaItem) {
    onChange(item);
    setOpen(false);
  }

  const pages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;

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

      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        onClose={() => setOpen(false)}
        className="m-auto max-h-[90vh] w-[min(960px,calc(100vw-24px))] border-0 border-t-4 border-accent bg-bg p-0 text-text backdrop:bg-text/45"
      >
        {open && (
          <div className="flex flex-col gap-5 p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 id={`${id}-title`} className="m-0 font-heading text-panel-title">
                {m.pickTitle}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={m.close}
                className="inline-flex size-touch cursor-pointer items-center justify-center text-text"
              >
                <X aria-hidden="true" className="size-6" />
              </button>
            </div>

            <ImageUploader onUploaded={choose} />

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-q`} className="text-label font-bold">
                {m.searchLabel}
              </label>
              <TextInput
                id={`${id}-q`}
                type="search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div aria-busy={loading} aria-live="polite">
              {result && result.items.length === 0 ? (
                <p className="m-0 text-muted">{q ? m.noResults : m.empty}</p>
              ) : (
                <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-3 p-0">
                  {result?.items.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => choose(item)}
                        aria-label={m.choose1(item.alt)}
                        aria-pressed={value?.id === item.id}
                        className="relative block aspect-square w-full cursor-pointer overflow-hidden border border-line bg-surface aria-pressed:border-[3px] aria-pressed:border-accent"
                      >
                        <Image src={item.src} alt="" fill sizes="130px" className="object-contain" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {pages > 1 && (
              <div className="flex items-center justify-between gap-4">
                <Button variant="secondary" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
                  {copy.admin.pagination.prev}
                </Button>
                <span className="text-muted">{copy.admin.pagination.page(page, pages)}</span>
                <Button variant="secondary" size="sm" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)}>
                  {copy.admin.pagination.next}
                </Button>
              </div>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
