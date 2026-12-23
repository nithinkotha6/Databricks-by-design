import type { Footprint, Station } from "@/sim/iso";

/*
 * Lesson 02.02 geometry. Two lots of 6 × 6 tiles step down the iso diagonal: the yard (the table's
 * folder, left) and the ledger room (its `_delta_log`, right). Inside a lot, `u` runs east (+c) and
 * `v` runs south (+r), so the south edge (v = 6) faces the viewer on the left.
 */

export type LotId = "yard" | "room";

export const LOTS: Record<LotId, { c0: number; r0: number }> = {
  yard: { c0: 3, r0: 11 },
  room: { c0: 9.8, r0: 11 },
};

/** A world point from lot-local (u, v, h). */
export const at = (lot: LotId, u: number, v: number, h = 0): [number, number, number] => [LOTS[lot].c0 + u, LOTS[lot].r0 + v, h];

/** A footprint from lot-local bounds. */
export const box = (lot: LotId, u0: number, u1: number, v0: number, v1: number, h: number): Footprint => ({
  c0: LOTS[lot].c0 + u0,
  c1: LOTS[lot].c0 + u1,
  r0: LOTS[lot].r0 + v0,
  r1: LOTS[lot].r0 + v1,
  h,
});

export const STATIONS = {
  rest: { fc: 9.4, fr: 14, s: 1.3, cx: 487, cy: 420 },
  /** The same framing raised and a little smaller, so the Inspect drawer (the bottom 40%) covers only empty ground. */
  inspect: { fc: 9.4, fr: 14, s: 1.05, cx: 487, cy: 285 },
} satisfies Record<string, Station>;

/* ── The yard ─────────────────────────────────────────────────────────────────────────────── */

export const YARD = { u0: 0.3, u1: 5.7, v0: 0.3, v1: 5.5 } as const;
/** The gate gap on the yard's south edge, as fractions along it. */
export const GATE_FRACTION = [0.42, 0.58] as const;
export const GATE = { u: 3.0, v: YARD.v1 } as const;

/** Crate slots: 4 columns × 4 rows in order of arrival (A is slot 0). */
export const crateSlot = (i: number): { u: number; v: number } => ({ u: 0.8 + (i % 4) * 1.25, v: 0.7 + Math.floor(i / 4) * 1.15 });
export const CRATE = 0.9;
/** The first slot no committed file has used (steps 1 and 5 start with A, B, C). */
export const NEXT_SLOT = 3;

/* ── The ledger room ──────────────────────────────────────────────────────────────────────── */

export const ROOM = { u0: 0.3, u1: 5.7, v0: 0.3, v1: 5.7 } as const;
/** Page slots: two rows of seven, version 0 at the back left. */
export const pageSlot = (v: number): { u: number; v: number } => ({ u: 0.6 + (v % 7) * 0.72, v: 0.9 + Math.floor(v / 7) * 1.1 });
/** The checkpoint shelf: one row in front of page 10's column. */
export const SHEET_SLOT = { u: 0.6 + 3 * 0.72, v: 3.1 } as const;
export const LECTERN = { u0: 0.5, u1: 1.15, v0: 4.8, v1: 5.4, h: 0.7 } as const;
/** The draft shelf beside the binder: the next page waits here, dashed and unsealed. */
export const SHELF = { u0: 1.4, u1: 2.05, v0: 4.85, v1: 5.4, h: 0.5 } as const;
export const SHELF_PAGE = { u: 1.42, v: 4.85, h: 0.52 } as const;
/** The reader's lane in front of the pages, and where it waits. */
export const LANE_V = 3.9;
export const READER_HOME = { u: 5.1, v: 4.6 } as const;

/** Where a bot stands to look at a lot: world (c, r). */
export const standAt = (lot: LotId, u: number, v: number): [number, number] => [LOTS[lot].c0 + u, LOTS[lot].r0 + v];
