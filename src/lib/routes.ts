/**
 * Routes — Visual Bible 11.1, written as App Router paths.
 * Home (campus) → Track (building) → Lesson (machine) → Step.
 * Bible-style hash links (`#/delta-log/4`) are redirected by HashRouteRedirect.
 */

export const routes = {
  home: () => "/",
  start: () => "/start",
  track: (trackId: string) => `/track/${trackId}`,
  lesson: (slug: string, step = 1) => `/${slug}/${step}`,
  guide: (objectId?: string) => (objectId ? `/guide/${objectId}` : "/guide"),
  completion: () => "/completion",
} as const;

export type RouteContext =
  | { kind: "home" }
  | { kind: "track"; trackId: string }
  | { kind: "lesson"; slug: string; step: number }
  | { kind: "guide"; objectId?: string }
  | { kind: "other" };

/** Static top-level pages that are not lessons (they win over `[lesson]` in the router too). */
const STATIC_PAGES = new Set(["design-system", "completion", "start"]);

/** Reads a pathname (or a Bible-style hash path) into a route context. */
export function parseRoute(pathname: string): RouteContext {
  const parts = pathname.replace(/^#/, "").split("/").filter(Boolean);
  if (parts.length === 0) return { kind: "home" };
  if (parts[0] === "track") return parts[1] ? { kind: "track", trackId: parts[1] } : { kind: "home" };
  if (parts[0] === "guide") return { kind: "guide", objectId: parts[1] };
  if (STATIC_PAGES.has(parts[0])) return { kind: "other" };
  if (parts.length <= 2 && /^[a-z0-9-]+$/.test(parts[0])) {
    const step = parts[1] ? Number(parts[1]) : 1;
    if (Number.isInteger(step) && step >= 1) return { kind: "lesson", slug: parts[0], step };
  }
  return { kind: "other" };
}
