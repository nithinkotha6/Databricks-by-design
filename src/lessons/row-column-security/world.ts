import type { Footprint, Station } from "@/sim/iso";
import { BAYS, columnFootprint, EMPLOYEE_COLS, FILTER_SCREEN, PUCK_H, rowFootprint, STRIP_D, STRIP_V0, type LanePath } from "../security-office";
import type { Who } from "./model";

/*
 * Lesson 05.05's own placements on the kit's `bays` zone. The kit's `bays` station frames the whole zone (21 × 16 tiles), far too wide for
 * the employees bay, so this lesson fits its own stations to the part it uses (same `fit` as the kit's world.ts): ST frames the bay, the
 * filter screen and two result lanes (step 1); ST_ONE and ST_RAISED one lane (steps 2, 3, 6 and the Inspect step 4); ST_WIDE and ST_RECAP
 * add the customers bay and the policy plate (steps 5 and 7).
 * Each analyst has a result lane east of the filter screen: Sam's (west-sales) nearest, Dana's (hr-staff) beyond it. A row keeps its own
 * r in the lane, so a row the filter kept back leaves a visible gap. Query copies fly from the bay; the table's own rows never move.
 */

const CX = 487;
const CY = 438;
const CY_RAISED = 290;

function fit(f: Footprint, up: number, usableH: number, cy: number, cx = CX): Station {
  const left = (f.c0 - f.r1) * 32 - 24;
  const right = (f.c1 - f.r0) * 32 + 24;
  const top = (f.c0 + f.r0) * 16 - up;
  const bottom = (f.c1 + f.r1) * 16 + 30;
  const s = Math.floor(Math.min(1.05, 840 / (right - left), usableH / (bottom - top)) * 100) / 100;
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  return { fc: (x / 32 + y / 16) / 2, fr: (y / 16 - x / 32) / 2, s, cx, cy };
}

const NARROW: Footprint = { c0: 0, c1: 15.8, r0: 14.6, r1: 25.2, h: 0 };
const SINGLE: Footprint = { c0: 0, c1: 11.4, r0: 15.4, r1: 25.2, h: 0 };

/** Step 1 (two lanes). */
export const ST = fit(NARROW, 60, 600, CY);
/** Steps 2, 3 and 6 (one lane), shifted a little left so the control panel stays clear of the lane; and step 4 raised above the Inspect drawer. */
export const ST_ONE = fit(SINGLE, 60, 600, CY, 410);
export const ST_RAISED = fit(SINGLE, 60, 350, CY_RAISED, 410);
/** Steps 5 and 7 (the employees bay, the customers bay and the policy plate): shifted left and up so the control panel at the bottom right stays clear of the customers bay. */
export const ST_WIDE: Station = { fc: 9.3, fr: 19.7, s: 0.71, cx: 350, cy: 440 };
/** Step 7 (the same ground, centred and larger: its control panel is small). */
export const ST_RECAP: Station = { fc: 9.3, fr: 19.7, s: 0.88, cx: 487, cy: 470 };

export const BAY = BAYS.employees;
export const ROW_W = EMPLOYEE_COLS.reduce((a, w) => a + w, 0);
export const SCREEN = FILTER_SCREEN;

/** The NW corner column (c) of each analyst's result lane. */
export const LANE_C: Record<Who, number> = { west: FILTER_SCREEN.c + 1.1, hr: FILTER_SCREEN.c + 1.1 + ROW_W + 0.5 };
export const laneFloor = (who: Who): Footprint => ({ c0: LANE_C[who] - 0.12, c1: LANE_C[who] + ROW_W + 0.12, r0: FILTER_SCREEN.r0 - 0.1, r1: FILTER_SCREEN.r1 + 0.1, h: 0 });
/** Where an analyst's puck stands: at the north end of their lane. */
export const PUCK_AT: Record<Who, [number, number]> = { west: [LANE_C.west + ROW_W / 2, BAY.r0 - 0.5], hr: [LANE_C.hr + ROW_W / 2, BAY.r0 - 0.5] };

/** The query token's way from the analyst to the table: over the north end of the screen to the bay's north-east corner. */
export const tokenPath = (who: Who): LanePath => [[PUCK_AT[who][0], PUCK_AT[who][1], PUCK_H], [BAY.c1 - 0.6, BAY.r0 + 0.5, PUCK_H]];

/** A row copy's way out: through its slot of the filter screen into the analyst's lane (Dana's rows hop over Sam's lane). */
export const rowPath = (who: Who, i: number): LanePath => {
  const f = rowFootprint(i);
  const out: [number, number, number] = [FILTER_SCREEN.c, f.r0, 0];
  if (who === "west") return [[f.c0, f.r0, 0], out, [LANE_C.west, f.r0, 0]];
  return [[f.c0, f.r0, 0], out, [LANE_C.west, f.r0, 1.1], [LANE_C.hr - 0.6, f.r0, 1.1], [LANE_C.hr, f.r0, 0]];
};

/** The cabinets of the two SQL functions stand on the north edge of the bay. */
export const CABINET = { filter: [FILTER_SCREEN.c, BAY.r0 - 0.35] as const, mask: [3.95, BAY.r0 - 0.35] as const };

export const ssnColumn = columnFootprint(2);

/** The customers bay's `email` strip (the kit's TableBay lays column strips at STRIP_V0 + k * STRIP_D): k = 2. */
export const emailStrip = (): Footprint => {
  const f = BAYS.customers;
  const r0 = f.r0 + STRIP_V0 - STRIP_D / 2 + 2 * STRIP_D;
  return { c0: f.c0 + 0.5, c1: f.c1 - 0.15, r0: r0 + 0.04, r1: r0 + STRIP_D - 0.04, h: 0.06 };
};
