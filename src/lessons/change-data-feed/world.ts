import type { Footprint } from "@/sim/iso";
import { GOLD_IN, STATIONS, fileAt, viewOf, type LanePath } from "../change-desk";

/*
 * Stations and lanes of lesson 08.04 (the kit's lot: ../change-desk/world.ts). `WIDE` shows the desk, the silver table and the board; `FEED` the table,
 * the board and gold; `BOARD` the board and gold at the scale the strips need; `BOARD_RAISED` the same raised for the Inspect drawer.
 */

const WIDE_F: Footprint = { c0: 19, c1: 46, r0: 2, r1: 30, h: 0 };
const RAISED_F: Footprint = { c0: 30, c1: 45, r0: 18, r1: 26, h: 0 };

export const WIDE = viewOf(WIDE_F, 140);
export const FEED = STATIONS.feed;
export const BOARD = STATIONS.bulletin;
export const BOARD_RAISED = viewOf(RAISED_F, 120, 350);

/** The eight crates of the silver table (slots 0 to 7); a MERGE rewrites two of them (modelled). */
export const FILE_SLOTS = Array.from({ length: 8 }, (_, i) => ({ i }));
export const TOUCHED = [2, 5] as const;

/** A silver crate carried to the gold aggregator when it rescans the whole table. */
export const crateToGold = (i: number): LanePath => {
  const [c, r] = fileAt(i);
  return [[c + 0.6, r + 0.6, 0.9], [41.6, r + 0.6, 1.8], [41.6, 20.4, 1.8], GOLD_IN];
};
