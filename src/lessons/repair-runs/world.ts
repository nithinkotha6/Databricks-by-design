import { BOARD_AT, STATIONS, viewOf } from "../dispatch-tower";
import type { Footprint, Station } from "@/sim/iso";

/*
 * Geometry of lesson 10.04 on the shared lot (../dispatch-tower/world.ts). The kit's dispatch board, gantt and strip are drawn in screen px (a ticket is 88 px wide,
 * its text 6 px), so this lesson scales the board and the gantt hanging under it together by `k` about the board's foot (`Place`). Steps 1, 4 and 9 do not use the kit's bell
 * zone (it sits far east, under the controls panel): the alarm bell and the four notification stalls stand in an "alert corner" under the board. Steps 7 and 8 leave the
 * board and show ONE task, its ticket and the revenue table, in the `board` zone; the Recap (step 9) adds a second revenue table east of the alert corner.
 */

/** Where a board hangs: its foot (world c, r, h), the layout width in board px and the scale of the whole hanging group. */
export interface Place {
  c: number;
  r: number;
  h: number;
  width: number;
  k: number;
}

/** Board + gantt on their own (steps 2, 3, 5, 6). */
export const TOWER_PLACE: Place = { c: BOARD_AT[0], r: 6.4, h: BOARD_AT[2], width: 640, k: 1.25 };
/** Board + strip with the alert corner in view (steps 1, 4, 9). */
export const WIDE_PLACE: Place = { c: 12, r: 6.4, h: BOARD_AT[2], width: 520, k: 1.05 };

/** The controls panel covers the bottom right of the scene, so the views sit higher than the kit's (cy 438). */
export const TOWER_VIEW: Station = { ...viewOf({ c0: 6, c1: 32, r0: 1, r1: 15, h: 0 }, 290), cy: 350 };
export const WIDE_VIEW: Station = { ...viewOf({ c0: 2, c1: 34, r0: 1, r1: 19, h: 0 }, 270), cy: 380 };
/** The board zone alone (steps 7 and 8: one ticket and the table). */
export const TASK_VIEW: Station = { ...STATIONS.board, cy: 395 };

/** The alert corner under the board (steps 1, 4, 9): the alarm bell and the four notification stalls (0 email · 1 team chat · 2 pager · 3 webhook) on their own floor. */
export const ALERT_BELL: readonly [number, number] = [23, 12.2];
const STALL_SLOTS: ReadonlyArray<readonly [number, number]> = [
  [17, 15.8],
  [21, 15.8],
  [25, 15.8],
  [29, 15.8],
];
export const stallAt = (i: number): readonly [number, number] => STALL_SLOTS[i];
export const ALERT_FLOOR: Footprint = { c0: 14.4, c1: 31.6, r0: 10.4, r1: 18.2, h: 0 };

/** Steps 7 and 8: the ticket of task 6 and the table it writes. */
export const TICKET_AT: readonly [number, number] = [11, 8.6];
export const TABLE_F: Footprint = { c0: 19, c1: 33, r0: 3.4, r1: 11.4, h: 0 };
/** The Recap's table, east of the alert corner under the board. */
export const RECAP_TABLE_F: Footprint = { c0: 33, c1: 42, r0: 12.2, r1: 17.6, h: 0 };
