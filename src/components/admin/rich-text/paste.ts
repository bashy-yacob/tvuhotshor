/**
 * Paste from Word or a web page (spec 6.7): what the editor does not support is cleaned away.
 * The editor's schema already drops colors, fonts and unknown tags; this removes what would
 * otherwise leak in as text or as an image, and maps headings to the two levels we have.
 * Bold and italic written as styles (font-weight, font-style) are kept, so the editor can read them.
 */
export function cleanPastedHtml(html: string): string {
  return (
    html
      // Word's conditional blocks and plain comments, with what is inside them.
      .replace(/<!--[\s\S]*?-->/g, "")
      // Word's "downlevel" markers (<![if !supportLists]>): the marker goes, the text stays.
      .replace(/<!\[(?:if [^\]]*|endif)\]>/gi, "")
      // Whole elements that never become text.
      .replace(/<(style|script|xml|head|title|meta|link|object|iframe|svg)\b[\s\S]*?<\/\1\s*>/gi, "")
      .replace(/<(meta|link)\b[^>]*>/gi, "")
      // Images never come in by paste: in the biography they are added only from the library (4.2).
      .replace(/<img\b[^>]*>/gi, "")
      .replace(/<\/?(?:picture|source|figcaption|v:[a-z]+|o:[a-z]+|w:[a-z]+)\b[^>]*>/gi, "")
      // A figure opens only for an image copied inside the biography itself (it carries data-bio-image);
      // other figures lose their tag and keep their text. A stray </figure> is ignored by the parser.
      .replace(/<figure\b(?![^>]*data-bio-image)[^>]*>/gi, "")
      // Only H2 and H3 exist.
      .replace(/<(\/?)h1\b/gi, "<$1h2")
      .replace(/<(\/?)h[4-6]\b/gi, "<$1h3")
  );
}
