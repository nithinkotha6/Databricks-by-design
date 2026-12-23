import type { WorldPoint } from "@/sim/path";
import { KEY_BOX_AT, LOT_GATES, LOTS, PUCK_H, walkPath, type LotId, type StopId } from "../security-office";

/* Lesson 05.04 geometry: points inside the kit's yard lots (../security-office/world.ts), and the lanes a token walks to reach them. */

/** A point `u` east and `v` south of a lot's north-west corner: [c, r]. */
export const inLot = (lot: LotId, u: number, v: number): [number, number] => [LOTS[lot].c0 + u, LOTS[lot].r0 + v];
const P = (c: number, r: number): [number, number, number] => [c, r, PUCK_H];

export type Layer = "bronze" | "silver" | "gold";

/** The managed lot's six crates (the same slots as the kit's yard): two files per table. */
export const MANAGED_SLOTS: ReadonlyArray<{ u: number; v: number; layer: Layer; table: string }> = [
  { u: 1.2, v: 1.2, layer: "bronze", table: "contoso.bronze.orders" },
  { u: 2.5, v: 1.2, layer: "bronze", table: "contoso.bronze.orders" },
  { u: 4.0, v: 1.2, layer: "silver", table: "contoso.silver.orders" },
  { u: 5.3, v: 1.2, layer: "silver", table: "contoso.silver.orders" },
  { u: 1.2, v: 3.8, layer: "gold", table: "contoso.gold.revenue" },
  { u: 2.5, v: 3.8, layer: "gold", table: "contoso.gold.revenue" },
];
/** Four small files of a table before it is tidied (step 4): they sit where the two silver crates go. */
export const SMALL_SLOTS: ReadonlyArray<readonly [number, number]> = [
  [4.0, 1.3],
  [4.55, 1.3],
  [5.3, 1.3],
  [5.85, 1.3],
];

/** The legacy lot's files: five that are there from the start, a sixth that another tool writes (step 5). */
export const LEGACY_SLOTS: ReadonlyArray<readonly [number, number]> = [
  [2.0, 1.6],
  [3.3, 1.6],
  [4.6, 1.6],
  [2.0, 3.2],
  [3.3, 3.2],
  [4.6, 3.2],
];

/** The table signs stand in the aisle next to their files. */
export const SIGN_AT = { managed: inLot("managed", 3.6, 2.95), legacy: inLot("legacy", 4.9, 2.85) } as const;

/** Four files in the landing lot, and where a token stands in front of each of the three lockers. */
export const ENVELOPES: ReadonlyArray<readonly [number, number]> = [0, 1, 2, 3].map((k) => inLot("landing", 1.2 + k * 0.9, 3.6));
export const KEY_TAG_AT: readonly [number, number, number] = [KEY_BOX_AT[0] + 2.4, KEY_BOX_AT[1], 0.35];

/** Lanes (for `Mover`): from a stop to a lot, ending beside the table sign. */
const lane = (from: StopId, to: StopId, tail?: readonly [number, number]): WorldPoint[] => [...walkPath(from, to), ...(tail ? [P(tail[0], tail[1])] : [])];
export const TO_MANAGED = (from: StopId): WorldPoint[] => lane(from, "managed", inLot("managed", 4.4, 2.6));
export const TO_LEGACY = (from: StopId): WorldPoint[] => lane(from, "legacy", inLot("legacy", 4.1, 2.6));
export const TO_LANDING = (from: StopId): WorldPoint[] => lane(from, "landing");
/** In front of a lot's padlock sign (outside the fence). */
export const AT_SIGN = { landing: P(LOT_GATES.landing[0] - 0.7, LOT_GATES.landing[1] - 0.2), legacy: P(LOT_GATES.legacy[0] - 0.7, LOT_GATES.legacy[1] - 0.2) } as const;
export const TO_SIGN = (from: StopId, lot: "landing" | "legacy"): WorldPoint[] => [...walkPath(from, lot === "landing" ? "j1" : "j2"), AT_SIGN[lot]];

/** Milliseconds to walk a lane at `speed` tiles per second. */
export const walkMs = (path: ReadonlyArray<WorldPoint>, speed = 6.5): number => {
  let len = 0;
  for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return Math.round((len / speed) * 1000);
};
