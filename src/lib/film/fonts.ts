// The film's three voices. The app exposes the self-hosted fonts as CSS variables (src/lib/fonts.ts); the literal family names are kept as
// fallbacks. Use these only inside a style="..." attribute (a presentation attribute cannot resolve var()).
export const FONT = {
  barlow: "var(--font-barlow), 'Barlow Semi Condensed', sans-serif",
  mono: "var(--font-dm-mono), 'DM Mono', monospace",
  sans: "var(--font-dm-sans), 'DM Sans', sans-serif",
} as const;
