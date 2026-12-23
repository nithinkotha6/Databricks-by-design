import type { Footprint, Station } from "@/sim/iso";
import { BELT_H, BELT_R, TRAY_AT, viewOf, type TrayStop } from "../conveyor-hall";

/*
 * Lesson 06.01's placements on the shared Conveyor Hall: one station for every step (the belt from the source to the silver table, a little
 * closer than the kit's `flow` station so the trays read), and the world point of each tray stop.
 */

const FRAME: Footprint = { c0: 1.5, c1: 38.5, r0: 2, r1: 14, h: 0 };
/** The resting station of every step (Inspect raises it with `inspectOf`). */
export const ST: Station = viewOf(FRAME, 120);

/** Step 2 looks closer at the intake: the source, the input table and the belt's first offset ticks. */
export const ST_INTAKE: Station = viewOf({ c0: -1, c1: 15, r0: 2, r1: 14, h: 0 }, 110);

/** Belt c of offset tick k when `n` ticks stand on the rail between the source and the gate. */
export const tickC = (k: number, n = 5): number => 4.2 + k * Math.min(1, 4.6 / Math.max(1, n - 1));

/** Belt c of a tray stop. */
export const stopC = (s: TrayStop): number => (s === "form" ? TRAY_AT.form : s === "gate" ? TRAY_AT.gate : s === "sink" ? TRAY_AT.sink : TRAY_AT.line[Number(s.slice(4))]);

/** A world point on the belt at a stop (for plates and drop targets). */
export const stopAt = (s: TrayStop, h = BELT_H + 0.3): [number, number, number] => [stopC(s), BELT_R, h];
