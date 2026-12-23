import { project, type Footprint, type Station } from "@/sim/iso";
import { STATIONS, ZONES, viewOf } from "../repair-bay";

/*
 * Lesson 14.02 geometry. The world is the Repair Bay lot (../repair-bay). Four branches replay in the lot's zones: the SKEW branch on the wall's model floor (stage 17 of the demo query) and the
 * SPILL branch on the memory bench; the WAITING and SCAN branches replay in two areas of the (otherwise unused) queue zone and the SHUFFLE branch in the line zone, all drawn by ./areas.tsx.
 * Steps 1, 7, 8 and 9 rest at the repair bay.
 *
 * Layout rule of the lesson: a screen-space profile card and a mini decision tree sit in the LEFT column of the frame (x 48 to 388), the replay in the rest. `lean` shifts and shrinks a station so
 * its content lands right of the column; `footAt` finds the world foot point that puts a pinned (screen-aligned) card at a given frame position.
 */

export const AREA = {
  wait: { c0: 33, c1: 46, r0: 33.5, r1: 49, h: 0 },
  scan: { c0: 48, c1: 61, r0: 33.5, r1: 49, h: 0 },
  shuffle: { c0: 4, c1: 30, r0: 21, r1: 29.5, h: 0 },
} as const satisfies Record<string, Footprint>;

/** Shift a station right (`dx` frame px) and shrink it (`k`) so its content clears the left column. */
export const lean = (st: Station, dx = 150, k = 0.84): Station => ({ ...st, s: Math.floor(st.s * k * 100) / 100, cx: st.cx + dx });

/** The world foot (c, r) that puts a pinned card standing at height h at frame position (x, y) when resting at `st`. */
export function footAt(st: Station, x: number, y: number, h = 0): [number, number] {
  const o = project(st, 0, 0, h);
  const a = project(st, 1, 0, h);
  const b = project(st, 0, 1, h);
  const ax = a[0] - o[0];
  const ay = a[1] - o[1];
  const bx = b[0] - o[0];
  const by = b[1] - o[1];
  const det = ax * by - ay * bx;
  const dx = x - o[0];
  const dy = y - o[1];
  return [(dx * by - dy * bx) / det, (ax * dy - ay * dx) / det];
}

export const ST = {
  /** Steps 1, 7, 8, 9: the repair bay, the console table in the right half (the decision tree stands on it). */
  bay: { fc: 40, fr: 10.6, s: 0.9, cx: 700, cy: 560 } satisfies Station,
  wait: lean(viewOf(AREA.wait, 120), 200, 0.95),
  scan: lean(viewOf(AREA.scan, 160), 190, 0.95),
  shuffle: lean(viewOf(AREA.shuffle, 120), 190, 0.95),
  skew: lean(STATIONS.stages, 170, 0.86),
  spill: lean(STATIONS.workbench, 170, 0.9),
} as const;

/** The profile card's frame rectangle (top-left column) and where the mini tree stands under it. */
export const CARD = { x: 48, y: 138, w: 340 } as const;
export const MINI_TREE = { x: CARD.x + CARD.w / 2, y: 610, scale: 0.5 } as const;

export { ZONES };

/** Playhead length of the what-if steps (ms). */
export const TL = { start: 300 } as const;
