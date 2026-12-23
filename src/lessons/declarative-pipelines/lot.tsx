"use client";

import { useState } from "react";
import { animate, motionValue, useMotionValueEvent } from "framer-motion";
import { useT } from "@/sim/context";
import { inspectOf, LotBase, NODE_AT, PIPELINE_DEFS, PRINTER_AT, STATIONS, type SpecLine } from "../pipeline-line";

/*
 * The lot of lesson 09.01. `Base` draws the quiet lot under every step (zone floors, lectern, control panel, dock: no bay is built); each step's
 * Scene draws its own `LotBase` over it (same geometry) with the bays, belts, roll and strip its story needs. `BUILD` holds the self-assembly
 * progress of steps 1 and 2 as module-level motion values, driven from the learner's click handlers and zeroed by `resetBuild` on entry and Reset.
 */

export const ST = STATIONS.line;
/** The line station raised above the Inspect drawer (and nudged down so the lectern is not cut off by the top edge). */
export const ST_RAISED = { ...inspectOf(STATIONS.line), cy: inspectOf(STATIONS.line).cy + 78 };

export function Base() {
  return <LotBase progress={{ bronze: 0, silver: 0, gold: 0 }} caseState={false} fed={false} phase="idle" roll={false} strip={false} />;
}

export const BUILD = { bronze: motionValue(0), silver: motionValue(0), gold: motionValue(0), graph: motionValue(0) };

export const resetBuild = (): void => {
  for (const v of Object.values(BUILD)) v.set(0);
};

/** A bay assembles itself: its outline draws on, then it fills in. */
export const assemble = (layer: "bronze" | "silver" | "gold"): void => {
  animate(BUILD[layer], 1, { duration: 2.2, ease: "easeInOut" });
};

/** The graph's arrows draw in one after another, from 0 (or `from`) to `to`. */
export const drawGraph = (to: number, from = 0, delay = 0): void => {
  BUILD.graph.set(from);
  animate(BUILD.graph, to, { duration: 1.4, delay, ease: "easeInOut" });
};

/** The playhead in ms, re-rendering every `step` ms (for scenes whose state follows a timeline). */
export function useTick(step = 100): number {
  const t = useT();
  const [tick, setTick] = useState(() => Math.floor(t.get() / step));
  useMotionValueEvent(t, "change", (v) => {
    const k = Math.floor(v / step);
    setTick((p) => (p === k ? p : k));
  });
  return tick * step;
}

/** The sheet's lines: one per definition (`layer.name`, tagged ST or MV). */
export const SPEC_LINES: readonly SpecLine[] = PIPELINE_DEFS.map((d) => ({ text: `${d.layer}.${d.short}`, kind: d.kind }));

/** World points (c, r, h) the plates and callouts point at. */
export const AT = {
  spec: [4, 3.7, 1.9] as const,
  panel: [34, 3.5, 1.5] as const,
  roll: [PRINTER_AT[0], PRINTER_AT[1], 0.9] as const,
  strip: [30, 9.6, 3.9] as const,
  intake: [8.6, 15, 0.4] as const,
  flow0: [24, 15, 0.4] as const,
  flow1: [40, 15, 0.4] as const,
  bronze: NODE_AT.bronze,
  silver: NODE_AT.silver,
  gold: NODE_AT.gold,
  view: NODE_AT.view,
  sibling: NODE_AT.sibling,
};
