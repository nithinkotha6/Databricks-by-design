import type { MetadataRoute } from "next";
import { LESSON_INDEX, TRACKS } from "@/content/catalog";
import { FIELD_GUIDE } from "@/content/field-guide";
import { routes } from "@/lib/routes";
import { siteUrl, withSlash } from "@/lib/site";

export const dynamic = "force-static";

/** The public learning pages: home, every track, every lesson step, and the Field Guide. Empty when the site address is unknown. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  if (!base) return [];
  const paths = [
    routes.home(),
    routes.start(),
    ...TRACKS.map((t) => routes.track(t.id)),
    ...LESSON_INDEX.flatMap((l) => Array.from({ length: l.stepCount }, (_, i) => routes.lesson(l.slug, i + 1))),
    routes.guide(),
    ...FIELD_GUIDE.map((o) => routes.guide(o.id)),
  ];
  return paths.map((path) => ({ url: `${base}${withSlash(path)}` }));
}
