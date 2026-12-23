import type { Footprint } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";
import { viewOf } from "../service-counter";

/*
 * The cache hall of lesson 12.03: a compact local layout inside the kit's `caches` zone (c 0 to 46, r 45 to 59), so every step can frame what it needs at a readable scale. Sites are LOCAL
 * (the kit's own answer-rack, stockroom and bench sites are spread over the whole zone). The kit's parts are placed here by `f` or `c, r`. c runs east, r runs south.
 *
 *   rack (c 1.4 to 4)  ledger (c 5 to 9.4)  stockroom (c 11.5 to 15.5)   |   storage yard (c 21 to 33.5, gate on its south side)
 *   counter window (c 18, r 55.2: the warehouse's cluster, or the classic cluster in steps 5 and 6)   |   bench (c 24 to 37, r 55 to 56.8)
 */

export const RACK_F: Footprint = { c0: 1.4, c1: 4, r0: 48.4, r1: 49.8, h: 1.9 };
export const LEDGER_F: Footprint = { c0: 5, c1: 6.4, r0: 48.4, r1: 49.8, h: 0.7 };
/** Page i of the ledger shelf. */
export const pageAt = (i: number): [number, number] => [LEDGER_F.c1 + 0.45 + i * 0.75, LEDGER_F.r0 + 0.1];
export const STOCK_F: Footprint = { c0: 11.5, c1: 15.5, r0: 48.6, r1: 51.4, h: 2 };
export const WINDOW_AT: readonly [number, number] = [18, 55.2];
export const WINDOW_DEPTH = 4.4;
export const WINDOW_FRONT_R = WINDOW_AT[1] + WINDOW_DEPTH / 2;
export const YARD_F: Footprint = { c0: 21, c1: 33.5, r0: 45.8, r1: 50.8, h: 0 };
export const YARD_GATE: readonly [number, number] = [YARD_F.c0 + (YARD_F.c1 - YARD_F.c0) * 0.5, YARD_F.r1];
export const BENCH_F: Footprint = { c0: 24, c1: 37, r0: 55, r1: 56.8, h: 0.9 };
export const benchPinAt = (k: number): [number, number, number] => [25.4 + k * 2.1, 55.9, BENCH_F.h];
/** The memory gauge floats above the bench so the pins and the action lane stay clear. */
export const GAUGE_AT: readonly [number, number, number] = [30.5, 56, 3.7];

/** The table's data files in the yard: slot i of 12 (4 columns, 3 rows). */
export const FILE_SLOTS = 12;
export const crateAt = (i: number): [number, number] => [22.4 + (i % 4) * 2.8, 47 + Math.floor(i / 4) * 1.3];

/* ── Stations ─────────────────────────────────────────────────────────────────────────────── */

const bounds = (c0: number, c1: number, r0 = 45): Footprint => ({ c0, c1, r0, r1: 59.5, h: 0 });

export const STATIONS = {
  /** Every cache and the yard (steps 1 and 8). */
  all: viewOf(bounds(0, 38), 110),
  /** The answer rack, the ledger and the counter window (steps 2 and 3). */
  rack: viewOf(bounds(0, 21, 46), 110),
  /** The stockroom, the window and the yard (step 4). */
  disk: viewOf(bounds(9, 35), 110),
  /** The bench, the yard and the window (steps 5 and 6). */
  bench: viewOf(bounds(14, 38), 110),
  /** The rack, the ledger, the stockroom and the window, raised for the Inspect drawer (step 7). */
  inspect: viewOf(bounds(0, 21, 46), 110, 350),
};

/* ── Lanes for `Mover` ────────────────────────────────────────────────────────────────────── */

const TOKEN_H = 0.5;
const LANE_R = WINDOW_FRONT_R + 0.7;

/** A query token from the west edge to the front of the counter window. */
export const askLane = (): WorldPoint[] => [[0.8, LANE_R, TOKEN_H], [WINDOW_AT[0], LANE_R, TOKEN_H], [WINDOW_AT[0], WINDOW_FRONT_R + 0.35, TOKEN_H]];

/** An answer card from the answer rack to the front of the window. */
export const cardLane = (): WorldPoint[] => [[(RACK_F.c0 + RACK_F.c1) / 2, RACK_F.r1 + 0.7, 0.3], [(RACK_F.c0 + RACK_F.c1) / 2, LANE_R - 0.4, 0.3], [WINDOW_AT[0] - 0.6, LANE_R - 0.4, 0.3], [WINDOW_AT[0] - 0.6, WINDOW_FRONT_R + 0.2, 0.3]];

/** A fresh answer card from the window's front to the rack (a computed result being cached). */
export const printLane = (): WorldPoint[] => [...cardLane()].reverse();

/** A crate from yard slot `i` out of the gate and west to the stockroom's door. */
export const fetchLane = (i: number): WorldPoint[] => {
  const [c, r] = crateAt(i);
  return [[c, r, 0.1], [c, YARD_F.r1 - 0.5, 0.1], [YARD_GATE[0], YARD_GATE[1] - 0.2, 0.1], [YARD_GATE[0], 52.3, 0.1], [(STOCK_F.c0 + STOCK_F.c1) / 2, 52.3, 0.1], [(STOCK_F.c0 + STOCK_F.c1) / 2, STOCK_F.r1 + 0.5, 0.1]];
};

/** From the stockroom to the back of the window. */
export const stockLane = (): WorldPoint[] => [[STOCK_F.c1 + 0.4, 50.2, 0.1], [WINDOW_AT[0] - 1.2, 50.2, 0.1], [WINDOW_AT[0] - 1.2, WINDOW_AT[1] - WINDOW_DEPTH / 2 - 0.3, 0.1]];

/** From yard slot `i` to bench pin `k`. */
export const benchLane = (i: number, k: number): WorldPoint[] => {
  const [c, r] = crateAt(i);
  const [pc] = benchPinAt(k);
  return [[c, r, 0.1], [c, YARD_F.r1 - 0.5, 0.1], [YARD_GATE[0], YARD_GATE[1] - 0.2, 0.1], [YARD_GATE[0], 53.9, 0.1], [pc, 53.9, 0.1], [pc, 55.2, BENCH_F.h + 0.1]];
};

/** A query token (an action) from the west edge to the front of bench pin `k`. */
export const actionLane = (k: number): WorldPoint[] => [[0.8, LANE_R, TOKEN_H], [benchPinAt(k)[0], LANE_R, TOKEN_H], [benchPinAt(k)[0], 57.1, TOKEN_H]];
