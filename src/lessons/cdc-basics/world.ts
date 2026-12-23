import type { Footprint, Station } from "@/sim/iso";
import { BELT, BELT_H, BELT_R, BINDER_AT, BINDER_A_AT, BINDER_B_AT, viewOf, type LanePath } from "../change-desk";

/*
 * Lesson 08.01's placements on the shared Change-Order Desk lot. Every step frames part of the same stretch of the lot (the source, the belt zone, the desk):
 * a resting station, and a raised one (content in the top 60%: room for a card below the scene, or for the Inspect drawer).
 */

const WIDE: Footprint = { c0: -2, c1: 26, r0: 2, r1: 16, h: 0 };
const DESKSIDE: Footprint = { c0: 6, c1: 27, r0: 2, r1: 16, h: 0 };
const LANDING: Footprint = { c0: 4, c1: 27, r0: 2, r1: 16, h: 0 };
const BELTONLY: Footprint = { c0: 4, c1: 22, r0: 2, r1: 16, h: 0 };

/** Station of every step. */
export const ST: Record<"wide" | "snap" | "anatomy" | "inspect" | "landing", Station> = {
  wide: viewOf(WIDE, 130),
  snap: viewOf(WIDE, 130, 350),
  anatomy: viewOf(DESKSIDE, 130, 350),
  inspect: viewOf(BELTONLY, 130, 350),
  landing: viewOf(LANDING, 130, 350),
};

/** The bronze table (where the change records land) stands south of the belt, in the belt zone. */
export const BRONZE_F: Footprint = { c0: 11.8, c1: 19.2, r0: 10.4, r1: 15.4, h: 0.3 };
/** Crate slot i (0 to 3) of the bronze table: one new file per landed batch. */
export const bronzeFile = (i: number): [number, number] => [BRONZE_F.c0 + 0.7 + (i % 4) * 1.6, BRONZE_F.r0 + 1.0 + Math.floor(i / 4) * 1.9];
/** Belt c where the slips leave the belt for the bronze table. */
export const DROP_C = 15.6;

/** A slip rides the belt to DROP_C, then drops into the bronze table. */
export const dropToBronze = (c0: number = BELT.c0): LanePath => [[c0, BELT_R, BELT_H], [DROP_C, BELT_R, BELT_H], [DROP_C, BRONZE_F.r0 - 0.3, 0.9], [DROP_C, BRONZE_F.r0 + 1.4, BRONZE_F.h + 0.4]];

/** The cart carries a snapshot binder from the source to the diff machine's side (floor height: the binder rides on the cart's bed). */
export const cartLane = (which: "a" | "b"): LanePath => {
  const to = which === "a" ? BINDER_A_AT : BINDER_B_AT;
  return [[BINDER_AT[0], BINDER_AT[1], 0], [to[0], BINDER_AT[1], 0], [to[0], to[1], 0]];
};

/** Where the magnified slip stands over the belt (steps 3 and 4). */
export const BIG_SLIP_AT: readonly [number, number, number] = [12.2, BELT_R, 1.6];
