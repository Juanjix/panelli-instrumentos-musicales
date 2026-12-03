import localFont from "next/font/local";

/*
 * Damero type system (RFC-006.2). Self-hosted, SIL Open Font License 1.1
 * (see src/fonts/LICENSE-*.txt). Latin subsets cover Spanish (á é í ó ú ü ñ ¿ ¡ « »).
 *
 * - Inter Display: Inter instanced at optical size 32, weights 500–800.
 *   Headlines, product names and the wordmark (same face as the logo proposal).
 * - Hanken Grotesk 400–700: interface, body, prices and data (tabular numerals).
 */
export const interDisplay = localFont({
  src: [{ path: "../fonts/inter-display-latin.woff2", style: "normal", weight: "500 800" }],
  variable: "--font-inter-display",
  display: "swap",
});

export const hankenGrotesk = localFont({
  src: [{ path: "../fonts/hanken-grotesk-latin.woff2", style: "normal", weight: "400 700" }],
  variable: "--font-hanken",
  display: "swap",
});
