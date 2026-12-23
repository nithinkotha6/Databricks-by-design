import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

/** Public learning pages are open to crawlers; a learner's own record and the internal component gallery are not. */
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/completion/", "/design-system/"] }],
    ...(base ? { sitemap: `${base}/sitemap.xml` } : {}),
  };
}
