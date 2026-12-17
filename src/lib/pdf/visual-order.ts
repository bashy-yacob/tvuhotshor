// Visual ordering for one line of text in a right-to-left paragraph (spec 4.12, PDF stamp).
// pdf-lib draws characters in the order it gets them and knows nothing about bidi,
// so the stamp line is reordered here first. This is a small subset of the Unicode
// bidi algorithm (UAX #9): one line, base direction RTL, no explicit embeddings.
// Enough for names, emails and order numbers. Not enough for nikud or Arabic.

type BidiType = "R" | "L" | "EN" | "CS" | "N";

const HEBREW = /[֐-׿יִ-ﭏ]/;
const DIGIT = /[0-9]/;
const LETTER = /\p{L}/u;
// Separators that join two digits into one number (UAX #9 rule W4, simplified).
const NUMBER_SEPARATOR = /[.,:/\-]/;

const MIRROR: Record<string, string> = {
  "(": ")", ")": "(",
  "[": "]", "]": "[",
  "{": "}", "}": "{",
  "<": ">", ">": "<",
  "«": "»", "»": "«",
};

function typeOf(ch: string): BidiType {
  if (HEBREW.test(ch)) return "R";
  if (DIGIT.test(ch)) return "EN";
  if (LETTER.test(ch)) return "L";
  if (NUMBER_SEPARATOR.test(ch)) return "CS";
  return "N";
}

/** Embedding level of every character: 1 = right-to-left, 2 = left-to-right. */
function resolveLevels(chars: string[]): number[] {
  const types = chars.map(typeOf);

  // W4: one separator between two digits belongs to the number ("2027-0042", "3.5").
  for (let i = 1; i < types.length - 1; i++) {
    if (types[i] === "CS" && types[i - 1] === "EN" && types[i + 1] === "EN") types[i] = "EN";
  }
  for (let i = 0; i < types.length; i++) if (types[i] === "CS") types[i] = "N";

  // W7: digits after a left-to-right letter are left-to-right ("TS-2027").
  let lastStrong: "R" | "L" = "R";
  for (let i = 0; i < types.length; i++) {
    const t = types[i];
    if (t === "R" || t === "L") lastStrong = t;
    else if (t === "EN" && lastStrong === "L") types[i] = "L";
  }

  // N1/N2: neutrals take the direction of the strong text around them when both sides agree,
  // otherwise the paragraph direction (RTL). Digits count as RTL here.
  const strongOf = (t: BidiType): "R" | "L" | null => (t === "L" ? "L" : t === "R" || t === "EN" ? "R" : null);
  const resolved: Array<"R" | "L" | "EN"> = new Array(types.length);
  let i = 0;
  while (i < types.length) {
    const t = types[i];
    if (t !== "N") {
      resolved[i] = t as "R" | "L" | "EN";
      i++;
      continue;
    }
    let end = i;
    while (end < types.length && types[end] === "N") end++;
    const before = i === 0 ? "R" : strongOf(types[i - 1]) ?? "R";
    const after = end === types.length ? "R" : strongOf(types[end]) ?? "R";
    const dir = before === after ? before : "R";
    for (let k = i; k < end; k++) resolved[k] = dir;
    i = end;
  }

  // I1/I2 in an RTL paragraph: R stays at 1, L and digits go up to 2.
  return resolved.map((t) => (t === "R" ? 1 : 2));
}

/**
 * Returns the line in visual order (left to right, as it should be painted).
 * Brackets inside right-to-left text are mirrored, as a bidi-aware renderer would do.
 */
export function toVisualOrder(text: string): string {
  const chars = Array.from(text);
  const levels = resolveLevels(chars);
  const glyphs = chars.map((ch, idx) => (levels[idx] % 2 === 1 ? MIRROR[ch] ?? ch : ch));

  // L2: from the highest level down, reverse every run at that level or above.
  const order = chars.map((_, idx) => idx);
  for (let level = 2; level >= 1; level--) {
    let start = 0;
    while (start < order.length) {
      if (levels[order[start]] < level) {
        start++;
        continue;
      }
      let end = start;
      while (end < order.length && levels[order[end]] >= level) end++;
      const run = order.slice(start, end).reverse();
      order.splice(start, run.length, ...run);
      start = end;
    }
  }
  return order.map((idx) => glyphs[idx]).join("");
}

/**
 * Visual order for a line built from separate fields, like the stamp:
 * every field is its own isolate (as with U+2068 FSI), so a Latin name next to an
 * email does not merge into one left-to-right block, and the fields stay in
 * right-to-left order.
 */
export function fieldsToVisualOrder(fields: string[], separator: string): string {
  const sep = toVisualOrder(separator);
  return fields
    .map(toVisualOrder)
    .reverse()
    .join(sep);
}

/**
 * fontkit (inside pdf-lib) reverses the glyphs of a whole string when its first letter
 * is Hebrew. To paint a visual-order string correctly, it is drawn in pieces: each piece
 * holds letters of one script only, and Hebrew pieces are pre-reversed so that fontkit's
 * reversal brings them back to visual order.
 */
export function splitForFontkit(visual: string): string[] {
  const pieces: Array<{ text: string; hebrew: boolean | null }> = [];
  for (const ch of Array.from(visual)) {
    const kind = HEBREW.test(ch) ? true : LETTER.test(ch) ? false : null;
    const last = pieces[pieces.length - 1];
    if (last && (kind === null || last.hebrew === null || last.hebrew === kind)) {
      last.text += ch;
      if (last.hebrew === null) last.hebrew = kind;
    } else {
      pieces.push({ text: ch, hebrew: kind });
    }
  }
  return pieces.map((p) => (p.hebrew ? Array.from(p.text).reverse().join("") : p.text));
}
