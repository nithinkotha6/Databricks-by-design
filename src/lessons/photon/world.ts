import type { Footprint, Station } from "@/sim/iso";
import { BAY_H, bay, BOOTH_DESK, slotTop } from "../spark-floor";

/*
 * Lesson 04.04's placements on the shared Spark floor: two lines of 4 workstations side by side. The classic JVM
 * line is the back row (bays 0, 2, 4, 6) with its belt along r = 8.55; the Photon line is the front row (bays 1, 3,
 * 5, 7) with its belt along r = 14.45. Goods flow west → east: a pallet at the west end feeds the belt, and the
 * result tray stands at the east end. The booth at the back holds the plan both lines read.
 */

/** The resting station of steps 1-5, 7 and 8: both lines and their trays, shifted up so the bottom-left stays free for charts. */
export const ST: Station = { fc: 18.5, fr: 11.5, s: 0.74, cx: 447, cy: 350 };

export type LineId = "classic" | "photon";

export const BELT_R: Record<LineId, number> = { classic: 8.55, photon: 14.45 };
export const BELT_C = { c0: 7.2, c1: 29.6 } as const;
export const PALLET_C = 8.1;
export const TRAY_C = 30.5;
/** Workstation indices of each line, west to east: Scan, Project, Join, Aggregate. */
export const BAYS: Record<LineId, readonly number[]> = { classic: [0, 2, 4, 6], photon: [1, 3, 5, 7] };

export const LINE_NAME: Record<LineId, string> = { classic: "CLASSIC LINE", photon: "PHOTON LINE" };

export const bayOf = (line: LineId, j: number): Footprint => bay(BAYS[line][j]);
export const stationC = (j: number) => (bay(BAYS.classic[j]).c0 + bay(BAYS.classic[j]).c1) / 2;

/** The belt's footprint, for painting. */
export const beltLot = (line: LineId): Footprint => ({ c0: BELT_C.c0 - 0.4, c1: TRAY_C + 1.2, r0: BELT_R[line] - 0.9, r1: BELT_R[line] + 0.9, h: 0 });

/** The plan roll on the booth's roof. */
export const ROLL_AT = BOOTH_DESK;

/** A point above a workstation's bench. */
export const benchAt = (line: LineId, j: number, lift = 0.2): [number, number, number] => {
  const f = bayOf(line, j);
  return [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, BAY_H + lift];
};

/** Pad k of a line's workstation j, at bench height. */
export const padOf = (line: LineId, j: number, k: number) => slotTop(BAYS[line][j], k);

/** Where the handoff plate lies when the first station that cannot run on Photon is j: on the belt just before it. */
export const plateAt = (j: number): [number, number] => [bayOf("photon", j).c0 - 0.55, BELT_R.photon];

/** A point on a line's belt. */
export const beltAt = (line: LineId, c: number, h = 0.2): [number, number, number] => [c, BELT_R[line], h];
