import { project, type Station } from "@/sim/iso";
import { LOTS } from "../delta-log/world";

/*
 * Lesson 02.04 geometry. The two lots are the ones lesson 02.02 uses (the table's yard on the left, the
 * ledger room on the right); the yard's crate slots are denser here because a statement can write up to a
 * dozen new files next to the twelve that exist: a wall of 6 columns by 5 rows.
 */

export const STATIONS = {
  /** The 02.02 framing, a little up and left so the newest pages stay clear of the control panel. */
  rest: { fc: 9.4, fr: 14, s: 1.3, cx: 470, cy: 392 },
  /** Raised and smaller, so the Inspect drawer (the bottom 40%) covers only empty ground. */
  inspect: { fc: 9.4, fr: 14, s: 1.05, cx: 487, cy: 285 },
} satisfies Record<string, Station>;

export const COLS = 6;
/** Crate size in tiles (a wall crate in 02.02 is 0.9). */
export const SLOT = 0.66;
/** Slots 0 to 11 hold files A to L; the next file a statement writes goes in slot 12, then 13, and so on. */
export const FIRST_NEW = 12;
export const SLOTS = 30;

/** A slot's corner inside the yard lot, in tiles. */
export const slotUV = (i: number): { u: number; v: number } => ({ u: 0.58 + (i % COLS) * 0.82, v: 0.55 + Math.floor(i / COLS) * 0.95 });

/** A slot's corner in world (column, row). `scale` shrinks a crate toward the middle of its slot. */
export const slotWorld = (i: number, scale = 1): { c: number; r: number } => {
  const { u, v } = slotUV(i);
  const pad = (SLOT * (1 - scale)) / 2;
  return { c: LOTS.yard.c0 + u + pad, r: LOTS.yard.r0 + v + pad };
};

/** The point above a slot's crate where a mark or plate leader lands: world (c, r, h). */
export const slotTop = (i: number, scale = 1, extra = 0): readonly [number, number, number] => {
  const { c, r } = slotWorld(i, scale);
  return [c + (SLOT * scale) / 2, r + (SLOT * scale) / 2, 0.75 * SLOT * scale + extra];
};

/**
 * A plate that stands at a fixed screen spot (left edge `x0`, bottom edge `bottom`) while its leader reaches a
 * world point. The wall fills the middle of the scene, so its plates stand in the free columns beside it:
 * `RIGHT` above the room, `LEFT` below the yard.
 */
export const plateAt = (anchor: readonly [number, number, number], x0: number, bottom: number, station: Station = STATIONS.rest) => {
  const [x, y] = project(station, anchor[0], anchor[1], anchor[2]);
  return { at: anchor, dx: x0 - x, dy: bottom - y };
};
export const RIGHT = { x0: 560, bottoms: [200, 244, 288, 332] } as const;
export const LEFT = { x0: 56, bottoms: [500, 544] } as const;
