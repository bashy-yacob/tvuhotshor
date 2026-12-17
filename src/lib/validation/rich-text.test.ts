// Rich text (spec 6.7, 4.2): the schemas of each use, the paste cleaning, and the renderer.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { cleanPastedHtml } from "@/components/admin/rich-text/paste";
import { RichText } from "@/components/ui/RichText";
import { copy } from "@/lib/copy";
import {
  articleBodySchema,
  bioSchema,
  bookDescriptionSchema,
  isAllowedHref,
  parseRichTextField,
  richTextMediaIds,
  richTextPlain,
  RICH_TEXT_MAX,
} from "@/lib/validation/rich-text";

const p = (text: string, marks?: unknown[]) => ({ type: "paragraph", content: [{ type: "text", text, ...(marks ? { marks } : {}) }] });
const doc = (...content: unknown[]) => ({ type: "doc", content });
const img = (mediaId: string, extra: Record<string, unknown> = {}) => ({ type: "bioImage", attrs: { mediaId, caption: null, size: "half", ...extra } });

describe("schemas by use", () => {
  it("accepts every option of 6.7, and drops what we do not store (dir, target, rel)", () => {
    const value = doc(
      { type: "heading", attrs: { level: 2, dir: "auto" }, content: [{ type: "text", text: "כותרת" }] },
      { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "משנה" }] },
      { type: "paragraph", attrs: { dir: "auto" }, content: [
        { type: "text", text: "מודגש", marks: [{ type: "bold" }, { type: "italic" }] },
        { type: "hardBreak" },
        { type: "text", text: "קישור", marks: [{ type: "link", attrs: { href: "https://example.com", target: "_blank", rel: "x", class: null } }] },
      ] },
      { type: "bulletList", content: [{ type: "listItem", content: [p("א")] }] },
      { type: "orderedList", attrs: { start: 1, type: null }, content: [{ type: "listItem", content: [p("ב")] }] },
      { type: "blockquote", content: [p("ציטוט")] },
    );
    const parsed = articleBodySchema.parse(value);
    expect(JSON.stringify(parsed)).not.toMatch(/dir|target|rel|class/);
    expect(parsed.content).toHaveLength(6);
  });

  it("articles and book descriptions refuse an image; the biography takes it", () => {
    const value = doc(p("טקסט"), img("m1"));
    expect(articleBodySchema.safeParse(value).success).toBe(false);
    expect(bookDescriptionSchema.safeParse(value).success).toBe(false);
    expect(bioSchema.parse(value).content[1]).toEqual({ type: "bioImage", attrs: { mediaId: "m1", caption: null, size: "half" } });
  });

  it("biography: up to 8 images, a caption up to 120 characters, size half or full", () => {
    const eight = Array.from({ length: 8 }, (_, i) => img(`m${i}`));
    expect(bioSchema.safeParse(doc(...eight)).success).toBe(true);
    const nine = bioSchema.safeParse(doc(...eight, img("m9")));
    expect(nine.success).toBe(false);
    expect(nine.error?.issues[0]?.message).toBe(copy.richText.image.tooMany(8));

    expect(bioSchema.safeParse(doc(img("m1", { caption: "א".repeat(120) }))).success).toBe(true);
    expect(bioSchema.safeParse(doc(img("m1", { caption: "א".repeat(121) }))).success).toBe(false);
    // An unknown size falls back to full width; an empty caption is stored as null.
    expect(bioSchema.parse(doc(img("m1", { size: "huge", caption: "  " }))).content[0]).toEqual(img("m1", { size: "full", caption: null }));
  });

  it("refuses what 6.7 does not have: H1, H4, strike, code, an image node by another name", () => {
    for (const bad of [
      doc({ type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "x" }] }),
      doc({ type: "heading", attrs: { level: 4 }, content: [{ type: "text", text: "x" }] }),
      doc(p("x", [{ type: "strike" }])),
      doc({ type: "codeBlock", content: [{ type: "text", text: "x" }] }),
      doc({ type: "image", attrs: { src: "https://example.com/a.jpg" } }),
    ]) {
      expect(bioSchema.safeParse(bad).success).toBe(false);
    }
  });

  it("links: https, http, mailto, tel, or a page of the site; never javascript: or data:", () => {
    for (const ok of ["https://kol-halashon.com/x", "http://example.com", "mailto:a@b.co", "tel:+972-52-1234567", "/books"]) {
      expect(isAllowedHref(ok)).toBe(true);
    }
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "//evil.com", "example.com", "ftp://x"]) {
      expect(isAllowedHref(bad)).toBe(false);
    }
    expect(articleBodySchema.safeParse(doc(p("x", [{ type: "link", attrs: { href: "javascript:alert(1)" } }]))).success).toBe(false);
  });

  it(`at most ${RICH_TEXT_MAX} characters of text`, () => {
    expect(articleBodySchema.safeParse(doc(p("א".repeat(RICH_TEXT_MAX)))).success).toBe(true);
    const long = articleBodySchema.safeParse(doc(p("א".repeat(RICH_TEXT_MAX + 1))));
    expect(long.error?.issues[0]?.message).toBe(copy.validation.tooLong(copy.richText.labels.articleBody, RICH_TEXT_MAX));
  });

  it("parseRichTextField: broken JSON is refused with the general message", () => {
    expect(parseRichTextField("{not json", bioSchema)).toEqual({ ok: false, error: copy.validation.serverError });
    expect(parseRichTextField(null, bioSchema).ok).toBe(false);
    expect(parseRichTextField(JSON.stringify(doc(p("שלום"))), articleBodySchema)).toMatchObject({ ok: true });
  });
});

