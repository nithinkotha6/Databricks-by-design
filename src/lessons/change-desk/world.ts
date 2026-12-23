import { project, type Footprint, type Point, type Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";

/*
 * The shared Change-Order Desk lot (Track 08 and 09.04): ONE lot of 50 × 30 tiles (`c` runs east = down-right on screen, `r` runs south = down-left).
 * Change slips flow west → east along ONE belt (r = 8): source → (diff machine, dedup funnel) → reconciliation desk → silver table. Six zones (they never
 * overlap; names are at most 11 characters):
 *
 *   source   (c 0–9,   r 2–16)    the source database that emits the slips (c 0.3–4.6) and the snapshot cart lane (r 13.8)
 *   belt     (c 10–19, r 2–16)    the belt the slips ride in on, the diff machine with its two snapshot binders (north), the dedup funnel (`merge-point`)
 *   desk     (c 20–29, r 2–16)    the reconciliation desk (or the auto-change desk: the SAME footprint) with its in and out trays on the belt, and the 12 inventory-card slots
 *   target   (c 30–43, r 2–16)    the silver table (`contoso.silver.orders`, Delta): 3 file crates + new ones, the ledger beside it, the belt into it
 *   history  (c 20–29, r 18–30)   the history drawer (SCD Type 2) with its card slots and a date timeline
 *   bulletin (c 30–45, r 18–30)   the outbound bulletin board (Change Data Feed) and the downstream gold aggregator
 *
 * API (pure; `bases.tsx` draws it, `parts.tsx` has the objects)
 *   ZoneId "lot" | "source" | "belt" | "desk" | "target" | "history" | "bulletin"; ZONES: Record<ZoneId, Footprint> (h = 0)
 *   at(zone, u, v, h?) -> [c, r, h] from zone-local (u east, v south); box(zone, u0, u1, v0, v1, h) -> Footprint; zoneCenter(zone) -> [c, r]
 *   STATIONS (cx 487, cy 438): lot | flow | source | belt | beltDesk | desk | deskHist | target | history | bulletin | feed
 *     inspectOf(station) raises any station into the top 60% (for steps that open the Inspect drawer) · viewOf(footprint, up?, usableH?) fits any footprint ·
 *     frameAt(station, c, r, h?) -> frame [x, y] (for plates, callouts and leaders)
 *   SITES (world tiles)
 *     BELT_R, BELT_H, BELT (slips in: c 4 → the desk) · OUT_BELT (the desk → the table) · SOURCE_F, EMIT_AT (where a slip appears) · CART_R, BINDER_AT (resting binder)
 *     DIFF_F, BINDER_A_AT (snapshot N−1), BINDER_B_AT (snapshot N), DIFF_OUT (where slips leave the diff machine) · FUNNEL_AT (the dedup funnel centre)
 *     DESK_F, IN_TRAY_F, OUT_TRAY_F, TRAY_IN_AT, TRAY_OUT_AT [c, r, h of the tray surface] · cardSlot(i) -> [c, r] (i = order number − 1: 0 to 11; the
 *       cards stand on the floor south of the desk; slotOfKey(order_id) -> i) · BIN_AT (rejected slips: a stale or dropped slip goes here)
 *     TARGET_F, fileAt(i) -> [c, r] (crate slot, size FILE_SIZE) · LEDGER_F, pageAt(i) · TARGET_MOUTH [c, r] (where the belt meets the table)
 *     HISTORY_F (the drawer), histSlot(i) -> [c, r] (card slots in front of it) · TIMELINE {c0, c1, r}, timelineC(isoDate) -> c
 *     BOARD_F (the bulletin board), stripAt(i) -> [c, r, h] (8 strip slots on its south face: 2 columns × 4 rows, newest = i 0) · GOLD_F, GOLD_IN [c, r, h]
 *   Lanes for `Mover` (draw tokens at c = 0, r = 0; `Mover` is re-exported from "../spark-floor"):
 *     beltPath(c0, c1, h?) (straight along the belt) · intoDesk(c0?) (belt → in tray) · fileToCard(i) (in tray → card slot i: an applied slip is filed on its card) ·
 *     outOfDesk() (out tray → table mouth) · toBin() (in tray → the reject bin) · emitPath(c1?) (source → the belt) · diffOutPath() (diff machine → belt) ·
 *     binderPath("a" | "b") (a snapshot binder from the source to the diff machine) · cartPath(c0, c1) (the delivery cart along the cart lane) ·
 *     toBoard(i) (table ledger → bulletin slot i) · toGold(i) (slot i → the gold aggregator) · toHistory(i) (a retired card from the desk to history slot i)
 */

export type ZoneId = "lot" | "source" | "belt" | "desk" | "target" | "history" | "bulletin";
export type LanePath = ReadonlyArray<WorldPoint>;

export const ZONES: Record<ZoneId, Footprint> = {
  lot: { c0: -4, c1: 46, r0: 0, r1: 30, h: 0 },
  source: { c0: 0, c1: 9, r0: 2, r1: 16, h: 0 },
  belt: { c0: 10, c1: 19, r0: 2, r1: 16, h: 0 },
  desk: { c0: 20, c1: 29, r0: 2, r1: 16, h: 0 },
  target: { c0: 30, c1: 43, r0: 2, r1: 16, h: 0 },
  history: { c0: 20, c1: 29, r0: 18, r1: 30, h: 0 },
  bulletin: { c0: 30, c1: 45, r0: 18, r1: 30, h: 0 },
};

/** A world point from zone-local (u, v, h): u runs east (+c), v runs south (+r). */
export const at = (zone: ZoneId, u: number, v: number, h = 0): [number, number, number] => [ZONES[zone].c0 + u, ZONES[zone].r0 + v, h];

/** A footprint from zone-local bounds. */
export const box = (zone: ZoneId, u0: number, u1: number, v0: number, v1: number, h: number): Footprint => ({
  c0: ZONES[zone].c0 + u0,
  c1: ZONES[zone].c0 + u1,
  r0: ZONES[zone].r0 + v0,
  r1: ZONES[zone].r0 + v1,
  h,
});

export const zoneCenter = (zone: ZoneId): [number, number] => [(ZONES[zone].c0 + ZONES[zone].c1) / 2, (ZONES[zone].r0 + ZONES[zone].r1) / 2];

/* ── Camera stations (the Inspect drawer covers the bottom 40%: use `inspectOf`) ─────────────── */

const CX = 487;
const CY = 438;
const CY_RAISED = 290;

interface View {
  f: Footprint;
  /** How far content rises above the area's back corner, in world px (tall parts, labels). */
  up: number;
}

const VIEWS = {
  lot: { f: ZONES.lot, up: 120 },
  flow: { f: { c0: -2, c1: 44, r0: 2, r1: 16, h: 0 }, up: 110 },
  source: { f: { c0: -3, c1: 9, r0: 2, r1: 16, h: 0 }, up: 110 },
  belt: { f: { c0: 4, c1: 20, r0: 2, r1: 16, h: 0 }, up: 120 },
  beltDesk: { f: { c0: 10, c1: 30, r0: 2, r1: 16, h: 0 }, up: 130 },
  desk: { f: ZONES.desk, up: 130 },
  deskHist: { f: { c0: 20, c1: 29, r0: 2, r1: 30, h: 0 }, up: 130 },
  target: { f: ZONES.target, up: 100 },
  history: { f: ZONES.history, up: 120 },
  bulletin: { f: ZONES.bulletin, up: 175 },
  feed: { f: { c0: 30, c1: 45, r0: 2, r1: 30, h: 0 }, up: 130 },
} satisfies Record<string, View>;

export type StationId = keyof typeof VIEWS;

/** Fit a view into the frame: the scale that keeps its whole content inside `usableH` frame px (and the frame's width), centred on its content. */
function fit({ f, up }: View, usableH: number, cy: number): Station {
  const left = (f.c0 - f.r1) * 32 - 24;
  const right = (f.c1 - f.r0) * 32 + 24;
  const top = (f.c0 + f.r0) * 16 - up;
  const bottom = (f.c1 + f.r1) * 16 + 30;
  const s = Math.floor(Math.min(1.05, 840 / (right - left), usableH / (bottom - top)) * 100) / 100;
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  return { fc: (x / 32 + y / 16) / 2, fr: (y / 16 - x / 32) / 2, s, cx: CX, cy };
}

/** A station that frames any footprint (`up` = how far content rises above its back corner; `usableH` = 600 at rest, 350 when raised for the drawer). */
export const viewOf = (f: Footprint, up = 110, usableH = 600): Station => fit({ f, up }, usableH, usableH > 400 ? CY : CY_RAISED);

const entries = Object.entries(VIEWS) as Array<[StationId, View]>;

/**
 * Camera stations (cx 487, cy 438): each frames one area with all its content inside the scene.
 *   lot (the whole lot, tiny) · flow (source → table along the belt) · source · belt (source edge → desk edge) · beltDesk (belt + desk) · desk
 *   · deskHist (desk + history drawer, north to south) · target · history · bulletin · feed (table + bulletin board + gold)
 */
export const STATIONS = Object.fromEntries(entries.map(([id, v]) => [id, fit(v, 600, CY)])) as Record<StationId, Station>;

const RAISED = Object.fromEntries(entries.map(([id, v]) => [id, fit(v, 350, CY_RAISED)])) as Record<StationId, Station>;

/** Raise a station into the top 60% (the Inspect drawer covers the bottom 40%). The kit's own stations return a station tuned to fit; any other gets smaller and centred at y = 290. */
export const inspectOf = (station: Station): Station => {
  const id = entries.find(([key]) => STATIONS[key] === station)?.[0];
  return id ? RAISED[id] : { ...station, s: station.s * 0.7, cy: CY_RAISED };
};

/** A world point (c, r, h) in frame coordinates at a station. */
export const frameAt = (station: Station, c: number, r: number, h = 0): Point => project(station, c, r, h);

/* ── The belt, the source and the snapshot lane ───────────────────────────────────────────── */

export const BELT_R = 8;
/** Height of the belt's top surface: a slip rides at this height. */
export const BELT_H = 0.1;
/** The slips' belt, west → east: from the source's chute to the desk's west face. */
export const BELT = { c0: 4.0, c1: 21.8, r: BELT_R } as const;
/** The belt out of the desk to the silver table. */
export const OUT_BELT = { c0: 25.6, c1: 32.2, r: BELT_R } as const;

export const SOURCE_F: Footprint = box("source", 0.6, 3.8, 3.2, 8.8, 1.5);
/** Where a slip appears: the source's chute on its east face. */
export const EMIT_AT: readonly [number, number, number] = [3.95, BELT_R, BELT_H];
/** The snapshot cart's lane (south of the source). */
export const CART_R = 13.8;
/** Where a full snapshot (a binder) rests at the source before the cart takes it. */
export const BINDER_AT: readonly [number, number] = [6.4, CART_R - 0.9];

/* ── The belt zone: diff machine, binders, dedup funnel ───────────────────────────────────── */

export const DIFF_F: Footprint = box("belt", 3.4, 6.2, 1.5, 3.7, 1.15);
/** Snapshot N−1 and snapshot N rest beside the diff machine's west face. */
export const BINDER_A_AT: readonly [number, number] = [11.6, 4.2];
export const BINDER_B_AT: readonly [number, number] = [11.6, 5.9];
/** Where the derived slips leave the diff machine: its south face, above the belt. */
export const DIFF_OUT: readonly [number, number] = [15.2, DIFF_F.r1 + 0.1];
/** The dedup funnel (`merge-point`) stands on the belt. */
export const FUNNEL_AT: readonly [number, number] = [18.3, BELT_R];

/* ── The desk zone ────────────────────────────────────────────────────────────────────────── */

export const DESK_F: Footprint = { c0: 21.8, c1: 25.6, r0: 6.4, r1: 9.6, h: 0.85 };
export const IN_TRAY_F: Footprint = { c0: 22.1, c1: 23.2, r0: 7.2, r1: 8.8, h: 0.16 };
export const OUT_TRAY_F: Footprint = { c0: 24.2, c1: 25.3, r0: 7.2, r1: 8.8, h: 0.16 };
/** The surface of each tray (c, r, h): a slip lies there. */
export const TRAY_IN_AT: readonly [number, number, number] = [22.65, BELT_R, DESK_F.h + IN_TRAY_F.h];
export const TRAY_OUT_AT: readonly [number, number, number] = [24.75, BELT_R, DESK_F.h + OUT_TRAY_F.h];
/** The reject bin (a stale or dropped slip): a floor tray north-east of the desk. */
export const BIN_AT: readonly [number, number] = [27.4, 4.4];

/** A card slot of an order key: order_id 1000000001 → slot 0 (the slots hold orders #1 to #12). */
export const slotOfKey = (key: number): number => key - 1000000001;

/** Slot of inventory card i (order number − 1, 0 to 11): 4 columns × 3 rows on the floor south of the desk. */
export const cardSlot = (i: number): [number, number] => [21.0 + (i % 4) * 2.4, 10.8 + Math.floor(i / 4) * 2.4];

/* ── The target zone: the silver table and its ledger ─────────────────────────────────────── */

export const TARGET_F: Footprint = box("target", 2.4, 10.8, 1.2, 6.8, 0.3);
export const FILE_SIZE = 1.3;
/** Crate slot i of the table: 4 per row (i ≥ 4 is the second row). Returns the crate's (c, r) corner for `Crate`. */
export const fileAt = (i: number): [number, number] => [TARGET_F.c0 + 0.6 + (i % 4) * 1.95, TARGET_F.r0 + 0.5 + Math.floor(i / 4) * 2.4];
export const TARGET_MOUTH: readonly [number, number] = [TARGET_F.c0, BELT_R];
export const LEDGER_F: Footprint = box("target", 2.4, 3.8, 8.6, 9.6, 0.7);
export const pageAt = (i: number): [number, number] => [LEDGER_F.c1 + 0.5 + i * 0.7, LEDGER_F.r0 + 0.1];

/* ── The history zone ─────────────────────────────────────────────────────────────────────── */

export const HISTORY_F: Footprint = box("history", 1.2, 5.6, 1.2, 4.0, 1.0);
/** Card slot i in front (south) of the history drawer: current and retired cards laid out 3 per row. */
export const histSlot = (i: number): [number, number] => [21.4 + (i % 3) * 2.5, 24.0 + Math.floor(i / 3) * 1.9];
/** A date timeline along the drawer's east: 2024-06-01 → 2026-06-30 maps onto c 21.2 → 28.2. */
export const TIMELINE = { c0: 21.2, c1: 28.2, r: 21.8 } as const;
const T0 = Date.UTC(2024, 5, 1);
const T1 = Date.UTC(2026, 5, 30);
export const timelineC = (isoDate: string): number => TIMELINE.c0 + ((Math.min(T1, Math.max(T0, Date.parse(isoDate))) - T0) / (T1 - T0)) * (TIMELINE.c1 - TIMELINE.c0);

/* ── The bulletin zone ────────────────────────────────────────────────────────────────────── */

export const BOARD_F: Footprint = box("bulletin", 0.6, 9.4, 1.4, 1.8, 3.4);
/** Strip slot i (0 = newest) on the board's south face: 2 columns × 4 rows. Returns [c, r, h] on the face. */
export const STRIP_COLS = [2.2, 6.6] as const;
export const stripAt = (i: number): [number, number, number] => [BOARD_F.c0 + STRIP_COLS[i % 2], BOARD_F.r1 + 0.02, BOARD_F.h - 0.45 - Math.floor(i / 2) * 0.55];
export const GOLD_F: Footprint = box("bulletin", 10.2, 14.0, 3.0, 8.0, 0.3);
export const GOLD_IN: readonly [number, number, number] = [GOLD_F.c0 + 0.6, GOLD_F.r0 + 2.4, GOLD_F.h + 0.1];

/* ── Lanes for `Mover` ────────────────────────────────────────────────────────────────────── */

/** A straight lane along the slips' belt from c0 to c1. */
export const beltPath = (c0: number, c1: number, h = BELT_H): LanePath => [[c0, BELT_R, h], [c1, BELT_R, h]];
/** A slip leaves the source chute and rides the belt to c1 (default: the desk's west face). */
export const emitPath = (c1 = BELT.c1): LanePath => [EMIT_AT, [c1, BELT_R, BELT_H]];
/** From belt position c0 over the desk's edge into the in tray. */
export const intoDesk = (c0: number = BELT.c0): LanePath => [[c0, BELT_R, BELT_H], [BELT.c1, BELT_R, BELT_H], [TRAY_IN_AT[0], BELT_R, TRAY_IN_AT[2]]];
/** From the in tray to inventory card i: the applied slip is filed on its card. */
export const fileToCard = (i: number): LanePath => {
  const [c, r] = cardSlot(i);
  return [TRAY_IN_AT, [TRAY_IN_AT[0], BELT_R, DESK_F.h + 0.6], [c, r - 0.3, 0.8], [c, r - 0.05, 0.55]];
};
/** From the out tray onto the belt to the table. */
export const outOfDesk = (): LanePath => [TRAY_OUT_AT, [OUT_BELT.c0, BELT_R, BELT_H], [OUT_BELT.c1, BELT_R, BELT_H]];
/** From the in tray to the reject bin. */
export const toBin = (): LanePath => [TRAY_IN_AT, [TRAY_IN_AT[0], 4.6, DESK_F.h + 0.4], [BIN_AT[0], BIN_AT[1], 0.1]];
/** From the diff machine's output onto the belt, then along it. */
export const diffOutPath = (c1 = BELT.c1): LanePath => [[DIFF_OUT[0], DIFF_OUT[1], 0.7], [DIFF_OUT[0], BELT_R, BELT_H], [c1, BELT_R, BELT_H]];
/** A snapshot binder travels from the source to the diff machine's side (a = N−1, b = N). */
export const binderPath = (which: "a" | "b"): LanePath => {
  const to = which === "a" ? BINDER_A_AT : BINDER_B_AT;
  return [[BINDER_AT[0], BINDER_AT[1], 0.3], [to[0], BINDER_AT[1], 0.3], [to[0], to[1], 0.3]];
};
/** The delivery cart along the cart lane (south of the source and the belt zone). */
export const cartPath = (c0: number, c1: number): LanePath => [[c0, CART_R, 0], [c1, CART_R, 0]];
/** From the table's ledger up to bulletin slot i: a change strip is posted. */
export const toBoard = (i: number): LanePath => {
  const [c, r, h] = stripAt(i);
  return [[LEDGER_F.c1 + 0.8, LEDGER_F.r0 + 0.2, 0.9], [c, BOARD_F.r0 - 2, 1.4], [c, r + 0.05, h]];
};
/** From bulletin slot i to the gold aggregator. */
export const toGold = (i: number): LanePath => {
  const [c, r, h] = stripAt(i);
  return [[c, r + 0.05, h], [GOLD_F.c0 - 0.6, r + 1.5, 1.0], GOLD_IN];
};
/** A retired card from the desk to history slot i. */
export const toHistory = (i: number): LanePath => {
  const [c, r] = histSlot(i);
  return [[DESK_F.c0 + 1, DESK_F.r1 + 0.4, 0.9], [DESK_F.c0 + 1, HISTORY_F.r0 - 0.4, 0.9], [c, r - 0.2, 0.5]];
};
