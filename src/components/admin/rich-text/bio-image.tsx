"use client";
import { Node, NodeViewWrapper, ReactNodeViewRenderer, mergeAttributes, type NodeViewProps } from "@tiptap/react";
import { Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useState } from "react";
import { imageDetails } from "@/actions/media";
import { TextInput } from "@/components/ui/Field";
import { copy } from "@/lib/copy";
import type { MediaItem } from "@/lib/media";
import { CAPTION_MAX } from "@/lib/validation/rich-text";

export type BioImageOptions = {
  /** The images the editor already knows (from the page, or chosen now), by media id. */
  lookup: (mediaId: string) => MediaItem | undefined;
  remember: (item: MediaItem) => void;
};

/**
 * An image inside the biography (spec 4.2): a media id from the library, an optional caption
 * up to 120 characters, and a size. The alt text stays in the library and is not stored here.
 * Only the biography editor registers this node, so other editors cannot hold one, even by paste.
 */
export const BioImage = Node.create<BioImageOptions>({
  name: "bioImage",
  group: "block",
  atom: true,
  draggable: false,
  selectable: true,

  addOptions() {
    return { lookup: () => undefined, remember: () => {} };
  },

  addAttributes() {
    return {
      mediaId: { default: null, parseHTML: (el) => el.getAttribute("data-media-id") },
      caption: { default: null, parseHTML: (el) => el.getAttribute("data-caption") },
      size: { default: "half", parseHTML: (el) => (el.getAttribute("data-size") === "full" ? "full" : "half") },
    };
  },

  // Only our own copy and paste inside the biography: a figure made by this node.
  parseHTML() {
    return [{ tag: "figure[data-bio-image]" }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      "figure",
      mergeAttributes(HTMLAttributes, {
        "data-bio-image": "",
        "data-media-id": node.attrs.mediaId,
        "data-caption": node.attrs.caption ?? "",
        "data-size": node.attrs.size,
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(BioImageView);
  },
});

function BioImageView({ node, updateAttributes, deleteNode, extension, selected }: NodeViewProps) {
  const options = extension.options as BioImageOptions;
  const mediaId = node.attrs.mediaId as string | null;
  const [item, setItem] = useState<MediaItem | null | undefined>(() => (mediaId ? options.lookup(mediaId) : null));
  const id = useId();
  const t = copy.richText.image;
  const half = node.attrs.size === "half";
  const caption = (node.attrs.caption as string | null) ?? "";

  // An image the page did not send (pasted from elsewhere in the biography): ask the library once.
  useEffect(() => {
    if (!mediaId || item !== undefined) return;
    let live = true;
    imageDetails(mediaId).then((found) => {
      if (!live) return;
      if (found) options.remember(found);
      setItem(found ?? null);
    });
    return () => {
      live = false;
    };
  }, [mediaId, item, options]);

  return (
    <NodeViewWrapper
      as="figure"
      data-size={half ? "half" : "full"}
      className={selected ? "outline-3 outline-offset-2 outline-focus" : undefined}
    >
      <div contentEditable={false} className="flex flex-col gap-3">
        {item ? (
          <Image
            src={item.src}
            alt={item.alt}
            width={item.width ?? 1200}
            height={item.height ?? 800}
            sizes="(min-width: 1024px) 360px, 100vw"
            className="block h-auto w-full"
            draggable={false}
          />
        ) : (
          <p className="m-0 border border-dashed border-muted p-4 text-muted">{item === null ? t.missing : "…"}</p>
        )}

        {/* The image's own settings: caption, size, remove. */}
        <fieldset className="m-0 flex flex-col gap-3 border border-line bg-surface p-3">
          <legend className="sr-only">{t.settings}</legend>
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-caption`} className="text-label font-bold">
              {t.caption}
            </label>
            <TextInput
              id={`${id}-caption`}
              value={caption}
              maxLength={CAPTION_MAX}
              aria-describedby={`${id}-caption-hint`}
              onChange={(e) => updateAttributes({ caption: e.target.value || null })}
              onKeyDown={(e) => {
                // Enter must not reach the editor (it would split the text) or submit the form.
                if (e.key === "Enter") e.preventDefault();
              }}
            />
            <span id={`${id}-caption-hint`} className="text-md text-muted">
              {t.captionHint}
            </span>
          </div>
          <div role="radiogroup" aria-label={t.size} className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span aria-hidden="true" className="text-label font-bold">
              {t.size}
            </span>
            {(["half", "full"] as const).map((size) => (
              <label key={size} className="inline-flex min-h-touch cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name={`${id}-size`}
                  value={size}
                  checked={node.attrs.size === size}
                  onChange={() => updateAttributes({ size })}
                  className="size-5 accent-accent"
                />
                {t[size]}
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={() => deleteNode()}
            className="inline-flex min-h-touch cursor-pointer items-center gap-2 self-start border-0 bg-transparent p-0 font-semibold text-error underline underline-offset-4"
          >
            <Trash2 aria-hidden="true" className="size-5" />
            {t.remove}
          </button>
        </fieldset>
      </div>
    </NodeViewWrapper>
  );
}
