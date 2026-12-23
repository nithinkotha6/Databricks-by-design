"use client";

import { useSim } from "@/sim/context";
import { useDrift, type DriftFields } from "./store";

/** A what-if that restarts the step: reset first (it wipes the step's slice), then set the learner's choices, then play. */
export function useRestart() {
  const { player } = useSim();
  return (patch: Partial<DriftFields>) => {
    const { set, ...keep } = useDrift.getState();
    player.reset();
    set({ ...keep, ...patch });
    player.play();
  };
}
