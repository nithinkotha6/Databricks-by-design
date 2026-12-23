import localFont from "next/font/local";

/**
 * Three voices, self-hosted (Visual Bible 3): no runtime font CDN.
 * Product — DM Sans (variable) · Factory — Barlow Semi Condensed · Machine — DM Mono.
 */

export const dmSans = localFont({
  src: "../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  variable: "--font-dm-sans",
  weight: "100 1000",
  display: "swap",
  fallback: ["Segoe UI", "system-ui", "sans-serif"],
});

export const barlowSemiCondensed = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-barlow",
  display: "swap",
  fallback: ["Arial Narrow", "sans-serif"],
});

export const dmMono = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/dm-mono/files/dm-mono-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/dm-mono/files/dm-mono-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--font-dm-mono",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Consolas", "ui-monospace", "monospace"],
});

export const fontVariables = `${dmSans.variable} ${barlowSemiCondensed.variable} ${dmMono.variable}`;
