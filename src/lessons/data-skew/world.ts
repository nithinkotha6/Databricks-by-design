import { STATIONS, inspectOf } from "../tuning-shop";

/*
 * Lesson 11.04 geometry: the dock station (200 pallets, the tower, the salt splitter, the fix lanes) and the control-room station. All world data comes from
 * ../tuning-shop/world. TL is the timeline every dock step shares (ms): the fix applies at TL.fix, the reduce tasks start at TL.run, a healthy stage takes
 * TL.healthy ms of scene time (a modelled stage maps onto it by its ratio to the healthy stage), and a task that would end after TL.limit never ends in view.
 */

export const ST = STATIONS.dock;
export const ST_SCREEN = inspectOf(STATIONS.screen);

export const TL = { fix: 900, run: 1500, spill: 2700, hist: 4800, end: 9000, healthy: 3000, limit: 8300 } as const;
