import type { Footprint, Station } from "@/sim/iso";
import { viewOf } from "../repair-bay";

/*
 * Geometry of lesson 14.05 on the Repair Bay lot (../repair-bay/world.ts). Steps 1 to 5 live on the factory strip (zone `line`, r 20–30) with pinned cards above it (the alert slot,
 * the event roll, the run card, the chain board), steps 7 and 8 on the monitor wall, step 10 at the RCA desk; step 6 uses the Security Office's genealogy zone and step 9 the Dispatch
 * Tower's all-purpose bay (each is drawn alone by the lesson's Base, so the lots never overlap on screen).
 */

/** The strip with room above it for the alert slot (steps 1 and 3). */
export const STRIP_VIEW: Station = viewOf({ c0: 0, c1: 44, r0: 17, r1: 30, h: 0 }, 170);
/** The strip raised for the Inspect drawer (step 2). */
export const STRIP_RAISED: Station = viewOf({ c0: 0, c1: 44, r0: 15, r1: 30, h: 0 }, 150, 350);
/** The strip with the chain board above it (steps 4 and 5). */
export const CHAIN_VIEW: Station = viewOf({ c0: 0, c1: 44, r0: 17, r1: 30, h: 0 }, 430);
/** The dock close, with the landing files north of it (step 3). */
export const DOCK_VIEW: Station = viewOf({ c0: 0, c1: 20, r0: 17, r1: 29, h: 0 }, 150);

/** Where the pinned cards of the strip stand (world c, r, h). */
export const ALERT_AT: readonly [number, number] = [41.4, 19.6];
export const CHAIN_AT: readonly [number, number, number] = [22, 17.2, 5];
export const RUN_CARD_AT: readonly [number, number, number] = [31.2, 20.4, 0];
export const ROLL_AT: readonly [number, number] = [8.6, 20.9];

/** The landing files of step 3, north of the dock (centres). */
export const FILE_AT = (i: number): [number, number] => [2.6 + i * 1.5, 20.8];
/** Schema cards behind the dock. */
export const CARD_AT = (i: number): [number, number] => [11.5 + i * 1.2, 21.1];
export const NEW_FILE_FOOTPRINT: Footprint = { c0: FILE_AT(3)[0] - 0.7, c1: FILE_AT(3)[0] + 0.7, r0: FILE_AT(3)[1] - 0.6, r1: FILE_AT(3)[1] + 0.6, h: 0 };
