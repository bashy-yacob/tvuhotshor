// Task 0.6: PDF stamp risk test (spec 4.12, 5.6). Measures, does not ship.
// Stamps every page of a PDF with the buyer line, the way /download/[token] would,
// and times each step. Run it again on a real book when one exists.
//
//   npm run pdf:test -- <path-to.pdf> [--runs 3] [--name "..."] [--email ...] [--order TS-...]
//
// Steps timed per run:
//   fetch   read the source (stands in for the download from the private bucket)
//   load    PDFDocument.load
//   stamp   embed the font (subset) + draw the line on every page + metadata
//   save    PDFDocument.save
//   upload  write the stamped copy (stands in for the upload of the temporary copy)
//   sign    create a signed, short-lived link (local HMAC, stands in for createSignedUrl)
// Supabase itself is not measured here; fetch/upload are local disk only.
import { createHmac, randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { degrees, EncryptedPDFError, PDFDocument, PDFFont, PDFPage, rgb } from "pdf-lib";
import { fieldsToVisualOrder, splitForFontkit } from "../../src/lib/pdf/visual-order";

const OUT_DIR = "pdf-test-output";
const FONT_PATH = "src/fonts/Assistant-Regular.ttf";
const FONT_SIZE = 8;
const GRAY = rgb(0.5, 0.5, 0.5);
const BOTTOM = 14; // distance of the baseline from the bottom edge, in points
const LIMIT_MS = 10_000; // Netlify free plan, per function
// The spec separator is "·" (U+00B7), but Assistant (and the other project fonts) has no glyph
// for it, so the painted line uses "•" (U+2022) and the metadata keeps "·" (decided after 0.6).
const PAINTED_SEPARATOR = " • ";

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

class StampInputError extends Error {}

/** Loads the PDF, or explains in plain words why it cannot be stamped. */
async function loadPdf(bytes: Uint8Array): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (err) {
    // pdf-lib's errors do not always pass instanceof (ES5 build), so the message is checked too.
    if (err instanceof EncryptedPDFError || /is encrypted/i.test((err as Error).message)) {
      throw new StampInputError(
        "The PDF is encrypted or has permission restrictions (password, no editing, no printing). " +
          "It cannot be stamped. Save an unprotected copy (Print to PDF, or remove the security " +
          "in the PDF editor) and upload that.",
      );
    }
    throw new StampInputError(`The file could not be read as a PDF: ${(err as Error).message}`);
  }
}

/**
 * Draws one visual-order line centred at the visible bottom of the page,
 * taking the page's /Rotate into account so the line is always upright for the reader.
 */
function drawStamp(page: PDFPage, font: PDFFont, visual: string) {
  const pieces = splitForFontkit(visual);
  const widths = pieces.map((p) => font.widthOfTextAtSize(p, FONT_SIZE));
  const total = widths.reduce((a, b) => a + b, 0);
  const box = page.getCropBox();
  const rotation = ((page.getRotation().angle % 360) + 360) % 360;

  // Start point and text direction in page space, per rotation.
  let x: number, y: number, dx: number, dy: number;
  switch (rotation) {
    case 90:
      [x, y, dx, dy] = [box.x + box.width - BOTTOM, box.y + (box.height - total) / 2, 0, 1];
      break;
    case 180:
      [x, y, dx, dy] = [box.x + (box.width + total) / 2, box.y + box.height - BOTTOM, -1, 0];
      break;
    case 270:
      [x, y, dx, dy] = [box.x + BOTTOM, box.y + (box.height + total) / 2, 0, -1];
      break;
    default:
      [x, y, dx, dy] = [box.x + (box.width - total) / 2, box.y + BOTTOM, 1, 0];
  }
  pieces.forEach((text, i) => {
    page.drawText(text, { x, y, size: FONT_SIZE, font, color: GRAY, rotate: degrees(rotation) });
    x += dx * widths[i];
    y += dy * widths[i];
  });
}

async function stamp(doc: PDFDocument, fontBytes: Uint8Array, logical: string[], meta: { author: string; subject: string }) {
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(fontBytes, { subset: true });
  const visual = fieldsToVisualOrder(logical, PAINTED_SEPARATOR);
  for (const ch of new Set(Array.from(visual))) {
    if (!font.getCharacterSet().includes(ch.codePointAt(0)!)) {
      throw new StampInputError(`The font has no glyph for "${ch}" (U+${ch.codePointAt(0)!.toString(16)}).`);
    }
  }
  for (const page of doc.getPages()) drawStamp(page, font, visual);
  doc.setAuthor(meta.author);
  doc.setSubject(meta.subject);
}

