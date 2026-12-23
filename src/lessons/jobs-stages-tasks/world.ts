import type { Footprint, Station } from "@/sim/iso";
import { slotOf, slotTop, STATIONS } from "../spark-floor";
import { CORES } from "./plan";

/*
 * Lesson-local geometry on the shared Spark floor. The stages of a job are line segments side by side along the
 * corridor between the two bay rows (the sorting hub stands in it); the 32 slot pads are the 4 workstations' pads.
 */

/** The whole floor for steps with no job on it. */
export const IDLE_STATION: Station = STATIONS.floor;
/** The bays, hub and out lane close enough to read tags on the pads, raised so a timeline fits underneath. */
export const JOB_STATION: Station = { fc: 22, fr: 11, s: 0.76, cx: 487, cy: 365 };

/** The corridor the stage segments occupy. */
export const LINE = { c0: 11.6, c1: 33.2, r0: 8, r1: 14.9 } as const;

/** Segment i of n: equal slices of the corridor, west to east. */
export function segment(i: number, n: number): Footprint {
  const w = (LINE.c1 - LINE.c0) / Math.max(1, n);
  return { c0: LINE.c0 + i * w, c1: LINE.c0 + (i + 1) * w, r0: LINE.r0, r1: LINE.r1, h: 0 };
}

/** Where slot g's tag stands: on its pad (executor-major order, as the scheduler numbers slots). */
export function tagAt(g: number): [number, number, number] {
  const { bay, core } = slotOf(g, CORES);
  return slotTop(bay, core, 0.22);
}

/** The plan card's frame rectangle [x0, y0, x1, y1]: bottom left, under the floor's left corner and above the legend pill. */
export const PLAN_RECT = [48, 556, 292, 744] as const;
/** The Timeline's frame rectangle [x, y, w, h]: right of the plan card, clear of the control panel. */
export const TIMELINE_RECT = [302, 570, 352, 174] as const;
