"use client";
import { Trash2 } from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";
import { deleteImage, updateAlt } from "@/actions/media";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field, TextInput } from "@/components/ui/Field";
import { ThumbGrid, ThumbItem } from "@/components/ui/ThumbGrid";
import { Toast } from "@/components/ui/Toast";
import { copy } from "@/lib/copy";
import type { MediaItem } from "@/lib/media";
import { ImageUploader } from "./ImageUploader";
import { ALT_MAX } from "@/lib/validation/media";

type Feedback = { message: string; tone: "success" | "error"; at: number };

/** The grid of the media library (spec 6.11): alt text editing, and delete with confirmation. */
export function MediaGrid({ items }: { items: MediaItem[] }) {
  const [toDelete, setToDelete] = useState<MediaItem | null>(null);
  const [feedback, setFeedback] = useState<Feedback>();
  const [deleting, startDelete] = useTransition();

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
      <ThumbGrid label={copy.media.title}>
        {items.map((item) => (
          <ThumbItem
            key={item.id}
            image={<Image src={item.src} alt={item.alt} fill sizes="(min-width: 1024px) 200px, 45vw" className="object-contain" />}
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

/** The upload area on the media page. The list itself refreshes from the server after each upload. */
export function MediaUpload() {
  const [at, setAt] = useState<number>();
  return (
    <>
      <ImageUploader onUploaded={() => setAt(Date.now())} />
      <Toast message={copy.admin.form.saved} signal={at} />
    </>
  );
}
