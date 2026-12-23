import type { Metadata } from "next";

/**
 * The address the site is served from, used for canonical links and the sitemap. On Vercel the production domain is
 * picked up automatically; set NEXT_PUBLIC_SITE_URL to use another one (for example `https://learn.example.com`).
 * With neither, there is no address to claim, so canonical links and the sitemap are left out.
 */
export function siteUrl(): string | null {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const raw = explicit || (vercel ? `https://${vercel}` : "");
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

/** Every page is exported as `<path>/index.html`, so the canonical address ends in a slash. */
export const withSlash = (path: string) => (path.endsWith("/") ? path : `${path}/`);

/** `alternates.canonical` for a page, when the site address is known. */
export function canonical(path: string): Pick<Metadata, "alternates"> {
  return siteUrl() ? { alternates: { canonical: withSlash(path) } } : {};
}
