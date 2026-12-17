// Task 0.6: builds a fake scanned book to test the PDF stamp (spec 4.12, 5.6).
// 300 A4 pages, each a full-page gray JPEG at 150 dpi (1240 x 1754), about 150 KB per page,
// so the file lands at about 45 MB, like a real scanned book.
//
//   npm run pdf:sample                      -> pdf-test-output/sample-300.pdf
//   npm run pdf:sample -- --pages 300 --kb 150 --out pdf-test-output/x.pdf
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import jpeg from "jpeg-js";
import { PDFDocument } from "pdf-lib";

const A4 = { width: 595.28, height: 841.89 };
const DPI = 150;
const PX_W = Math.round((A4.width / 72) * DPI); // 1240
const PX_H = Math.round((A4.height / 72) * DPI); // 1754
const VARIANTS = 12; // distinct page images; each page still gets its own copy in the file

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

/** Deterministic random numbers, so every run builds the same file. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

const QUALITY = 75; // a common JPEG quality for scanned books
const GRAIN = 6; // light paper grain, +-3 gray levels

/**
 * A page that looks like a scan: off-white paper with light grain, and lines of "words"
 * made of thin vertical strokes. `density` is the share of text lines that hold text;
 * it is tuned so the page reaches the target size.
 */
function pagePixels(seed: number, density: number): Uint8Array {
  const rand = rng(seed);
  const data = new Uint8Array(PX_W * PX_H * 4);
  const margin = 120;
  const lineHeight = 34;
  const ink = new Uint8Array(PX_W);
  let lineHasText = false;
  for (let y = 0; y < PX_H; y++) {
    const row = y % lineHeight;
    if (row === 0) {
      ink.fill(0);
      lineHasText = rand() < density;
      let x = margin;
      while (lineHasText && x < PX_W - margin) {
        const word = 20 + Math.floor(rand() * 70);
        for (let k = x; k < Math.min(x + word, PX_W - margin); k++) ink[k] = k % 9 < 2 ? 1 : 0;
        x += word + 10 + Math.floor(rand() * 12);
      }
    }
    const inLine = lineHasText && y > margin && y < PX_H - margin && row < 18;
    for (let x = 0; x < PX_W; x++) {
      const v = inLine && ink[x] ? 60 : 232 + Math.round((rand() - 0.5) * GRAIN);
      const o = (y * PX_W + x) * 4;
      data[o] = data[o + 1] = data[o + 2] = v;
      data[o + 3] = 255;
    }
  }
  return data;
}

function encode(seed: number, density: number): Uint8Array {
  return jpeg.encode({ data: pagePixels(seed, density), width: PX_W, height: PX_H }, QUALITY).data;
}

/** Finds the text density that gives about the target size per page. */
function tune(targetBytes: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2;
    if (encode(1, mid).length > targetBytes) hi = mid;
    else lo = mid;
  }
  return lo;
}

async function main() {
  const pages = Number(arg("pages", "300"));
  const targetKb = Number(arg("kb", "150"));
  const out = arg("out", "pdf-test-output/sample-300.pdf");

  const density = tune(targetKb * 1024);
  const images = Array.from({ length: VARIANTS }, (_, i) => encode(i + 1, density));
  const avgKb = images.reduce((a, b) => a + b.length, 0) / images.length / 1024;
  console.log(`JPEG ${PX_W}x${PX_H} (${DPI} dpi), quality ${QUALITY}, text on ${Math.round(density * 100)}% of lines, about ${avgKb.toFixed(0)} KB per page`);

  const doc = await PDFDocument.create();
  for (let p = 0; p < pages; p++) {
    const img = await doc.embedJpg(images[p % VARIANTS]);
    const page = doc.addPage([A4.width, A4.height]);
    page.drawImage(img, { x: 0, y: 0, width: A4.width, height: A4.height });
  }
  const bytes = await doc.save({ objectsPerTick: Infinity });
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, bytes);
  console.log(`${pages} pages, ${(bytes.length / 1024 / 1024).toFixed(1)} MB -> ${out}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
