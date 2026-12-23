"use client";

import { useRef, useState } from "react";
import { useMotionValueEvent } from "framer-motion";
import { useT } from "@/sim/context";

/** How many of the ascending times (ms) the playhead has reached. */
export function countReached(times: readonly number[], v: number): number {
  let lo = 0;
  let hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= v + 0.5) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Re-renders only when the playhead crosses one of the ascending `times`; returns how many it has reached. */
export function useReached(times: readonly number[]): number {
  const t = useT();
  const [, rerender] = useState(0);
  const latest = useRef(countReached(times, t.get()));
  useMotionValueEvent(t, "change", (v) => {
    const next = countReached(times, v);
    if (next !== latest.current) {
      latest.current = next;
      rerender((n) => n + 1);
    }
  });
  return countReached(times, t.get());
}

/**
 * Pushes derived state into the Base's store as the playhead moves (an event handler, never an
 * effect): `at(ms)` returns the patch for that moment; it is applied only when it changes.
 */
export function useDrive<P extends object>(apply: (patch: P) => void, at: (ms: number) => P) {
  const t = useT();
  const last = useRef("");
  useMotionValueEvent(t, "change", (v) => {
    const patch = at(v);
    const key = JSON.stringify(patch);
    if (key !== last.current) {
      last.current = key;
      apply(patch);
    }
  });
}