describe("plain text and media ids", () => {
  it("plain text keeps paragraphs and line breaks, and ignores marks", () => {
    const value = doc(
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "כותרת" }] },
      { type: "paragraph", content: [{ type: "text", text: "שורה" }, { type: "hardBreak" }, { type: "text", text: "שנייה", marks: [{ type: "bold" }] }] },
      { type: "bulletList", content: [{ type: "listItem", content: [p("פריט")] }] },
    );
    expect(richTextPlain(value)).toBe("כותרת\nשורה\nשנייה\nפריט");
    expect(richTextPlain(null)).toBe("");
    expect(richTextPlain("text")).toBe("");
  });

  it("media ids: the images of the biography, in order, without repeats", () => {
    expect(richTextMediaIds(doc(img("a"), p("x"), img("b"), img("a")))).toEqual(["a", "b"]);
    expect(richTextMediaIds({})).toEqual([]);
    expect(richTextMediaIds([img("a")])).toEqual([]);
  });
});

describe("paste from Word (6.7)", () => {
  it("drops images, comments, styles and Word tags; maps H1 to H2 and H4 to H3; keeps the text", () => {
    const word = `<!--[if gte mso 9]><xml><o:OfficeDocumentSettings/></xml><![endif]--><style>p.MsoNormal{color:red}</style>
<h1>כותרת</h1><h4>קטנה</h4><p class=MsoNormal><b>מודגש</b><o:p></o:p></p><p><![if !supportLists]>1.<![endif]>פריט</p>
<p><img src="file:///C:/x.png" alt=""><v:shape id="x"></v:shape>אחרי</p><figure><img src="x.jpg"><figcaption>כיתוב</figcaption></figure>`;
    const out = cleanPastedHtml(word);
    expect(out).not.toMatch(/<img|<style|<!--|<o:|<v:|<xml|<h1|<h4|<figure|<figcaption/);
    expect(out).toContain("<h2>כותרת</h2>");
    expect(out).toContain("<h3>קטנה</h3>");
    expect(out).toContain("1.פריט");
    expect(out).toContain("אחרי");
    expect(out).toContain("כיתוב");
  });

  it("keeps an image copied inside the biography itself", () => {
    const own = '<figure data-bio-image="" data-media-id="m1" data-size="half"></figure>';
    expect(cleanPastedHtml(own)).toBe(own);
  });
});

describe("RichText renderer", () => {
  const render = (value: unknown, images = {}) => renderToStaticMarkup(createElement(RichText, { doc: value, images }));

  it("builds the elements, each paragraph with dir=auto, and never raw HTML", () => {
    const html = render(doc(p("<script>alert(1)</script>"), { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "כ" }] }));
    expect(html).toContain('<p dir="auto">&lt;script&gt;alert(1)&lt;/script&gt;</p>');
    expect(html).toContain('<h3 dir="auto">כ</h3>');
    expect(html).not.toContain("<script>");
  });

  it("an external link opens in a new tab with a note; a site link and mailto do not; a bad link is text", () => {
    const html = render(
      doc(
        p("חוץ", [{ type: "link", attrs: { href: "https://example.com" } }]),
        p("פנים", [{ type: "link", attrs: { href: "/books" } }]),
        p("מייל", [{ type: "link", attrs: { href: "mailto:a@b.co" } }]),
        p("רע", [{ type: "link", attrs: { href: "javascript:alert(1)" } }]),
      ),
    );
    expect(html).toMatch(/<a href="https:\/\/example.com" target="_blank" rel="noopener">חוץ<svg[^>]*aria-hidden="true"/);
    expect(html).toContain(copy.a11y.newTab);
    expect(html).toContain('<a href="/books">פנים</a>');
    expect(html).toContain('<a href="mailto:a@b.co">מייל</a>');
    expect(html).not.toContain("javascript:");
    expect(html).toContain("רע");
  });

  it("an image: alt from the library, caption under it, size as data-size; an unknown id is skipped", () => {
    const images = { m1: { src: "/uploads/media/a.jpg", alt: "הרב בשיעור", width: 800, height: 600 } };
    const html = render(doc(img("m1", { caption: "בשיעור, תשפ״ו" }), img("gone")), images);
    expect(html).toMatch(/<figure data-size="half"><img alt="הרב בשיעור"[^>]*><figcaption dir="auto">בשיעור, תשפ״ו<\/figcaption><\/figure>/);
    expect(html.match(/<figure/g)).toHaveLength(1);
  });
});
