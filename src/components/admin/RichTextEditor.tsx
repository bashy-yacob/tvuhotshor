"use client";
import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/components/ui/cn";
import { copy } from "@/lib/copy";
import type { MediaItem } from "@/lib/media";
import { BIO_IMAGES_MAX, EMPTY_DOC, isAllowedHref } from "@/lib/validation/rich-text";
import { LinkDialog } from "./rich-text/LinkDialog";
import { BioImage } from "./rich-text/bio-image";
import { cleanPastedHtml } from "./rich-text/paste";
import { MediaLibraryDialog } from "./MediaLibraryDialog";

type Props = {
  /** Name of the hidden input that carries the JSON to the server. */
  name: string;
  label: string;
  /** The stored document; empty for a new one. */
  defaultValue?: JSONContent | null;
  /** Only the biography (4.2). Articles and book descriptions never get the image button or the image node. */
  allowImages?: boolean;
  /** The images the stored document points at, so the editor can show them. */
  images?: MediaItem[];
  error?: string;
  hint?: ReactNode;
  onChange?: () => void;
};

type ToolKey = keyof typeof copy.richText.toolbar;

/**
 * The text editor of the dashboard (spec 6.7): H2, H3, bold, italic, lists, quote and link.
 * The document is saved as JSON in a hidden input; the server checks it with the schema of
 * its use (lib/validation/rich-text.ts). Shift+Enter is a line break inside a paragraph.
 */
