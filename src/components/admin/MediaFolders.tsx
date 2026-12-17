"use client";
import { FolderPlus, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { createFolder, deleteFolder, renameFolder } from "@/actions/media-folders";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field, TextInput } from "@/components/ui/Field";
import { Toast } from "@/components/ui/Toast";
import type { FormResult } from "@/lib/admin/form-result";
import { mediaHref, type LibraryParams } from "@/lib/admin/media-href";
import { copy } from "@/lib/copy";
import type { MediaFolderItem } from "@/lib/media";
import { FOLDER_NAME_MAX } from "@/lib/validation/media";

const f = copy.media.folders;

type ListProps = {
  folders: MediaFolderItem[];
  /** "all", "none" or a folder id. */
  current: string;
  /** The other filters, kept when moving between folders (the page goes back to 1). */
  params: Omit<LibraryParams, "folder" | "page">;
};

/** The folder list of the library (6.11): all images, those without a folder, then each folder. */
export function FolderList({ folders, current, params }: ListProps) {
  const entries = [
    { key: "all", name: f.all },
    { key: "none", name: f.none },
    ...folders.map((folder) => ({ key: folder.id, name: folder.name })),
  ];
  return (
    <div className="flex flex-col gap-3">
      <ul className="m-0 flex list-none flex-col p-0">
        {entries.map((entry) => (
          <li key={entry.key}>
            <Link
              href={mediaHref({ ...params, folder: entry.key })}
              aria-current={entry.key === current ? "page" : undefined}
              className="flex min-h-touch items-center border-s-4 border-transparent px-3 text-text no-underline hover:bg-surface aria-[current=page]:border-accent aria-[current=page]:bg-surface aria-[current=page]:font-bold aria-[current=page]:text-accent"
            >
              <span className="min-w-0 break-words">{entry.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      <CreateFolder params={params} />
    </div>
  );
}

function CreateFolder({ params }: { params: ListProps["params"] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)} className="self-start">
        <FolderPlus aria-hidden="true" className="size-4.5" />
        {f.create}
      </Button>
      <FolderNameDialog
        open={open}
        title={f.create}
        initial=""
        onClose={() => setOpen(false)}
        onSubmit={async (name) => {
          const result = await createFolder(name);
          // The new folder opens, so an upload goes straight into it.
          if (result.ok && result.id) router.push(mediaHref({ ...params, folder: result.id }));
          return result;
        }}
      />
    </>
  );
}

/** Above the grid when a folder is open: its name, rename and delete. */
export function FolderActions({ folder, params }: { folder: MediaFolderItem; params: ListProps["params"] }) {
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pending, startDelete] = useTransition();
  const [error, setError] = useState<{ message: string; at: number }>();
  const router = useRouter();

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <h2 className="m-0 font-heading text-panel-title">{f.current(folder.name)}</h2>
      <div className="flex flex-wrap gap-x-4">
        <button type="button" onClick={() => setRenaming(true)} className="inline-flex min-h-touch cursor-pointer items-center gap-1.5 font-semibold text-accent hover:underline">
          <Pencil aria-hidden="true" className="size-4.5" />
          {f.rename}
        </button>
        <button type="button" onClick={() => setDeleting(true)} className="inline-flex min-h-touch cursor-pointer items-center gap-1.5 font-semibold text-error hover:underline">
          <Trash2 aria-hidden="true" className="size-4.5" />
          {f.delete}
        </button>
      </div>
      <FolderNameDialog
        open={renaming}
        title={f.renameTitle}
        initial={folder.name}
        onClose={() => setRenaming(false)}
        onSubmit={(name) => renameFolder(folder.id, name)}
      />
      <ConfirmDialog
        open={deleting}
        name={folder.name}
        body={f.deleteBody}
        pending={pending}
        onCancel={() => setDeleting(false)}
        onConfirm={() =>
          startDelete(async () => {
            const result = await deleteFolder(folder.id);
            setDeleting(false);
            if (result.ok) router.push(mediaHref({ ...params, folder: "all" }));
            else setError({ message: result.error ?? copy.validation.serverError, at: Date.now() });
          })
        }
      />
      {error && <Toast message={error.message} tone="error" signal={error.at} durationMs={8000} />}
    </div>
  );
}

type NameDialogProps = {
  open: boolean;
  title: string;
  initial: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<FormResult>;
};

/** A small dialog with one field: the folder name (1 to 60 characters, unique). */
function FolderNameDialog({ open, title, initial, onClose, onSubmit }: NameDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      onClose={() => {
        setName(initial);
        setError(undefined);
        onClose();
      }}
      className="m-auto w-[min(480px,calc(100vw-32px))] border-0 border-t-4 border-accent bg-paper p-0 text-text backdrop:bg-text/45"
    >
      {open && (
        <form
          className="flex flex-col gap-5 px-8 py-7.5"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const result = await onSubmit(name);
              if (result.ok) ref.current?.close();
              else setError(result.fieldErrors?.name ?? result.error ?? copy.validation.serverError);
            });
          }}
        >
          <h2 id={`${id}-title`} className="m-0 font-heading text-dialog-title leading-snug">
            {title}
          </h2>
          <Field label={f.name} htmlFor={`${id}-name`} error={error}>
            <TextInput
              id={`${id}-name`}
              autoFocus
              value={name}
              maxLength={FOLDER_NAME_MAX}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-name-error` : undefined}
            />
          </Field>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={pending} className="min-w-35">
              {copy.admin.form.save}
            </Button>
            <Button variant="secondary" disabled={pending} onClick={() => ref.current?.close()}>
              {copy.admin.form.cancel}
            </Button>
          </div>
        </form>
      )}
    </dialog>
  );
}
