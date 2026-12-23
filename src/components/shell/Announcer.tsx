"use client";

import { useUiStore } from "@/stores/ui";

/**
 * Polite live region for scene descriptions and step changes (Visual Bible 9.2 row 14, 11.7),
 * e.g. "Step 4 of 9, Delta, Wednesday 02:04".
 */
export function Announcer() {
  const announcement = useUiStore((s) => s.announcement);
  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {announcement ? <span key={announcement.id}>{announcement.text}</span> : null}
    </div>
  );
}
