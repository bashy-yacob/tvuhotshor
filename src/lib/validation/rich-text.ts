// Rich text (spec 6.7, 4.2): the Tiptap JSON the editor saves, checked on the server.
// One schema per use: articles and book descriptions refuse images; the biography allows up to 8.
// Parsing also cleans: unknown attributes are dropped, so what is stored is only what we render.
import { z } from "zod";
import { copy } from "@/lib/copy";

/** [ברירת מחדל] the most text one rich-text field may hold (characters of plain text). */
export const RICH_TEXT_MAX = 100_000;
/** [ברירת מחדל] spec 4.2: images in the biography. */
export const BIO_IMAGES_MAX = 8;
/** spec 4.2: an image caption. */
export const CAPTION_MAX = 120;
/** A whole field as sent by the form, before JSON.parse (generous: JSON is wordy). */
export const RICH_TEXT_JSON_MAX = 2_000_000;

/**
 * Links (6.7): https, http, mailto, tel, or an address on the site that starts with "/".
 * Anything else (javascript:, data:, a bare word) is refused.
 */
export function isAllowedHref(href: string): boolean {
  const value = href.trim();
  if (value.startsWith("/")) return !value.startsWith("//");
  return /^(https?:\/\/[^\s/]+|mailto:[^\s]+|tel:[+\d][\d\s-]*$)/i.test(value);
}

const boldMark = z.object({ type: z.literal("bold") });
const italicMark = z.object({ type: z.literal("italic") });
const linkMark = z.object({
  type: z.literal("link"),
  attrs: z.object({ href: z.string().max(2000).refine(isAllowedHref, copy.richText.link.invalid) }),
});
const mark = z.discriminatedUnion("type", [boldMark, italicMark, linkMark]);

// No length limit per text node: the length rule is on the whole document (in Hebrew, below).
const textNode = z.object({ type: z.literal("text"), text: z.string().min(1), marks: z.array(mark).max(3).optional() });
const hardBreak = z.object({ type: z.literal("hardBreak") });
const inline = z.discriminatedUnion("type", [textNode, hardBreak]);
const inlineContent = z.array(inline).max(5000).optional();

const paragraph = z.object({ type: z.literal("paragraph"), content: inlineContent });
const heading = z.object({
  type: z.literal("heading"),
  attrs: z.object({ level: z.union([z.literal(2), z.literal(3)]) }),
  content: inlineContent,
});

// Lists and quotes hold blocks, so the schema is recursive.
type Block =
  | z.infer<typeof paragraph>
  | z.infer<typeof heading>
  | { type: "bulletList"; content: { type: "listItem"; content: Block[] }[] }
  | { type: "orderedList"; attrs?: { start?: number }; content: { type: "listItem"; content: Block[] }[] }
  | { type: "blockquote"; content: Block[] };

const block: z.ZodType<Block> = z.lazy(() =>
  z.discriminatedUnion("type", [
    paragraph,
    heading,
    z.object({ type: z.literal("bulletList"), content: z.array(listItem).min(1).max(1000) }),
    z.object({
      type: z.literal("orderedList"),
      attrs: z.object({ start: z.number().int().min(1).max(10_000).optional() }).optional(),
      content: z.array(listItem).min(1).max(1000),
    }),
    z.object({ type: z.literal("blockquote"), content: z.array(block).min(1).max(1000) }),
  ]),
);
const listItem: z.ZodType<{ type: "listItem"; content: Block[] }> = z.lazy(() =>
  z.object({ type: z.literal("listItem"), content: z.array(block).min(1).max(1000) }),
);

/** The image of the biography (4.2): a media id, an optional caption, half or full width. */
export const bioImageNode = z.object({
  type: z.literal("bioImage"),
  attrs: z.object({
    mediaId: z.string().trim().min(1).max(40),
    caption: z
      .string()
      .trim()
      .max(CAPTION_MAX, copy.validation.tooLong(copy.richText.image.caption, CAPTION_MAX))
      .nullish()
      .transform((v) => v || null),
    size: z.enum(["half", "full"]).catch("full"),
  }),
});
export type BioImageNode = z.infer<typeof bioImageNode>;

