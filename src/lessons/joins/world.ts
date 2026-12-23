import type { Footprint, Station } from "@/sim/iso";
import { BAY_H, bay, BOOTH_DESK, slotToOut, ZONES, type LanePath } from "../spark-floor";

/*
 * Lesson 03.05's own placements on the shared Spark floor. The orders line runs along r = 9 in the yard, the
 * small products line along r = 3.6 above it; the 4 workstations, the sorting hub, the out lane and the tray
 * are the shared floor's. The lesson turns the yard fence off and draws its own lines.
 */

/** The step's resting station: the floor from the two lines to the tray, shifted so the tray clears the control panel. */
export const ST: Station = { fc: 19.5, fr: 9.5, s: 0.65, cx: 474, cy: 418 };

export const ORDERS_R = 9;
export const PRODUCTS_R = 3.6;
export const ORDERS_BELT = { c0: 1.2, c1: 9.8 };
export const PRODUCTS_BELT = { c0: 4.6, c1: 9.8 };
export const ORDERS_LOT: Footprint = { c0: 0.6, c1: 10.4, r0: 7.7, r1: 10.3, h: 0 };
export const PRODUCTS_LOT: Footprint = { c0: 4.0, c1: 10.4, r0: 2.3, r1: 4.9, h: 0 };

/** Position of orders pallet i (0 = front of the line) on the belt. */
export const beltX = (i: number) => 8.9 - i * 0.95;
export const ordersFrom = (i: number): [number, number] => [beltX(i), ORDERS_R];
export const PRODUCTS_AT: [number, number] = [8.7, PRODUCTS_R];

/** Orders pallet i (0–7) stands on pad 0 or 2 of workstation i >> 1. */
export const padOf = (i: number) => ({ bay: i >> 1, pad: (i & 1) * 2 });
/** Pads the reduce side uses on every workstation: orders on pad 1 (back row), products on pad 5 (front row). */
export const PAD = { orders: 1, products: 5 } as const;

export const bayCenter = (i: number): [number, number] => {
  const f = bay(i);
  return [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2];
};

/** Where the original reference sheet lies on the booth's roof. */
export const SHEET_HOME: [number, number, number] = [ZONES.booth.c0 + 0.5, ZONES.booth.r0 + 0.5, ZONES.booth.h];
/** The plan roll lies at the centre of the roof. */
export const ROLL_AT = BOOTH_DESK;

/** The small pallet's way to the driver: along the products line, then up onto the booth's roof. */
export const TO_BOOTH: LanePath = [
  [PRODUCTS_AT[0], PRODUCTS_R],
  [SHEET_HOME[0], PRODUCTS_R],
  [SHEET_HOME[0], ZONES.booth.r1 + 0.2, 0.3],
  [SHEET_HOME[0], SHEET_HOME[1], SHEET_HOME[2]],
];

/** A copy of the sheet from the roof to the bench of workstation i. */
export const copyPath = (i: number, share = 1): LanePath => {
  const [c, r] = bayCenter(i);
  const k = Math.min(1, Math.max(0, share));
  return [SHEET_HOME, [SHEET_HOME[0] + (c - SHEET_HOME[0]) * k, SHEET_HOME[1] + (r - SHEET_HOME[1]) * k, SHEET_HOME[2] + (BAY_H + 0.1 - SHEET_HOME[2]) * k]];
};

/** The hub's centre and the result tray's centre (the tray stands where the out lane turns, not at the far end of the lot, so it stays in view). */
export const HUB_AT: [number, number, number] = [(ZONES.hub.c0 + ZONES.hub.c1) / 2, (ZONES.hub.r0 + ZONES.hub.r1) / 2, ZONES.hub.h];
export const TRAY_C: [number, number] = [29.4, (ZONES.tray.r0 + ZONES.tray.r1) / 2];

/** From pad k of workstation i to the tray: the shared lane, ending at this lesson's tray. */
export const resultPath = (i: number, k: number): LanePath => [...slotToOut(i, k).slice(0, -1), TRAY_C];

/** Outbound hub door a reducer collects from (the hub has 3). */
export const doorOut = (reducer: number) => reducer % 3;
