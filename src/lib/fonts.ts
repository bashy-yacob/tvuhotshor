// The site's fonts (spec 2.3), defined in this one place. All are served from the
// site's own domain via next/font/local; nothing loads from Google Fonts or a CDN.
// Files: src/fonts/ (subset to Hebrew, basic Latin, punctuation and ₪; OFL licensed).
// To change a font: replace the file and the entry here. Tokens in globals.css
// (--font-title, --font-heading, --font-body) pick up the change.
import localFont from "next/font/local";

/** Noto Rashi Hebrew: the logo and the main H1 only. */
export const rashi = localFont({
  src: "../fonts/NotoRashiHebrew-Variable.woff2",
  variable: "--font-rashi",
  weight: "100 900",
  display: "swap",
});

/** Frank Ruhl Libre: headings, menu, kickers. */
export const frank = localFont({
  src: "../fonts/FrankRuhlLibre-Variable.woff2",
  variable: "--font-frank",
  weight: "300 900",
  display: "swap",
});

/** Assistant: body text. */
export const assistant = localFont({
  src: "../fonts/Assistant-Variable.woff2",
  variable: "--font-assistant",
  weight: "200 800",
  display: "swap",
});

export const fontVariables = `${rashi.variable} ${frank.variable} ${assistant.variable}`;
