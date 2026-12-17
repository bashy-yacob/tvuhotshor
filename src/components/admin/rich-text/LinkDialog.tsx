"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { copy } from "@/lib/copy";
import { isAllowedHref } from "@/lib/validation/rich-text";

type Props = {
  open: boolean;
  initialHref: string;
  hasLink: boolean;
  onSave: (href: string) => void;
  onRemove: () => void;
  onClose: () => void;
};

/**
 * Add, change or remove a link (spec 6.7). Allowed: https, http, mailto, tel, or a page of the site ("/...").
 * Not a <form>: the editor already sits inside the page's form, and forms cannot nest.
 */
export function LinkDialog({ open, initialHref, hasLink, onSave, onRemove, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const t = copy.richText.link;
  const [href, setHref] = useState(initialHref);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setHref(initialHref);
      setError("");
      dialog.showModal(); // focuses the address field (autoFocus)
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, initialHref]);

  function save() {
    const value = href.trim();
    if (!isAllowedHref(value)) {
      setError(t.invalid);
      return;
    }
    onSave(value);
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[min(520px,calc(100vw-32px))] border-0 border-t-4 border-accent bg-paper p-0 text-text backdrop:bg-text/45"
    >
      {open && (
        <div className="flex flex-col gap-5 px-8 py-7">
          <h2 id={`${id}-title`} className="m-0 font-heading text-dialog-title leading-snug">
            {t.title}
          </h2>
          <Field label={t.href} htmlFor={`${id}-href`} hint={t.hint} error={error || undefined}>
            <TextInput
              id={`${id}-href`}
              dir="ltr"
              type="text"
              inputMode="url"
              autoFocus
              value={href}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-href-error` : `${id}-href-hint`}
              onChange={(e) => setHref(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  save();
                }
              }}
            />
          </Field>
          <div className="flex flex-wrap gap-3">
            <Button onClick={save}>{t.save}</Button>
            {hasLink && (
              <Button variant="secondary" onClick={onRemove}>
                {t.remove}
              </Button>
            )}
            <Button variant="secondary" onClick={onClose}>
              {t.cancel}
            </Button>
          </div>
        </div>
      )}
    </dialog>
  );
}