export function RichTextEditor({ name, label, defaultValue, allowImages = false, images = [], error, hint, onChange }: Props) {
  const id = useId();
  const t = copy.richText;
  // The images the editor can show, by media id: from the page, and every one chosen since.
  const [known] = useState(() => new Map(images.map((i) => [i.id, i])));
  const [json, setJson] = useState(() => JSON.stringify(defaultValue ?? EMPTY_DOC));
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkHref, setLinkHref] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const describedBy = [error ? `${id}-error` : hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        // Not in 6.7: no H1/H4-6, no strike, underline, code or horizontal rule.
        heading: { levels: [2, 3], HTMLAttributes: { dir: "auto" } },
        paragraph: { HTMLAttributes: { dir: "auto" } },
        listItem: { HTMLAttributes: { dir: "auto" } },
        blockquote: { HTMLAttributes: { dir: "auto" } },
        strike: false,
        underline: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: {
          openOnClick: false,
          autolink: false,
          linkOnPaste: false,
          enableClickSelection: true,
          isAllowedUri: (url) => isAllowedHref(url),
          HTMLAttributes: { target: null, rel: null },
        },
      }),
      ...(allowImages
        ? [
            BioImage.configure({
              lookup: (mediaId) => known.get(mediaId),
              remember: (item) => known.set(item.id, item),
            }),
          ]
        : []),
    ],
    [allowImages, known],
  );

  const editor = useEditor({
    extensions,
    content: defaultValue ?? EMPTY_DOC,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": `${id}-label`,
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
        ...(error ? { "aria-invalid": "true" } : {}),
        dir: "rtl",
        class: "rich-text min-h-48 bg-paper px-4 py-3.5 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-focus",
      },
      transformPastedHTML: cleanPastedHtml,
    },
    onUpdate: ({ editor: e }) => {
      setJson(JSON.stringify(e.getJSON()));
      onChange?.();
    },
  });

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            orderedList: e.isActive("orderedList"),
            bulletList: e.isActive("bulletList"),
            blockquote: e.isActive("blockquote"),
            link: e.isActive("link"),
            imageCount: allowImages ? countImages(e) : 0,
          }
        : null,
  });

  function openLink() {
    setLinkHref(editor?.isActive("link") ? String(editor.getAttributes("link").href ?? "") : "");
    setLinkOpen(true);
  }

  const run = (fn: (e: Editor) => void) => () => {
    if (editor) fn(editor);
  };
  const tools: { key: ToolKey; visible: string; pressed?: boolean; action: () => void; disabled?: boolean }[] = [
    { key: "h2", visible: "H2", pressed: state?.h2, action: run((e) => e.chain().focus().toggleHeading({ level: 2 }).run()) },
    { key: "h3", visible: "H3", pressed: state?.h3, action: run((e) => e.chain().focus().toggleHeading({ level: 3 }).run()) },
    { key: "bold", visible: "B", pressed: state?.bold, action: run((e) => e.chain().focus().toggleBold().run()) },
    { key: "italic", visible: "I", pressed: state?.italic, action: run((e) => e.chain().focus().toggleItalic().run()) },
    { key: "bulletList", visible: t.toolbar.bulletList, pressed: state?.bulletList, action: run((e) => e.chain().focus().toggleBulletList().run()) },
    { key: "orderedList", visible: t.toolbar.orderedList, pressed: state?.orderedList, action: run((e) => e.chain().focus().toggleOrderedList().run()) },
    { key: "blockquote", visible: t.toolbar.blockquote, pressed: state?.blockquote, action: run((e) => e.chain().focus().toggleBlockquote().run()) },
    { key: "link", visible: t.toolbar.link, pressed: state?.link, action: openLink },
    ...(allowImages
      ? [
          {
            key: "image" as const,
            visible: t.toolbar.image,
            action: () => setLibraryOpen(true),
            disabled: (state?.imageCount ?? 0) >= BIO_IMAGES_MAX,
          },
        ]
      : []),
  ];

  // One tab stop for the whole toolbar; the arrow keys move inside it (WAI-ARIA toolbar).
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  function onToolbarKey(e: KeyboardEvent<HTMLDivElement>) {
    const last = tools.length - 1;
    // Right to left: ArrowLeft goes forward.
    const step = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
    const next = step ? (active + step + tools.length) % tools.length : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (next < 0) return;
    e.preventDefault();
    setActive(next);
    buttons.current[next]?.focus();
  }

  const imageLimit = allowImages && (state?.imageCount ?? 0) >= BIO_IMAGES_MAX;

  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-label`} className="text-label font-bold">
        {label}
      </span>
      <input type="hidden" name={name} value={json} />
      <div className={cn("border", error ? "border-[1.5px] border-error" : "border-muted")}>
        <div
          role="toolbar"
          aria-label={t.toolbar.label}
          aria-controls={`${id}-content`}
          onKeyDown={onToolbarKey}
          className="flex flex-wrap border-b border-line bg-surface"
        >
          {tools.map((tool, i) => (
            <button
              key={tool.key}
              ref={(el) => {
                buttons.current[i] = el;
              }}
              type="button"
              tabIndex={i === active ? 0 : -1}
              onFocus={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()} // keeps the selection in the text
              onClick={tool.action}
              disabled={tool.disabled || !editor}
              aria-pressed={tool.pressed === undefined ? undefined : tool.pressed}
              aria-label={tool.visible === t.toolbar[tool.key] ? undefined : `${t.toolbar[tool.key]} ${tool.visible}`}
              aria-haspopup={tool.key === "link" || tool.key === "image" ? "dialog" : undefined}
              className={cn(
                "min-h-touch min-w-touch cursor-pointer border-0 border-e border-line bg-transparent px-2.5 text-md text-text",
                "aria-pressed:bg-accent aria-pressed:text-on-accent disabled:cursor-not-allowed disabled:text-muted",
                tool.key === "bold" && "font-bold",
                tool.key === "italic" && "italic",
              )}
            >
              {tool.visible}
            </button>
          ))}
        </div>
        <div id={`${id}-content`}>
          <EditorContent editor={editor} />
        </div>
      </div>
      {imageLimit && <span className="text-md text-muted">{t.image.tooMany(BIO_IMAGES_MAX)}</span>}
      {hint && !error && (
        <span id={`${id}-hint`} className="text-md text-muted">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} role="alert" className="text-md font-semibold text-error">
          {error}
        </span>
      )}

      <LinkDialog
        open={linkOpen}
        initialHref={linkHref}
        hasLink={Boolean(linkHref)}
        onClose={() => {
          setLinkOpen(false);
          editor?.commands.focus();
        }}
        onSave={(href) => {
          if (!editor) return;
          const chain = editor.chain().focus();
          if (editor.state.selection.empty && !editor.isActive("link")) {
            // Nothing selected: the address itself becomes the linked text.
            chain.insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
          } else {
            chain.extendMarkRange("link").setLink({ href }).run();
          }
          setLinkOpen(false);
        }}
        onRemove={() => {
          editor?.chain().focus().extendMarkRange("link").unsetLink().run();
          setLinkOpen(false);
        }}
      />

      {allowImages && (
        <MediaLibraryDialog
          open={libraryOpen}
          onClose={() => {
            setLibraryOpen(false);
            editor?.commands.focus();
          }}
          onChoose={(item) => {
            known.set(item.id, item);
            editor?.chain().focus().insertContent({ type: "bioImage", attrs: { mediaId: item.id, caption: null, size: "half" } }).run();
          }}
        />
      )}
    </div>
  );
}

function countImages(editor: Editor): number {
  let n = 0;
  editor.state.doc.forEach((node) => {
    if (node.type.name === "bioImage") n++;
  });
  return n;
}
