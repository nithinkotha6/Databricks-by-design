import { BIN_AT, cardSlot, slipById, slotOfKey, viewOf, type ChangeRecord } from "../change-desk";
import type { PlateItem } from "../kit";

/* Pieces shared by the steps of lesson 09.04: the stations, slip sets by id, and the plates every step reuses. */

/** The east half of the belt zone and the whole desk zone: where steps 1 to 4 and 7 rest (the kit's beltDesk is wider than these scenes need). */
export const ST = viewOf({ c0: 13.5, c1: 30, r0: 3, r1: 16.5, h: 0 }, 130);

export const S = (...ids: string[]): ChangeRecord[] => ids.map(slipById);

/** The desk's gantry (plates hang from it) and the reject bin. */
const DESK_AT = [23.7, 7.6, 2.0] as const;
const BIN_PT = [BIN_AT[0], BIN_AT[1], 0.1] as const;

export const deskPlate = (desk: "auto" | "merge", id = "desk"): PlateItem =>
  desk === "auto"
    ? { id, at: DESK_AT, dx: -70, dy: -78, factory: ["AUTO CHANGE DESK", "KEYS · SEQUENCE BY · RULES"], technical: ["AUTO CDC INTO contoso.silver.orders", "formerly APPLY CHANGES"] }
    : { id, at: DESK_AT, dx: -70, dy: -78, factory: ["MERGE DESK", "YOU WROTE ITS RULES"], technical: ["MERGE INTO contoso.silver.orders", "dedupe + guard + delete: your SQL"] };

export const binPlate = (factory: string[], technical: string[], id = "bin"): PlateItem => ({ id, at: BIN_PT, dx: -90, dy: -66, ring: "var(--warning-text)", factory, technical });

/** A plate on the inventory card of an order number. */
export const cardPlate = (id: string, key: number, factory: string[], technical: string[], opts: Partial<PlateItem> = {}): PlateItem => {
  const [c, r] = cardSlot(slotOfKey(key));
  return { id, at: [c, r, 1.3], dx: 22, dy: -30, factory, technical, ...opts };
};
