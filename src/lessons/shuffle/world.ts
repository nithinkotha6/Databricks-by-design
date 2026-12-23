import type { Station } from "@/sim/iso";
import { hubIn, hubOut, queueSlot, STATIONS, ZONES } from "../spark-floor";

/*
 * Geometry of lesson 03.04 on the shared Spark floor. Around the sorting hub:
 *   - the 4 mapper pallets stand south of the 4 inbound doors; their bins (3 per mapper) stand in a row in front of them;
 *   - the 3 reducer pallets stand east of the 3 outbound doors, each with a 2 x 2 spot for the 4 bins it fetches.
 * Arcs of the exchange run from a bin to its reducer over the hub's roof.
 */

const CX = 487;
const CY = 438;

export const ST = {
  /** Steps 1 and 2: the inbound doors, the 4 pallets, and the bins. */
  doors: { fc: 19.4, fr: 14.3, s: 2.3, cx: CX, cy: CY },
  /** Step 3: the bins to the south, the hub's roof for the arcs, the reducers to the east. */
  exchange: { fc: 20, fr: 11.75, s: 1.75, cx: CX, cy: CY },
  /** Steps 8 and 9: the whole hub with the bays (for the reference sheets). */
  hub: STATIONS.hub,
  /** Step 4: the 3 reducers and their bins. */
  reduce: { fc: 23.0, fr: 11.7, s: 2.6, cx: CX, cy: CY },
  /** Steps 6 and 7: 4 workstations of 8 slots, the hub, and the staging line. */
  run: { fc: 15.5, fr: 12, s: 0.95, cx: CX, cy: CY },
  /** Step 5: the exchange view raised above the Inspect drawer. */
  inspect: { fc: 20, fr: 11.75, s: 1.35, cx: CX, cy: 290 },
} satisfies Record<string, Station>;

export const HUB = ZONES.hub;
export const MAPPER_R = 13.95;
export const BIN_R = 15.05;
const BIN_PITCH = 0.31;

/** Centre of mapper m's pallet (south of its inbound door). */
export const mapperAt = (m: number): [number, number] => [hubIn(m)[0], MAPPER_R];

/** Centre of the bin mapper m keeps for reducer n. */
export const binAt = (m: number, n: number): [number, number] => [hubIn(m)[0] + (n - 1) * BIN_PITCH, BIN_R];

/** Centre of reducer n's pallet (east of its outbound door). */
export const reducerAt = (n: number): [number, number] => [HUB.c1 + 1.2, hubOut(n)[1]];

/** Where the bin from mapper m lands beside reducer n's pallet (a 2 x 2 spot). */
export const arrivalAt = (n: number, m: number): [number, number] => {
  const [c, r] = reducerAt(n);
  return [c + 0.95 + (m % 2) * BIN_PITCH, r - 0.18 + Math.floor(m / 2) * BIN_PITCH];
};

/** The pallet footprint sizes used around the hub. */
export const MAPPER_SCALE = 0.88;
export const REDUCER_SCALE = 0.95;

/** Chip spot `i` on mapper m's pallet (3 across). */
export const mapperChipAt = (m: number, i: number): [number, number] => {
  const [c, r] = mapperAt(m);
  const col = i % 3;
  const row = Math.floor(i / 3);
  return [c + (col - 1) * 0.2, r + (row - 0.5) * 0.2];
};

/** Chip spot `i` on reducer n's pallet (4 across, up to 3 rows). */
export const reducerChipAt = (n: number, i: number): [number, number] => {
  const [c, r] = reducerAt(n);
  const col = i % 4;
  const row = Math.floor(i / 4);
  return [c + (col - 1.5) * 0.17, r + (row - 1) * 0.19];
};

/** The queue positions drawn in steps 6 and 7. */
export const QUEUE_SHOWN = 30;
export const queuePoints = (n: number) => Array.from({ length: Math.min(n, QUEUE_SHOWN) }, (_, q) => queueSlot(q));
