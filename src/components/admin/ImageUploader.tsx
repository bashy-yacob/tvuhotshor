"use client";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { uploadImage } from "@/actions/media";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { FileDrop } from "@/components/ui/FileDrop";
import { Notice } from "@/components/ui/Notice";
import { copy } from "@/lib/copy";
import type { MediaItem } from "@/lib/media";
import { ALT_MAX, IMAGE_MIME, altSchema, checkImageFile } from "@/lib/validation/media";
import { scaleImageForUpload } from "./scale-image";

type Pending = { key: string; file: File; preview: string; alt: string; altError?: string; fileError?: string };

let counter = 0;

/**
 * Choose or drop images, write the alt text of each (required, spec 2.4), then upload them.
 * Each image is scaled in the browser and sent on its own, so one failure does not stop the rest.
 */
export function ImageUploader({ onUploaded }: { onUploaded: (item: MediaItem) => void }) {
  const [pending, setPending] = useState<Pending[]>([]);
  const [dropError, setDropError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const id = useId();
  const m = copy.media;

  // Preview URLs are freed when their image leaves the list, and all of them when the uploader goes away.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  const drop = (key: string) =>
    setPending((list) =>
      list.filter((x) => {
        if (x.key !== key) return true;
        URL.revokeObjectURL(x.preview);
        previews.current.delete(x.preview);
        return false;
      }),
    );

  function addFiles(files: File[]) {
    const errors: string[] = [];
    const added: Pending[] = [];
    for (const file of files) {
      const problem = checkImageFile(file);
      if (problem) errors.push(`${file.name}: ${problem}`);
      else {
        const preview = URL.createObjectURL(file);
        previews.current.add(preview);
        added.push({ key: `p${++counter}`, file, preview, alt: "" });
      }
    }
    setDropError(errors.length ? errors.join(" · ") : undefined);
    if (added.length) setPending((list) => [...list, ...added]);
  }

  const update = (key: string, patch: Partial<Pending>) => setPending((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  async function uploadAll() {
    setFormError(undefined);
    // Alt text first, for all of them, so every missing one is marked at once.
    let missing = false;
    const checked = pending.map((p) => {
      const result = altSchema.safeParse(p.alt);
      if (!result.success) missing = true;
      return { ...p, altError: result.success ? undefined : result.error.issues[0]!.message };
    });
    setPending(checked);
    if (missing) {
      document.getElementById(`${id}-${checked.find((p) => p.altError)!.key}`)?.focus();
      return;
    }

    setBusy(true);
    try {
      for (const p of checked) {
        const data = new FormData();
        data.set("alt", p.alt);
        data.set("file", await scaleImageForUpload(p.file));
        const result = await uploadImage(data);
        if (result.ok && result.item) {
          onUploaded(result.item);
          drop(p.key);
        } else {
          update(p.key, { altError: result.fieldErrors?.alt, fileError: result.fieldErrors?.file ?? result.error });
        }
      }
    } catch (error) {
      console.error(error);
      setFormError(copy.validation.serverError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <FileDrop accept={IMAGE_MIME.join(",")} onFiles={addFiles} disabled={busy} error={dropError} />
      {pending.length > 0 && (
        <section aria-labelledby={`${id}-title`} className="flex flex-col gap-4">
          <h3 id={`${id}-title`} className="m-0 font-heading text-panel-title">
            {m.pendingTitle}
          </h3>
          {formError && <Notice tone="error">{formError}</Notice>}
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {pending.map((p) => {
              const inputId = `${id}-${p.key}`;
              return (
                <li key={p.key} className="flex flex-wrap items-start gap-4 border border-line bg-paper p-4">
                  <div className="relative size-28 shrink-0 overflow-hidden border border-line bg-surface">
                    <Image src={p.preview} alt="" fill unoptimized sizes="112px" className="object-contain" />
                  </div>
                  <div className="flex min-w-60 flex-1 flex-col gap-2">
                    <Field label={m.alt} htmlFor={inputId} error={p.altError} hint={m.altHint}>
                      <TextInput
                        id={inputId}
                        value={p.alt}
                        maxLength={ALT_MAX}
                        disabled={busy}
                        aria-invalid={p.altError ? true : undefined}
                        aria-describedby={p.altError ? `${inputId}-error` : `${inputId}-hint`}
                        onChange={(e) => update(p.key, { alt: e.target.value, altError: undefined })}
                      />
                    </Field>
                    {p.fileError && (
                      <p role="alert" className="m-0 font-semibold text-error">
                        {p.fileError}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() => drop(p.key)}
                  >
                    {m.remove}
                  </Button>
                </li>
              );
            })}
          </ul>
          <div>
            <Button onClick={uploadAll} disabled={busy} className="min-w-50">
              {busy ? m.uploading : m.upload}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