const ms = (start: bigint) => Number(process.hrtime.bigint() - start) / 1e6;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

async function main() {
  const source = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : `${OUT_DIR}/sample-300.pdf`;
  const runs = Number(arg("runs", "3"));
  const name = arg("name", "יעקב כהן");
  const email = arg("email", "test@example.com");
  const order = arg("order", "TS-2027-0042");

  const logical = [`נרכש עבור ${name}`, email, `הזמנה ${order}`, "לשימוש אישי בלבד"];
  const line = logical.join(" · ");
  const meta = { author: `${name} · ${email}`, subject: line };
  const fontBytes = await readFile(FONT_PATH);
  const signingKey = randomBytes(32);
  await mkdir(OUT_DIR, { recursive: true });

  console.log(`Source: ${source}`);
  console.log(`Stamp:  ${line}`);

  const steps = ["fetch", "load", "stamp", "save", "upload", "sign"] as const;
  const times: Record<(typeof steps)[number], number[]> = { fetch: [], load: [], stamp: [], save: [], upload: [], sign: [] };
  const totals: number[] = [];
  let lastStamped: Uint8Array | null = null;
  let pageCount = 0;
  let sourceSize = 0;

  for (let r = 1; r <= runs; r++) {
    let t = process.hrtime.bigint();
    const bytes = await readFile(source);
    times.fetch.push(ms(t));
    sourceSize = bytes.length;

    t = process.hrtime.bigint();
    const doc = await loadPdf(bytes);
    times.load.push(ms(t));
    pageCount = doc.getPageCount();

    t = process.hrtime.bigint();
    await stamp(doc, fontBytes, logical, meta);
    times.stamp.push(ms(t));

    t = process.hrtime.bigint();
    const out = await doc.save({ objectsPerTick: Infinity });
    times.save.push(ms(t));

    t = process.hrtime.bigint();
    const tempKey = `${OUT_DIR}/tmp-${randomBytes(8).toString("hex")}.pdf`;
    await writeFile(tempKey, out);
    times.upload.push(ms(t));

    t = process.hrtime.bigint();
    const expires = Math.floor(Date.now() / 1000) + 300;
    createHmac("sha256", signingKey).update(`${tempKey}:${expires}`).digest("base64url");
    times.sign.push(ms(t));

    await rm(tempKey);
    const total = steps.reduce((sum, s) => sum + times[s][r - 1], 0);
    totals.push(total);
    console.log(
      `run ${r}: ` + steps.map((s) => `${s} ${times[s][r - 1].toFixed(0)}ms`).join(", ") + ` = ${total.toFixed(0)}ms`,
    );
    lastStamped = out;
  }

  const peakMb = process.resourceUsage().maxRSS / 1024;
  const totalMedian = median(totals);
  const stampOnly = median(times.load) + median(times.stamp) + median(times.save);
  console.log("");
  console.log(`pages ${pageCount}, source ${(sourceSize / 1048576).toFixed(1)} MB, stamped ${(lastStamped!.length / 1048576).toFixed(1)} MB`);
  console.log("median: " + steps.map((s) => `${s} ${median(times[s]).toFixed(0)}ms`).join(", "));
  console.log(`median load+stamp+save: ${stampOnly.toFixed(0)}ms`);
  console.log(`median total (local): ${totalMedian.toFixed(0)}ms; first run (cold): ${totals[0].toFixed(0)}ms`);
  console.log(`margin to ${LIMIT_MS / 1000}s: ${((LIMIT_MS - totalMedian) / 1000).toFixed(1)}s (local); ` +
    `room for a ${(LIMIT_MS / totalMedian).toFixed(1)}x slower machine`);
  console.log(`peak RSS: ${peakMb.toFixed(0)} MB`);

  // A small copy with the first 3 stamped pages, to check by eye.
  const stampedDoc = await PDFDocument.load(lastStamped!);
  const preview = await PDFDocument.create();
  const pages = await preview.copyPages(stampedDoc, [0, 1, 2].filter((i) => i < stampedDoc.getPageCount()));
  pages.forEach((p) => preview.addPage(p));
  preview.setAuthor(meta.author);
  preview.setSubject(meta.subject);
  const previewPath = `${OUT_DIR}/stamped-first-3-pages${path.basename(source) === "sample-300.pdf" ? "" : "-" + path.parse(source).name}.pdf`;
  await writeFile(previewPath, await preview.save());
  console.log(`preview: ${previewPath}`);
}

main().catch((err) => {
  if (err instanceof StampInputError) {
    console.error(`Error: ${err.message}`);
    process.exit(2);
  }
  console.error(err);
  process.exit(1);
});
