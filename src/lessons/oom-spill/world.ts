import { BENCH_F, DESK_F, STATIONS, inspectOf } from "../repair-bay";

/*
 * Lesson 14.03 geometry: the repair bay's bench zone (the workbench, the eight task pads, the spill floor, the foreman's desk). Stations come from ../repair-bay/world:
 * `workbench` (the bench and its pads), `bench` (the bench and the desk: results fly from the pads to the desk) and the same raised for the Inspect drawer.
 * Timelines are in ms of scene time.
 */

export const ST_BENCH = STATIONS.bench;
export const ST_WORKBENCH = STATIONS.workbench;
export const ST_INSPECT = inspectOf(STATIONS.bench);

/** The bench's centre and where plates anchor. */
export const BENCH_MID: readonly [number, number] = [(BENCH_F.c0 + BENCH_F.c1) / 2, (BENCH_F.r0 + BENCH_F.r1) / 2];
export const DESK_MID: readonly [number, number] = [(DESK_F.c0 + DESK_F.c1) / 2, (DESK_F.r0 + DESK_F.r1) / 2];

/** Step timelines. */
export const T1 = { first: 700, gap: 320, end: 5200 } as const;
export const T3 = { arrive: 700, fill: 1900, spill: 2800, end: 5200 } as const;
export const T4 = { arrive: 700, fill: 1900, hit: 3000, end: 5400 } as const;
export const T5 = { first: 900, gap: 420, end: 5600 } as const;
export const T7 = { before: 1500, fix: 1800, after: 2600, end: 5400 } as const;
