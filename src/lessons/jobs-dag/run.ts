"use client";

import { useState } from "react";
import { animate, motionValue, useMotionValueEvent, type AnimationPlaybackControls } from "framer-motion";
import { useT } from "@/sim/context";

/*
 * The run clocks of lesson 10.01. A run is the estate's `runDag` result; these hooks only say how many seconds of it have passed (modelled seconds, not wall time).
 *   RUNT / startRun / stopRun   a learner-started run (steps 3 to 5): a motion value that counts up on its own, zeroed by `stopRun` on entry and Reset
 *   usePlayheadSec              a run that follows the step's playhead (steps 1, 6 and 7)
 */

export const RUNT = motionValue(0);
let playing: AnimationPlaybackControls | null = null;

export const stopRun = (): void => {
  playing?.stop();
  playing = null;
  RUNT.set(0);
};

/** Start (or restart) a run of `endSec` modelled seconds, `msPerSec` real milliseconds per modelled second. */
export const startRun = (endSec: number, msPerSec = 4): void => {
  playing?.stop();
  RUNT.set(0);
  playing = animate(RUNT, endSec + 2, { duration: ((endSec + 2) * msPerSec) / 1000, ease: "linear" });
};

/** The learner-started run's second, in steps of `step` seconds. */
export function useRunSec(step = 4): number {
  const [k, setK] = useState(() => Math.floor(RUNT.get() / step));
  useMotionValueEvent(RUNT, "change", (v) => {
    const n = Math.floor(v / step);
    setK((p) => (p === n ? p : n));
  });
  return k * step;
}

/** The second of a run that starts at `startMs` of the step's playhead and plays `msPerSec` real milliseconds per modelled second. */
export function usePlayheadSec(startMs: number, msPerSec: number, step = 5): number {
  const t = useT();
  const [k, setK] = useState(() => Math.floor(Math.max(0, t.get() - startMs) / msPerSec / step));
  useMotionValueEvent(t, "change", (v) => {
    const n = Math.floor(Math.max(0, v - startMs) / msPerSec / step);
    setK((p) => (p === n ? p : n));
  });
  return k * step;
}
