"use client";
import { X } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { imageDetails } from "@/actions/media";
import { Button } from "@/components/ui/Button";
import { copy } from "@/lib/copy";
import { formatBytes } from "@/lib/format";
import type { MediaDetails, MediaItem } from "@/lib/media";

type Props = {
  /** The image to show; null = closed. Shown at once, the details load after. */
  item: MediaItem | null;
  onClose: () => void;
  /** In the picker: "בחירת התמונה". */
  onChoose?: (item: MediaItem) => void;
};

/**
 * The enlarged view of 6.11: the image at full size (fitted to the screen), its alt text,
 * dimensions, file size, upload date and where it is used. A native modal <dialog>:
 * Escape and the close button close it, and focus goes back to the image that opened it.
 */
export function MediaDetailsDialog({ item, onClose, onChoose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const [details, setDetails] = useState<MediaDetails | null>(null);
  const [failedFor, setFailedFor] = useState<string>();
  const d = copy.media.details;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (item && !dialog.open) {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
    } else if (!item && dialog.open) {
      dialog.close();
    }
  }, [item]);

  useEffect(() => {
    if (!item) return;
    let current = true;
    imageDetails(item.id)
      .then((result) => {
        if (!current) return;
        if (result) setDetails(result);
        else setFailedFor(item.id);
      })
      .catch(() => current && setFailedFor(item.id));
    return () => {
      current = false;
    };
  }, [item]);

  // Only the details of the image on screen count; a late answer for another image is ignored.
  const shown = details && item && details.id === item.id ? details : null;

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => {
        onClose();
        opener.current?.focus();
      }}
      className="m-auto max-h-[94vh] w-[min(1100px,calc(100vw-24px))] border-0 border-t-4 border-accent bg-bg p-0 text-text backdrop:bg-text/60"
    >
      {item && (
        <div className="flex flex-col gap-5 p-5 lg:flex-row lg:p-6">
          <div className="relative h-[55vh] min-w-0 flex-1 border border-line bg-surface lg:h-[80vh]">
            <Image src={item.src} alt={item.alt} fill sizes="(min-width: 1024px) 760px, 100vw" className="object-contain" />
          </div>
          <div className="flex w-full flex-col gap-4 lg:w-80 lg:flex-none">
            <div className="flex items-start justify-between gap-3">
              <h2 id={titleId} className="m-0 font-heading text-panel-title">
                {d.title}
              </h2>
              <button
                type="button"
                autoFocus
                onClick={() => ref.current?.close()}
                aria-label={copy.media.close}
                className="-mt-2 -me-2 inline-flex size-touch flex-none cursor-pointer items-center justify-center text-text"
              >
                <X aria-hidden="true" className="size-6" />
              </button>
            </div>
            <dl className="m-0 flex flex-col gap-3">
              <Row term={copy.media.alt}>{item.alt}</Row>
              {item.width && item.height ? <Row term={d.dimensions}>{d.dimensionsValue(item.width, item.height)}</Row> : null}
              {shown && (
                <>
                  <Row term={d.size}>
                    <bdi>{formatBytes(shown.sizeBytes)}</bdi>
                  </Row>
                  <Row term={d.uploaded}>{shown.uploaded}</Row>
                  <Row term={d.usedIn}>
                    {shown.places.length ? (
                      <ul className="m-0 flex list-none flex-col gap-1 p-0">
                        {shown.places.map((place) => (
                          <li key={place}>{place}</li>
                        ))}
                      </ul>
                    ) : (
                      d.notUsed
                    )}
                  </Row>
                </>
              )}
            </dl>
            {failedFor === item.id && !shown && (
              <p role="alert" className="m-0 font-semibold text-error">
                {copy.validation.serverError}
              </p>
            )}
            {onChoose && (
              <Button onClick={() => onChoose(item)} className="mt-auto self-start">
                {d.chooseThis}
              </Button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}

function Row({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-line pb-3">
      <dt className="text-md font-bold text-muted">{term}</dt>
      <dd className="m-0 break-words">{children}</dd>
    </div>
  );
}
