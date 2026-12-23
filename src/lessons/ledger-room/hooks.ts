"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Timers for a "Show me" that plays a short sequence of learner actions (select this, then that).
 * They are cleared when the step's overlays unmount, so a sequence never lands on the next step.
 */
export function useSchedule() {
  const ids = useRef<number[]>([]);
  useEffect(() => {
    const live = ids.current;
    return () => live.forEach((id) => window.clearTimeout(id));
  }, []);
  return useCallback((fn: () => void, ms: number) => {
    ids.current.push(window.setTimeout(fn, ms));
  }, []);
}
