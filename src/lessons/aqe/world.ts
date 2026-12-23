import type { Footprint, Station } from "@/sim/iso";
import { BAY_H, bay, BOOTH_DESK, GAUGE_AT, hubIn, hubOut, ZONES, type LanePath } from "../spark-floor";

/*
 * Lesson 04.03's own placements on the shared Spark floor (../spark-floor): 4 workstations of 8 cores, the booth
 * (the driver, where the floor manager's plan lies), the sorting hub and the stage gauges beside it. The plan board
 * and the gauge readout are screen-space cards (boards.tsx); the floor sits to their right, so the station is shifted.
 */

export const WORKERS = 4;
export const CORES = 8;

/** Resting station of every step but Inspect: bays, hub, gauges and booth in the right part of the scene. */
export const ST: Station = { fc: 18, fr: 10.5, s: 0.64, cx: 660, cy: 478 };
/** Inspect: the floor centred and raised into the top 60% above the drawer. */
export const ST_INSPECT: Station = { fc: 18, fr: 10.5, s: 0.5, cx: 487, cy: 292 };
/** Recap: the floor, plus the corner of the yard with its small crates, centred. */
export const ST_RECAP: Station = { fc: 18, fr: 10.5, s: 0.72, cx: 487, cy: 436 };

export const bayCenter = (i: number): [number, number] => {
  const f = bay(i);
  return [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2];
};

/** Position of stage gauge k of n: they stand in a column west of the hub, one per shuffle of the join. */
export const gaugeAt = (k: number, n: number): [number, number] => [GAUGE_AT[0], GAUGE_AT[1] + (k - (n - 1) / 2) * 1.2];

export const HUB_AT: [number, number, number] = [(ZONES.hub.c0 + ZONES.hub.c1) / 2, (ZONES.hub.r0 + ZONES.hub.r1) / 2, ZONES.hub.h];
export const HUB_TOP = ZONES.hub.h;

/** Where the plan roll lies and where a collected copy lies: on the booth's roof. */
export const ROLL_AT = BOOTH_DESK;
export const SHEET_HOME: [number, number, number] = [ZONES.booth.c0 + 0.5, ZONES.booth.r0 + 0.5, ZONES.booth.h];

/** The floor manager stands beside the gauges, west of the hub. */
export const MANAGER_AT: [number, number] = [GAUGE_AT[0] - 1.1, GAUGE_AT[1]];

/** From the hub's north edge to the booth's roof: a small side is collected by the driver to be broadcast. */
export const COLLECT: LanePath = [[19.2, ZONES.hub.r0 - 0.1, 0.2], [SHEET_HOME[0] + 0.3, ZONES.booth.r1 + 0.3, 0.3], SHEET_HOME];

/** A copy from the roof to the bench of workstation i. */
export const copyPath = (i: number): LanePath => {
  const [c, r] = bayCenter(i);
  return [SHEET_HOME, [c, r, BAY_H + 0.1]];
};

/** The planned reduce tasks, shown as a row of ghost pallets behind the bays (north of them, below the booth's west side). */
export const ghostAt = (k: number): [number, number] => [12.2 + k * 0.85, 3.2];

/** Outbound hub door a pallet leaves by (the hub has 3). */
export const doorOut = (k: number) => k % 3;
export { hubIn, hubOut };

/** A footprint a drop target can wrap: a disc of radius d around (c, r) at height h. */
export const around = (c: number, r: number, d: number, h: number): Footprint => ({ c0: c - d, c1: c + d, r0: r - d, r1: r + d, h });
