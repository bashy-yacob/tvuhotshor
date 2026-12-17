"use client";
import { Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { deleteImage, updateAlt } from "@/actions/media";
import { moveImages } from "@/actions/media-folders";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field, Select, TextInput } from "@/components/ui/Field";
import { ThumbGrid, ThumbItem } from "@/components/ui/ThumbGrid";
import { Toast } from "@/components/ui/Toast";
import { copy } from "@/lib/copy";
import type { MediaFolderItem, MediaItem } from "@/lib/media";
import { ImageUploader } from "./ImageUploader";
import { MediaDetailsDialog } from "./MediaDetailsDialog";
import { ALT_MAX } from "@/lib/validation/media";

type Feedback = { message: string; tone: "success" | "error"; at: number };

type GridProps = {
  items: MediaItem[];
  folders: MediaFolderItem[];
};

/**
 * The grid of the media library (spec 6.11): the enlarged view on click, alt text editing,
 * delete with confirmation, and marking images to move them to a folder (this page only).
 */
export function MediaGrid({ items, folders }: GridProps) {
  const [toDelete, setToDelete] = useState<MediaItem | null>(null);
  const [viewing, setViewing] = useState<MediaItem | null>(null);
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set());
  const [feedback, setFeedback] = useState<Feedback>();
  const [deleting, startDelete] = useTransition();
  const s = copy.media.select;

  // Marks only count for images on this page (the page can change under them after a move).
  const visible = new Set(items.map((i) => i.id));
  const selected = [...marked].filter((id) => visible.has(id));
  const toggle = (id: string, on: boolean) =>
    setMarked((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  function confirmDelete() {
    const item = toDelete;
    if (!item) return;
    startDelete(async () => {
      const result = await deleteImage(item.id);
      setToDelete(null);
      // spec 6.11: deleting an image in use is blocked, and the message says where it is used.
      setFeedback(result.ok ? undefined : { message: result.error ?? copy.validation.serverError, tone: "error", at: Date.now() });
    });
  }

  return (
    <>
      <MoveBar
        folders={folders}
        selected={selected}
        allMarked={selected.length === items.length}
        onMarkAll={(on) => setMarked(on ? new Set(items.map((i) => i.id)) : new Set())}
        onMoved={(n) => {
          setMarked(new Set());
          setFeedback({ message: s.moved(n), tone: "success", at: Date.now() });
        }}
        onError={(message) => setFeedback({ message, tone: "error", at: Date.now() })}
      />
      <ThumbGrid label={copy.media.title}>
        {items.map((item) => (
          <ThumbItem
            key={item.id}
            image={
              <>
                <button
                  type="button"
                  onClick={() => setViewing(item)}
                  aria-label={copy.media.details.open(item.alt)}
                  className="absolute inset-0 cursor-zoom-in"
                >
                  <Image src={item.src} alt="" fill sizes="(min-width: 1024px) 200px, 45vw" className="object-contain" />
                </button>
                <label className="absolute top-0 start-0 flex size-touch cursor-pointer items-center justify-center bg-paper/90">
                  <input
                    type="checkbox"
                    checked={marked.has(item.id)}
                    onChange={(e) => toggle(item.id, e.target.checked)}
                    aria-label={s.one(item.alt)}
                    className="size-5 cursor-pointer accent-accent"
                  />
                </label>
              </>
            }
          >
            <AltEditor item={item} onSaved={() => setFeedback({ message: copy.admin.form.saved, tone: "success", at: Date.now() })} />
            <button
              type="button"
              onClick={() => setToDelete(item)}
              className="inline-flex min-h-touch cursor-pointer items-center gap-1.5 self-start font-semibold text-error hover:underline"
            >
              <Trash2 aria-hidden="true" className="size-4.5" />
              {copy.admin.form.delete}
              <span className="sr-only">: {item.alt}</span>
            </button>
          </ThumbItem>
        ))}
      </ThumbGrid>
      <MediaDetailsDialog item={viewing} onClose={() => setViewing(null)} />
      <ConfirmDialog
        open={toDelete !== null}
        name={toDelete?.alt ?? ""}
        pending={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
      {feedback && <Toast message={feedback.message} tone={feedback.tone} signal={feedback.at} durationMs={feedback.tone === "error" ? 8000 : 3000} />}
    </>
  );
}

type MoveBarProps = {
  folders: MediaFolderItem[];
  selected: string[];
  allMarked: boolean;
  onMarkAll: (on: boolean) => void;
  onMoved: (n: number) => void;
  onError: (message: string) => void;
};

/** Above the grid: "mark the whole page", how many are marked, and moving them to a folder (6.11). */
function MoveBar({ folders, selected, allMarked, onMarkAll, onMoved, onError }: MoveBarProps) {
  const s = copy.media.select;
  const id = useId();
  const [target, setTarget] = useState("none");
  const [moving, startMove] = useTransition();
  const pageBox = useRef<HTMLInputElement>(null);
  const some = selected.length > 0 && !allMarked;
  useEffect(() => {
    if (pageBox.current) pageBox.current.indeterminate = some;
  }, [some]);

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border border-line bg-paper px-5 py-3">
      <label className="inline-flex min-h-touch cursor-pointer items-center gap-2.5 font-semibold">
        <input
          ref={pageBox}
          type="checkbox"
          checked={allMarked && selected.length > 0}
          onChange={(e) => onMarkAll(e.target.checked)}
          className="size-5 cursor-pointer accent-accent"
        />
        {s.page}
      </label>
      <span className="text-muted" aria-live="polite">
        {selected.length > 0 ? s.count(selected.length) : ""}
      </span>
      <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto sm:flex-nowrap md:ms-auto">
        <label htmlFor={`${id}-to`} className="font-semibold">
          {s.moveTo}
        </label>
        <div className="w-full sm:w-56">
          <Select id={`${id}-to`} value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="none">{copy.media.folders.none}</option>
            {folders.map((folder) => (
              <option key={folder.id} value={folder.id}>
                {folder.name}
              </option>
            ))}
          </Select>
        </div>
        <Button
          variant="secondary"
          disabled={selected.length === 0 || moving}
          onClick={() =>
            startMove(async () => {
              const result = await moveImages(selected, target === "none" ? null : target);
              if (result.ok) onMoved(result.moved ?? 0);
              else onError(result.error ?? copy.validation.serverError);
            })
          }
        >
          {s.move}
        </Button>
      </div>
    </div>
  );
}

function AltEditor({ item, onSaved }: { item: MediaItem; onSaved: () => void }) {
  const [value, setValue] = useState(item.alt);
  const [error, setError] = useState<string>();
  const [saving, startSave] = useTransition();
  const id = `alt-${item.id}`;
  const dirty = value.trim() !== item.alt;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        startSave(async () => {
          const result = await updateAlt(item.id, value);
          if (result.ok) {
            setError(undefined);
            onSaved();
          } else {
            setError(result.fieldErrors?.alt ?? result.error);
          }
        });
      }}
      className="flex flex-col gap-2"
    >
      <Field label={copy.media.alt} htmlFor={id} error={error}>
        <TextInput
          id={id}
          value={value}
          maxLength={ALT_MAX}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="min-h-touch text-md"
        />
      </Field>
      {dirty && (
        <Button type="submit" size="sm" disabled={saving} className="self-start">
          {copy.media.saveAlt}
        </Button>
      )}
    </form>
  );
}

/** The upload area on the media page, into the open folder. The list refreshes from the server after each upload. */
export function MediaUpload({ folderId }: { folderId: string | null }) {
  const [at, setAt] = useState<number>();
  return (
    <>
      <ImageUploader folderId={folderId} onUploaded={() => setAt(Date.now())} />
      <Toast message={copy.admin.form.saved} signal={at} />
    </>
  );
}