export type RichTextBlock = Block | BioImageNode;
export type RichTextDoc = { type: "doc"; content: RichTextBlock[] };
export type RichTextInline = z.infer<typeof inline>;

/** The top-level blocks of a stored document; anything else (an old or broken value) has none. */
function topContent(doc: unknown): unknown[] {
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return [];
  const content = (doc as { content?: unknown }).content;
  return Array.isArray(content) ? content : [];
}

/** Plain text of a document: for the length rules (6.7: body at least 50 characters, excerpt). */
export function richTextPlain(doc: unknown): string {
  const parts: string[] = [];
  const walk = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const n = node as { type?: string; text?: string; content?: unknown[] };
    if (n.type === "text" && typeof n.text === "string") parts.push(n.text);
    else if (n.type === "hardBreak") parts.push("\n");
    if (Array.isArray(n.content)) {
      n.content.forEach(walk);
      if (n.type && n.type !== "doc" && n.type !== "listItem" && !n.type.endsWith("List")) parts.push("\n");
    }
  };
  topContent(doc).forEach(walk);
  return parts.join("").replace(/\n{2,}/g, "\n").trim();
}

/** The media ids of the images in a document (the biography), in order, without repeats. */
export function richTextMediaIds(doc: unknown): string[] {
  const ids: string[] = [];
  for (const node of topContent(doc)) {
    const n = node as { type?: string; attrs?: { mediaId?: unknown } };
    if (n?.type === "bioImage" && typeof n.attrs?.mediaId === "string" && !ids.includes(n.attrs.mediaId)) ids.push(n.attrs.mediaId);
  }
  return ids;
}

function richTextSchema({ images, label }: { images: boolean; label: string }) {
  const topBlock = images ? z.union([block, bioImageNode]) : block;
  return z
    .object({ type: z.literal("doc"), content: z.array(topBlock).max(20_000) })
    .superRefine((doc, ctx) => {
      if (richTextPlain(doc).length > RICH_TEXT_MAX) {
        ctx.addIssue({ code: "custom", message: copy.validation.tooLong(label, RICH_TEXT_MAX) });
      }
      if (images && doc.content.filter((b) => b.type === "bioImage").length > BIO_IMAGES_MAX) {
        ctx.addIssue({ code: "custom", message: copy.richText.image.tooMany(BIO_IMAGES_MAX) });
      }
    }) as unknown as z.ZodType<RichTextDoc>;
}

/** 6.7: an article body. No images. (The 50-character minimum is checked by the article form.) */
export const articleBodySchema = richTextSchema({ images: false, label: copy.richText.labels.articleBody });
/** 6.5: a book description. No images. */
export const bookDescriptionSchema = richTextSchema({ images: false, label: copy.richText.labels.bookDescription });
/** 4.2: the biography on the about page. Up to 8 images from the media library. */
export const bioSchema = richTextSchema({ images: true, label: copy.richText.labels.bio });

/** An empty document, for a new field. */
export const EMPTY_DOC: RichTextDoc = { type: "doc", content: [{ type: "paragraph" }] };

/**
 * Reads a rich-text field from a form: the editor sends JSON text in a hidden input.
 * Returns the cleaned document, or the first message to show.
 */
export function parseRichTextField(
  raw: FormDataEntryValue | null,
  schema: z.ZodType<RichTextDoc>,
): { ok: true; doc: RichTextDoc } | { ok: false; error: string } {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > RICH_TEXT_JSON_MAX) {
    return { ok: false, error: copy.validation.serverError };
  }
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { ok: false, error: copy.validation.serverError };
  }
  const parsed = schema.safeParse(value);
  return parsed.success ? { ok: true, doc: parsed.data } : { ok: false, error: parsed.error.issues[0]?.message ?? copy.validation.serverError };
}
