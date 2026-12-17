"use client";
import { useEffect, useId, useRef } from "react";
import { copy } from "@/lib/copy";
import { Button } from "./Button";

type Props = {
  open: boolean;
  /** The item's name, shown as „{name}” (spec 6.0). */
  name: string;
  onConfirm: () => void;
  onCancel: () => void;
  pending?: boolean;
  /** Replaces "אי אפשר לבטל את הפעולה." when the delete has a consequence to explain. */
  body?: string;
};

/**
 * "למחוק את „{שם}”? אי אפשר לבטל את הפעולה." (spec 6.0; components page: ConfirmDialog).
 * A native modal <dialog>: focus stays inside, Escape cancels. Focus starts on "ביטול",
 * so Enter never deletes by accident.
 */
export function ConfirmDialog({ open, name, onConfirm, onCancel, pending = false, body }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const f = copy.admin.form;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal(); // focuses the autoFocus button: "ביטול"
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onCancel();
      }}
      className="m-auto w-[min(480px,calc(100vw-32px))] border-0 border-t-4 border-error bg-paper p-0 text-text backdrop:bg-text/45"
    >
      <div className="px-8 py-7.5">
        <h2 id={titleId} className="m-0 mb-2.5 font-heading text-dialog-title leading-snug">
          {f.deleteTitle(name)}
        </h2>
        <p className="m-0 mb-6 text-base">{body ?? f.deleteBody}</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="danger" onClick={onConfirm} disabled={pending} className="min-w-35">
            {f.delete}
          </Button>
          <Button autoFocus variant="secondary" onClick={onCancel} disabled={pending}>
            {f.cancel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
