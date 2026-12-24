"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { buildingLabel, getLessonMeta, getTrack } from "@/content/catalog";
import { useRoute } from "@/hooks/use-route";

interface Crumb {
  label: string;
  href?: string;
  /** Stable IDs (Field Guide objects) are set in the machine voice. */
  mono?: boolean;
}

/**
 * Breadcrumb — Visual Bible 11.4 and screen spec A.3, in `body-s`:
 * "01 Visitor Center › Factory Tour: The Life of a Query › Step 1/9".
 * Earlier segments are links in secondary text; the last segment is primary.
 */
export function Breadcrumb({ className }: { className?: string }) {
  const route = useRoute();
  const pathname = usePathname().replace(/\/+$/, "");
  const crumbs: Crumb[] = [];

  if (route.kind === "lesson") {
    const lesson = getLessonMeta(route.slug);
    const track = lesson && getTrack(lesson.trackId);
    if (lesson && track) {
      crumbs.push(
        { label: buildingLabel(track), href: routes.track(track.id) },
        { label: lesson.title, href: routes.lesson(lesson.slug) },
        { label: `Step ${route.step}/${lesson.stepCount}` },
      );
    }
  } else if (route.kind === "track") {
    const track = getTrack(route.trackId);
    if (track) crumbs.push({ label: "Campus", href: routes.home() }, { label: buildingLabel(track) });
  } else if (route.kind === "guide") {
    crumbs.push({ label: "Field Guide", href: route.objectId ? routes.guide() : undefined });
    if (route.objectId) crumbs.push({ label: route.objectId, mono: true });
  } else if (route.kind === "home") {
    crumbs.push({ label: "Campus" });
  } else if (pathname === routes.start()) {
    crumbs.push({ label: "Start here" });
  }

  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0", className)}>
      <ol className="flex min-w-0 items-center gap-1.5 type-body-s">
        {crumbs.map((crumb, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={`${crumb.label}-${i}`} className={cn("flex min-w-0 items-center gap-1.5", last ? "shrink-0" : "shrink")}>
              {i > 0 && (
                <span className="text-text-secondary" aria-hidden>
                  ›
                </span>
              )}
              {crumb.href && !last ? (
                <Link href={crumb.href} className="truncate text-text-secondary hover:text-text-primary hover:underline">
                  {crumb.label}
                </Link>
              ) : (
                <span className={cn("truncate text-text-primary", crumb.mono && "type-mono-s")} aria-current={last ? "page" : undefined}>
                  {crumb.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
