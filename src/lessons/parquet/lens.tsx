"use client";

import { useMemo, type ReactNode } from "react";
import { SimContext, useSim } from "@/sim/context";
import { project, type Station } from "@/sim/iso";
import { InspectLens } from "@/sim/primitives/Lens";
import { LENS } from "./world";
import { useParquet } from "./store";

/**
 * The Inspect lens of this lesson (Visual Bible 5.4, 7.8): one circle, always in the same place at
 * the right of the crate, with a 1 px leader to the crate. A step opens it by script
 * (`scripted`); the learner can close it, and click the crate to open it again (`lensForced`).
 * While it is open, ambient motion in the world pauses (Visual Bible 7.9).
 */
export function useLens(scripted: boolean) {
  const forced = useParquet((s) => s.lensForced);
  const open = forced ?? scripted;
  return {
    open,
    close: () => useParquet.getState().set({ lensForced: false }),
    show: () => useParquet.getState().set({ lensForced: true }),
  };
}

/** The lens, with this lesson's position. `target` is the crate's top in frame coordinates (the leader's foot). */
export function CrateLens({ open, onClose, target, label, children }: { open: boolean; onClose?: () => void; target: readonly [number, number]; label: string; children: ReactNode }) {
  return (
    <InspectLens cx={LENS.cx} cy={LENS.cy} r={LENS.r} open={open} leaderTo={target} onClose={onClose} label={label}>
      {children}
    </InspectLens>
  );
}

/** Pauses the ambient loops (belts, bots) of everything inside while `on` is true. */
export function PauseAmbient({ on, children }: { on: boolean; children: ReactNode }) {
  const sim = useSim();
  const value = useMemo(() => ({ ...sim, ambient: sim.ambient && !on }), [sim, on]);
  return <SimContext.Provider value={value}>{children}</SimContext.Provider>;
}

/** A world point (c, r, h) in frame coordinates at a station. */
export const frameAt = (st: Station, c: number, r: number, h = 0) => project(st, c, r, h);
