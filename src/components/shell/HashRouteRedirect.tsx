"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * The Visual Bible writes routes Algo Lab-style (`#/delta-log/4`, `#/track/02`, `#/guide/crate`).
 * Those links keep working: a hash route is replaced by its App Router path.
 */
export function HashRouteRedirect() {
  const router = useRouter();
  useEffect(() => {
    const follow = () => {
      const hash = window.location.hash;
      if (hash.startsWith("#/")) router.replace(hash.slice(1) || "/");
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [router]);
  return null;
}
