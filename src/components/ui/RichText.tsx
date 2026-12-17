import { ExternalLink as ExternalIcon } from "lucide-react";
import Image from "next/image";
import { Fragment, type ReactNode } from "react";
import { copy } from "@/lib/copy";
import { isAllowedHref } from "@/lib/validation/rich-text";
import { cn } from "./cn";

/** An image of the biography, as the page looked it up in the media library (4.2). */
export type RichTextImage = { src: string; alt: string; width: number | null; height: number | null };

type Props = {
  /** The stored Tiptap JSON. Anything the renderer does not know is skipped, never shown as HTML. */
  doc: unknown;
  /** The images the document points at, by media id. Only the biography has any. */
  images?: Record<string, RichTextImage>;
  className?: string;
};

type Node = { type?: unknown; text?: unknown; content?: unknown; attrs?: Record<string, unknown>; marks?: unknown };
type Mark = { type?: unknown; attrs?: Record<string, unknown> };

const nodes = (value: unknown): Node[] => (Array.isArray(value) ? value.filter((n): n is Node => !!n && typeof n === "object") : []);

/**
 * Rich text on the site (spec 6.7, 4.2): built element by element from the JSON, with no
 * dangerouslySetInnerHTML. Every paragraph takes its direction from its own text (dir="auto").
 * External links open in a new tab, with an icon and a note for screen readers (2.7).
 */
export function RichText({ doc, images = {}, className }: Props) {
  const top = doc && typeof doc === "object" && !Array.isArray(doc) ? (doc as Node).content : undefined;
  return <div className={cn("rich-text", className)}>{blocks(nodes(top), images, "b")}</div>;
}

function blocks(list: Node[], images: Record<string, RichTextImage>, key: string): ReactNode[] {
  return list.map((node, i) => block(node, images, `${key}${i}`));
}

function block(node: Node, images: Record<string, RichTextImage>, key: string): ReactNode {
  switch (node.type) {
    case "paragraph":
      return (
        <p key={key} dir="auto">
          {inline(nodes(node.content), key)}
        </p>
      );
    case "heading": {
      const Tag = node.attrs?.level === 3 ? "h3" : "h2";
      return (
        <Tag key={key} dir="auto">
          {inline(nodes(node.content), key)}
        </Tag>
      );
    }
    case "bulletList":
    case "orderedList": {
      const items = nodes(node.content).filter((n) => n.type === "listItem");
      const start = typeof node.attrs?.start === "number" && node.attrs.start > 1 ? node.attrs.start : undefined;
      const children = items.map((item, i) => (
        <li key={`${key}-${i}`} dir="auto">
          {blocks(nodes(item.content), images, `${key}-${i}-`)}
        </li>
      ));
      return node.type === "bulletList" ? (
        <ul key={key}>{children}</ul>
      ) : (
        <ol key={key} start={start}>
          {children}
        </ol>
      );
    }
    case "blockquote":
      return (
        <blockquote key={key} dir="auto">
          {blocks(nodes(node.content), images, `${key}-`)}
        </blockquote>
      );
    case "bioImage": {
      const id = node.attrs?.mediaId;
      const image = typeof id === "string" ? images[id] : undefined;
      if (!image) return null;
      const half = node.attrs?.size === "half";
      const caption = typeof node.attrs?.caption === "string" ? node.attrs.caption.trim() : "";
      return (
        <figure key={key} data-size={half ? "half" : "full"}>
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width ?? 1200}
            height={image.height ?? 800}
            sizes={half ? "(min-width: 1024px) 360px, 100vw" : "(min-width: 768px) 720px, 100vw"}
            className="block h-auto w-full"
          />
          {caption && <figcaption dir="auto">{caption}</figcaption>}
        </figure>
      );
    }
    default:
      return null;
  }
}

function inline(list: Node[], key: string): ReactNode[] {
  return list.map((node, i) => {
    const k = `${key}.${i}`;
    if (node.type === "hardBreak") return <br key={k} />;
    if (node.type !== "text" || typeof node.text !== "string") return null;
    const marks = Array.isArray(node.marks) ? (node.marks as Mark[]) : [];
    let out: ReactNode = node.text;
    if (marks.some((m) => m.type === "italic")) out = <em>{out}</em>;
    if (marks.some((m) => m.type === "bold")) out = <strong>{out}</strong>;
    const href = marks.find((m) => m.type === "link")?.attrs?.href;
    if (typeof href === "string" && isAllowedHref(href)) {
      // Not the ExternalLink component: that one is inline-flex, and a link inside a paragraph must wrap like text.
      return /^https?:/i.test(href.trim()) ? (
        <a key={k} href={href.trim()} target="_blank" rel="noopener">
          {out}
          <ExternalIcon aria-hidden="true" className="ms-1 inline size-[0.85em] align-baseline" strokeWidth={2} />
          <span className="sr-only">{copy.a11y.newTab}</span>
        </a>
      ) : (
        <a key={k} href={href.trim()}>
          {out}
        </a>
      );
    }
    return <Fragment key={k}>{out}</Fragment>;
  });
}
