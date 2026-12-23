"use client";

import { useRef, useState } from "react";
import { useMotionValueEvent } from "framer-motion";
import { useSim, useT } from "@/sim/context";
import { AXIS_MIN, MS_PER_MIN, T0 } from "./model";
import { useTrig, type TriggerFields } from "./store";

/** A what-if that restarts the step: reset first (it wipes the step's slice), then set the learner's choices, then play. */
export function useRestart() {
  const { player } = useSim();
  return (patch: Partial<TriggerFields>) => {
    const { set, ...keep } = useTrig.getState();
    player.reset();
    set({ ...keep, ...patch });
    player.play();
  };
}

/** The simulated minute of the day at the playhead (`base` = the minute at T0), quantised so the scene re-renders only every `quantum` minutes. */
export function useSimMinute(base = 0, span = AXIS_MIN, quantum = 5): number {
  const t = useT();
  const q = (v: number) => Math.floor(Math.min(span, Math.max(0, (v - T0) / MS_PER_MIN)) / quantum) * quantum + base;
  const [, rerender] = useState(0);
  const latest = useRef(q(t.get()));
  useMotionValueEvent(t, "change", (v) => {
    const next = q(v);
    if (next !== latest.current) {
      latest.current = next;
      rerender((n) => n + 1);
    }
  });
  return q(t.get());
}
