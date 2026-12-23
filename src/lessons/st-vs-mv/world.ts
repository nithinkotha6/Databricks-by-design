import type { Footprint, Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";

/*
 * Lesson 09.02's lot (a variant of the Self-Building Line, `../pipeline-line`, drawn from its parts): two output stations read the SAME orders table
 * and look up the SAME customers table. c runs east, r runs south.
 *
 *   orders       (c 2–7,  r 7–19)      the shared input table (a tall bay: one belt leaves it for each station)
 *   streaming    (c 11–17, r 6.5–11.5)  the streaming-table station: belt r 9, intake hopper at its west end
 *   materialized (c 11–17, r 14.5–19.5) the materialized-view station: belt r 17, display case with the refresh badge around it
 *   customers    (c 20–25, r 10.5–15.5) the dimension both stations look up (a plain Delta table)
 *   trunk        a dashed lookup line from customers to both stations
 *
 * One resting station for every step. The lot fills the top of the scene and the cards (cards.tsx) sit beneath it, so the station is fitted by hand
 * (`FLOOR` below) instead of with a kit station: the scene shows frame y 80 to 795 and x 33 to 940; the cards start at frame y 548.
 */

export const FLOOR: Footprint = { c0: 1.2, c1: 26, r0: 5.5, r1: 20.5, h: 0 };
export const ORDERS: Footprint = { c0: 2, c1: 7, r0: 7, r1: 19, h: 0.5 };
export const ST_BAY: Footprint = { c0: 11, c1: 17, r0: 6.5, r1: 11.5, h: 0.5 };
export const MV_BAY: Footprint = { c0: 11, c1: 17, r0: 14.5, r1: 19.5, h: 0.5 };
export const DIM_BAY: Footprint = { c0: 20, c1: 25, r0: 10.5, r1: 15.5, h: 0.5 };

export const ST_R = 9;
export const MV_R = 17;
export const BELT_ST = { c0: ORDERS.c1, c1: ST_BAY.c0, r: ST_R } as const;
export const BELT_MV = { c0: ORDERS.c1, c1: MV_BAY.c0, r: MV_R } as const;
/** The streaming table's intake hopper: the bay's west end, on its belt row. */
export const HOPPER_AT: readonly [number, number] = [ST_BAY.c0 + 0.85, ST_R];

export const TRUNK_C = 18.8;
/** The dashed lookup line (customers to both stations), drawn flat on the floor. */
export const TRUNK: ReadonlyArray<readonly [number, number]> = [
  [ST_BAY.c1 + 0.15, ST_R],
  [TRUNK_C, ST_R],
  [TRUNK_C, 13],
  [DIM_BAY.c0, 13],
];
export const TRUNK_MV: ReadonlyArray<readonly [number, number]> = [
  [TRUNK_C, 13],
  [TRUNK_C, MV_R],
  [MV_BAY.c1 + 0.15, MV_R],
];

/** Fit the floor into the free part of the scene (frame y 95 to 545, centred on x 487): the kit's `fit`, with the area as given. */
function fitFloor(f: Footprint, up: number, usableH: number, cy: number): Station {
  const left = (f.c0 - f.r1) * 32 - 24;
  const right = (f.c1 - f.r0) * 32 + 24;
  const top = (f.c0 + f.r0) * 16 - up;
  const bottom = (f.c1 + f.r1) * 16 + 30;
  const s = Math.floor(Math.min(1.05, 840 / (right - left), usableH / (bottom - top)) * 100) / 100;
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  return { fc: (x / 32 + y / 16) / 2, fr: (y / 16 - x / 32) / 2, s, cx: 487, cy };
}

/** The resting station of every step. */
export const ST: Station = fitFloor(FLOOR, 70, 450, 322);

export const CARRY_H = 0.12;

/** An order slip dropped into the orders table from the west (rows land in the input; no station reads them until it updates). */
export const intoOrders = (i: number): ReadonlyArray<WorldPoint> => [[0.9, 10.5 + i * 3, CARRY_H], [3.2, 10.5 + i * 3, 0.55]];

/** An order slip riding a belt from the orders table to a station (`k` 0 = the streaming-table belt, 1 = the materialized-view belt). */
export const slipPath = (k: 0 | 1): ReadonlyArray<WorldPoint> => {
  const b = k === 0 ? BELT_ST : BELT_MV;
  const end: readonly [number, number] = k === 0 ? HOPPER_AT : [MV_BAY.c0 + 0.85, MV_R];
  return [[b.c0 - 0.3, b.r, CARRY_H], [b.c1 - 0.4, b.r, CARRY_H], [end[0], end[1], 0.5]];
};

/** Where request tag `i` (step 6) waits: in the gap between the two stations. */
export const tagHome = (i: number): readonly [number, number] => [12 + i * 2.2, 13.6];

/** A request tag from the gap to the streaming-table station (north) or the materialized-view station (south). */
export const tagPath = (to: "st" | "mv", i: number): ReadonlyArray<WorldPoint> => {
  const [c, r] = tagHome(i);
  return [[c, r, 1.2], [c, to === "st" ? ST_BAY.r1 - 0.6 : MV_BAY.r0 + 1.9, to === "st" ? 1.4 : 2.0]];
};

/** World points for plates and drop targets. */
export const AT = {
  orders: [4.5, 13, 0.9],
  hopper: [HOPPER_AT[0], HOPPER_AT[1], 1.4],
  stBay: [14, 8.6, 0.9],
  mvBay: [14, 16.6, 1.8],
  badge: [14, 17, 2.0],
  dim: [22.5, 13, 0.9],
  trunk: [TRUNK_C, 13, 0.2],
} as const satisfies Record<string, readonly [number, number, number]>;
