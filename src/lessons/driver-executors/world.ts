import type { Footprint } from "@/sim/iso";
import { BOOTH_DESK, MAX_BAYS, ZONES, bay, type LanePath } from "../spark-floor";

/*
 * Lesson 03.01 geometry on the shared Spark floor (../spark-floor/world.ts): the order terminal
 * (a notebook) stands west of the control booth, outside the cluster hall; the booth roof holds the
 * task queue (dashed tags) and the blueprint roll; the result gauge stands against the booth's east side.
 */

/** The order terminal (the notebook, a Spark Connect client): west of the booth, 0.6 × 0.6 × 1. */
export const TERMINAL: Footprint = { c0: 10.2, c1: 10.8, r0: 1.2, r1: 1.8, h: 1 };
export const TERMINAL_TOP: [number, number, number] = [10.5, 1.5, 1];

const FRONT_R = 3.2;
/** The query travels terminal → in front of the booth; the answer comes back the same way. */
export const TERMINAL_TO_BOOTH: LanePath = [[10.5, 2.1, 1.05], [10.5, FRONT_R, 1.05], [BOOTH_DESK[0], FRONT_R, 1.05]];
export const BOOTH_TO_TERMINAL: LanePath = [...TERMINAL_TO_BOOTH].reverse();
/** Where a finished task's result reaches the booth. */
export const BOOTH_FRONT: [number, number, number] = [BOOTH_DESK[0], ZONES.booth.r1 + 0.1, 1.2];

/** The booth roof (h = 2): the blueprint roll on the west half, the task queue on the east half. */
export const ROOF_H = ZONES.booth.h;
export const ROLL_AT: [number, number, number] = [18.85, 1.25, ROOF_H];
export const PILE_AT: [number, number] = [19.75, 1.55];
/** Tasks leave the booth from the queue. */
export const DEAL_FROM: [number, number, number] = [PILE_AT[0], PILE_AT[1], ROOF_H + 0.15];

/** The pile of result trays the driver holds (step 6) stands at the booth's south-east corner; each tray is 0.1 tall. */
export const STACK_AT: [number, number] = [21.5, 3.4];
export const TRAY_H = 0.1;

/** The cluster hall for `executors` workers: the booth and the bays it uses. */
export function hallOf(executors: number): Footprint {
  const e = Math.max(1, Math.min(MAX_BAYS, executors));
  const last = bay(e - 1);
  const lastCol = Math.max(...Array.from({ length: e }, (_, i) => bay(i).c1));
  const rows = e > 1 ? bay(1).r1 : last.r1;
  return { c0: 12.2, c1: Math.max(lastCol + 0.8, ZONES.booth.c1 + 0.5), r0: 0.15, r1: rows + 0.9, h: 0 };
}

/** The four workstations added in step 5 (bays 4–7): the focal block under the Predict freeze. */
export const EXTRA_BAYS: Footprint = (() => {
  const fs = [4, 5, 6, 7].map(bay);
  return { c0: Math.min(...fs.map((f) => f.c0)) - 0.4, c1: Math.max(...fs.map((f) => f.c1)) + 0.4, r0: Math.min(...fs.map((f) => f.r0)) - 0.4, r1: Math.max(...fs.map((f) => f.r1)) + 0.4, h: 0 };
})();
