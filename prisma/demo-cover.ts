// Demo cover images (seed only): the "cover without an image" of spec 2.4, a rectangle
// in the surface colour with the book title in the middle, in the heading font.
// The text is drawn as glyph outlines, so the image does not depend on fonts installed
// on the machine.
import fontkit from "@pdf-lib/fontkit";
import { readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { toVisualOrder } from "../src/lib/pdf/visual-order";

// Tokens from src/app/globals.css (--color-surface, --color-text).
const SURFACE = "#ece1ca";
const TEXT = "#2b211c";

export const COVER_WIDTH = 600;
export const COVER_HEIGHT = 900;
const FONT_SIZE = 56;
const LINE_HEIGHT = FONT_SIZE * 1.35;
const MAX_LINE_WIDTH = COVER_WIDTH - 2 * 70;

type Font = ReturnType<typeof fontkit.create>;
let font: Font | undefined;
function heading(): Font {
  font ??= fontkit.create(readFileSync(path.join(process.cwd(), "src", "fonts", "FrankRuhlLibre-Variable.woff2")));
  return font;
}

function lineWidth(text: string): number {
  const f = heading();
  const units = f.glyphsForString(text).reduce((sum, g) => sum + g.advanceWidth, 0);
  return (units / f.unitsPerEm) * FONT_SIZE;
}

/** Breaks the title into lines (logical order) that fit the cover. */
function wrap(title: string): string[] {
  const lines: string[] = [];
  for (const word of title.split(/\s+/)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && lineWidth(toVisualOrder(`${last} ${word}`)) <= MAX_LINE_WIDTH) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** One line in visual order, as SVG path data, centred on x = COVER_WIDTH / 2 with its baseline at y. */
function linePath(logical: string, y: number): string {
  const f = heading();
  const scale = FONT_SIZE / f.unitsPerEm;
  const glyphs = f.glyphsForString(toVisualOrder(logical));
  let x = (COVER_WIDTH - lineWidth(toVisualOrder(logical))) / 2;
  let d = "";
  for (const g of glyphs) {
    // Font units point up; SVG points down: flip y around the baseline.
    d += `<path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale} ${-scale})" d="${g.path.toSVG()}"/>`;
    x += g.advanceWidth * scale;
  }
  return d;
}

export async function demoCoverJpeg(title: string): Promise<Uint8Array> {
  const lines = wrap(title);
  const top = COVER_HEIGHT / 2 - ((lines.length - 1) * LINE_HEIGHT) / 2 + FONT_SIZE * 0.35;
  const text = lines.map((line, i) => linePath(line, top + i * LINE_HEIGHT)).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${COVER_WIDTH}" height="${COVER_HEIGHT}">
<rect width="100%" height="100%" fill="${SURFACE}"/>
<g fill="${TEXT}">${text}</g>
</svg>`;
  return new Uint8Array(await sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toBuffer());
}
