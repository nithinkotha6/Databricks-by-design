"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { parseRoute, type RouteContext } from "@/lib/routes";

/** The current route as Home / Track / Lesson / Guide. Render inside <Suspense> (URL data). */
export function useRoute(): RouteContext {
  const pathname = usePathname();
  return useMemo(() => parseRoute(pathname), [pathname]);
}
