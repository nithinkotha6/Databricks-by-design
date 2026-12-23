import { project, type Footprint, type Point, type Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";

/*
 * The shared Service Counter lot (Track 12: SQL warehouses). ONE lot of 66 × 60 tiles (`c` runs east = down-right on screen, `r` runs south = down-left). Row 1 (r 1–13): the dedicated pool for
 * the 12.02 comparison, the showroom front with its queue lane, and the opened back room. Row 2 (r 15–27): the BI zone, south of the counter so the report screens face the queue lane. Row 3: the three
 * warehouse types side by side. Row 4: the caches. Zones never overlap; names are at most 11 characters:
 *
 *   pool      (c 0–10,  r 1–11)    the dedicated SQL pool as a `sealed-warehouse` lot (the migration `SynapseLot`, shifted here: POOL_SHIFT) with its queue of Power BI users
 *   counter   (c 12–30, r 1–13)    the showroom front (COUNTER_F: windows and a socket on its south face) and the queue lane outside it (QUEUE_C, QUEUE_R0 to QUEUE_R1)
 *   backroom  (c 32–62, r 1–10.6)  the opened back room: up to 8 counter windows in a row (windowOf(i)), each with clerk bots and a manager bot; size plate, power meter
 *   bi        (c 12–42, r 15–27)   report screens (reportScreenAt(k)), the connector cable up to the counter's socket (SOCKET_AT), the raw fact table (FACT_F) and the gold display case (CASE_F)
 *   types     (c 0–46,  r 29–43)   three bays side by side: 0 classic · 1 pro · 2 serverless warm pool (typeBayOf(i))
 *   caches    (c 0–46,  r 45–59)   answer rack, stockroom with a counter window, the bench with pinned stacks, and the storage yard behind them
 *
 * API (pure; `bases.tsx` draws it, `parts.tsx` has the objects)
 *   ZoneId "lot" | "pool" | "counter" | "backroom" | "bi" | "types" | "caches"; ZONES: Record<ZoneId, Footprint> (h = 0)
 *   at(zone, u, v, h?) -> [c, r, h] from zone-local (u east, v south); box(zone, u0, u1, v0, v1, h) -> Footprint; zoneCenter(zone) -> [c, r]
 *   STATIONS (cx 487, cy 438): lot | duel (pool + counter) | counter | backroom | front (counter + backroom) | bi (also frames the cable up to the counter's socket) | types | bayClassic | bayPro | bayServerless | caches | answer | stock | bench
 *     inspectOf(station) raises any station into the top 60% (for steps that open the Inspect drawer) · viewOf(footprint, up?, usableH?) fits any footprint ·
 *     frameAt(station, c, r, h?) -> frame [x, y] (for plates, callouts and leaders)
 *   SITES (world tiles)
 *     POOL_SHIFT [dc, dr] (translate the migration SynapseLot by it: `<PoolLot />` does) · POOL_F (the pool building, shifted) · COUNTER_F (the showroom front, h 2.2) · COUNTER_PLATE_AT [c, r, h] · COUNTER_METER_AT
 *     SOCKET_AT [c, r, h] (the connector socket on the counter's south face) · QUEUE_C, QUEUE_R0 (head, next to the counter), QUEUE_R1 (tail) · queueSlot(k) -> [c, r] (k 0 at the head, up to MAX_QUEUE_SLOTS)
 *     windowOf(i) -> Footprint of window module i (i 0–7; WINDOW_W 3.4 wide, WINDOW_D 5.8 deep) · windowFront(i) [c, r] (where a query stands to be served) · clerkSpot(i, k, n) -> [c, r] (clerk k of n behind window i) ·
 *       managerSpot(i) [c, r] · WINDOW_COUNT (8) · SIZE_PLATE_AT [c, r, h] · METER_AT [c, r, h]
 *     typeBayOf(i) -> Footprint of type bay i (0 classic · 1 pro · 2 serverless) · typeCounterOf(i) -> Footprint of its mini counter · typeWindowSpot(i, k) [c, r] · poolPadOf(i, k) -> Footprint (warm-pool pad k)
 *     reportScreenAt(k) -> [c, r] (k 0–2; screen 0 is the one that plugs in) · FACT_F · CASE_F · BI_FRONT_R (the r where report screens face the lane)
 *     ANSWER_RACK_F · STOCKROOM_F · BENCH_F · YARD_F · YARD_GATE [c, r] · benchPinAt(k) [c, r, h] (k 0–5) · STOCK_WINDOW_AT [c, r] (the counter window beside the stockroom)
 *   Lanes for `Mover` (draw tokens at c = 0, r = 0; `Mover` is re-exported from "../spark-floor"; h ≈ 0.5 for a query token)
 *     arriveLane(k) (a query token from report screen k to the queue's tail) · queueLane(slot) (tail → slot) · serveLane(i) (the head of the queue → the front of window i) ·
 *     fetchLane(k) (a crate from the yard's gate to the stockroom; k spreads them) · stockLane() (stockroom → the stock window) · benchLane(k) (the yard gate → bench pin k)
 */

export type ZoneId = "lot" | "pool" | "counter" | "backroom" | "bi" | "types" | "caches";
export type LanePath = ReadonlyArray<WorldPoint>;

export const ZONES: Record<ZoneId, Footprint> = {
  lot: { c0: -2, c1: 64, r0: 0, r1: 60, h: 0 },
  pool: { c0: 0, c1: 10, r0: 1, r1: 11, h: 0 },
  counter: { c0: 12, c1: 30, r0: 1, r1: 13, h: 0 },
  backroom: { c0: 32, c1: 62, r0: 1, r1: 10.6, h: 0 },
  bi: { c0: 12, c1: 42, r0: 15, r1: 27, h: 0 },
  types: { c0: 0, c1: 46, r0: 29, r1: 43, h: 0 },
  caches: { c0: 0, c1: 46, r0: 45, r1: 59, h: 0 },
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

/* ── The pool ─────────────────────────────────────────────────────────────────────────────── */

/** The migration lots start at c 3, r 14; this shift moves the SynapseLot (8 × 8 tiles) into the pool zone. */
export const POOL_SHIFT: readonly [number, number] = [-1.5, -11.5];
/** The pool building (the migration lot's pool, shifted). */
export const POOL_F: Footprint = { c0: 3 + 4.6 + POOL_SHIFT[0], c1: 3 + 7.6 + POOL_SHIFT[0], r0: 14 + 0.6 + POOL_SHIFT[1], r1: 14 + 3.6 + POOL_SHIFT[1], h: 2 };

/* ── The counter and its queue ────────────────────────────────────────────────────────────── */

export const COUNTER_F: Footprint = { c0: 15, c1: 23, r0: 2.6, r1: 6.2, h: 2 };
export const COUNTER_PLATE_AT: readonly [number, number, number] = [19, 6.2, 2.7];
export const COUNTER_METER_AT: readonly [number, number, number] = [24.2, 5.4, 0];
export const SOCKET_AT: readonly [number, number, number] = [22, 6.2, 0.55];
export const QUEUE_C = 19;
export const QUEUE_R0 = 7.3;
export const QUEUE_R1 = 13;
export const MAX_QUEUE_SLOTS = 14;
/** Slot k of the queue lane (k 0 stands at the head, next to the counter). */
export const queueSlot = (k: number): [number, number] => [QUEUE_C, QUEUE_R0 + 0.3 + Math.min(k, MAX_QUEUE_SLOTS - 1) * ((QUEUE_R1 - QUEUE_R0 - 0.6) / (MAX_QUEUE_SLOTS - 1))];

/* ── The back room: counter windows ───────────────────────────────────────────────────────── */

export const WINDOW_COUNT = 8;
export const WINDOW_W = 3.4;
export const WINDOW_D = 5.8;
const WINDOW_C0 = 32.8;
const WINDOW_R0 = 2;

/** Window module i (0–7): 3.4 wide, 8.6 deep; its counter slab is on the south edge. */
export const windowOf = (i: number): Footprint => ({ c0: WINDOW_C0 + i * 3.5, c1: WINDOW_C0 + i * 3.5 + WINDOW_W, r0: WINDOW_R0, r1: WINDOW_R0 + WINDOW_D, h: 0 });
/** Where a query stands to be served by window i (just south of its slab). */
export const windowFront = (i: number): [number, number] => [WINDOW_C0 + i * 3.5 + WINDOW_W / 2, WINDOW_R0 + WINDOW_D + 0.7];
/** Clerk k (0 to n - 1) of n behind window i: a grid of up to 4 columns, filling from the counter backwards. */
export function clerkSpot(i: number, k: number, n: number): [number, number] {
  const cols = n <= 1 ? 1 : n <= 2 ? 2 : 4;
  const col = k % cols;
  const row = Math.floor(k / cols);
  const w = windowOf(i);
  const span = cols === 1 ? 0 : cols === 2 ? 1.1 : 2.1;
  const rows = Math.ceil(n / cols);
  const step = rows > 3 ? 0.62 : 0.78;
  return [(w.c0 + w.c1) / 2 - span / 2 + (cols === 1 ? 0 : (col * span) / (cols - 1)), w.r1 - 1.3 - row * step];
}
export const managerSpot = (i: number): [number, number] => [(windowOf(i).c0 + windowOf(i).c1) / 2, windowOf(i).r0 + 1.1];
export const SIZE_PLATE_AT: readonly [number, number, number] = [47, WINDOW_R0 + WINDOW_D, 1.55];
export const METER_AT: readonly [number, number, number] = [61.3, WINDOW_R0 + WINDOW_D + 0.9, 0];

/* ── The types ────────────────────────────────────────────────────────────────────────────── */

/** Type bay i (0 classic · 1 pro · 2 serverless): 14 × 11 tiles side by side along c. */
export const typeBayOf = (i: number): Footprint => ({ c0: 1 + (i % 3) * 15, c1: 15 + (i % 3) * 15, r0: 30, r1: 41, h: 0 });
/** The mini counter at the back of type bay i. */
export const typeCounterOf = (i: number): Footprint => ({ c0: typeBayOf(i).c0 + 3, c1: typeBayOf(i).c0 + 11, r0: typeBayOf(i).r0 + 1.2, r1: typeBayOf(i).r0 + 3.2, h: 1.5 });
/** Where window k (0–2) of type bay i stands (centre). */
export const typeWindowSpot = (i: number, k: number): [number, number] => [typeBayOf(i).c0 + 3.6 + k * 3.4, typeBayOf(i).r0 + 7.4];
/** Warm-pool pad k (0–5) of the serverless bay: standby window outlines behind its counter. */
export const poolPadOf = (i: number, k: number): Footprint => ({ c0: typeBayOf(i).c0 + 1.6 + (k % 3) * 4, c1: typeBayOf(i).c0 + 4.6 + (k % 3) * 4, r0: typeBayOf(i).r0 + 4.4 + Math.floor(k / 3) * 3.4, r1: typeBayOf(i).r0 + 7.2 + Math.floor(k / 3) * 3.4, h: 0.12 });

/* ── The BI zone ──────────────────────────────────────────────────────────────────────────── */

export const BI_FRONT_R = 19.2;
export const reportScreenAt = (k: number): [number, number] => [[23, BI_FRONT_R], [29.5, BI_FRONT_R], [36, BI_FRONT_R]][((k % 3) + 3) % 3] as [number, number];
export const FACT_F: Footprint = { c0: 13.5, c1: 20, r0: 21.5, r1: 25.5, h: 1.5 };
export const CASE_F: Footprint = { c0: 33, c1: 39.5, r0: 21.5, r1: 25.5, h: 0.75 };

/* ── The caches ───────────────────────────────────────────────────────────────────────────── */

export const YARD_F: Footprint = { c0: 20, c1: 44, r0: 46.2, r1: 52.4, h: 0 };
export const YARD_GATE: readonly [number, number] = [32, 52.4];
export const ANSWER_RACK_F: Footprint = { c0: 2.2, c1: 4.8, r0: 49.2, r1: 50.6, h: 1.9 };
export const STOCKROOM_F: Footprint = { c0: 9.5, c1: 13.5, r0: 49.8, r1: 52.6, h: 2 };
export const STOCK_WINDOW_AT: readonly [number, number] = [16, 55];
export const BENCH_F: Footprint = { c0: 22, c1: 35, r0: 55, r1: 57, h: 0.9 };
export const benchPinAt = (k: number): [number, number, number] => [23.4 + (((k % 6) + 6) % 6) * 2.1, 56, BENCH_F.h];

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
  duel: { f: { c0: 0, c1: 30, r0: 1, r1: 13.8, h: 0 }, up: 140 },
  counter: { f: ZONES.counter, up: 150 },
  backroom: { f: ZONES.backroom, up: 130 },
  front: { f: { c0: 12, c1: 62, r0: 1, r1: 13.8, h: 0 }, up: 130 },
  bi: { f: { c0: 12, c1: 42, r0: 5, r1: 27, h: 0 }, up: 120 },
  types: { f: ZONES.types, up: 120 },
  bayClassic: { f: typeBayOf(0), up: 120 },
  bayPro: { f: typeBayOf(1), up: 120 },
  bayServerless: { f: typeBayOf(2), up: 120 },
  caches: { f: ZONES.caches, up: 110 },
  answer: { f: { c0: 0, c1: 8, r0: 46, r1: 54, h: 0 }, up: 110 },
  stock: { f: { c0: 8, c1: 20, r0: 46, r1: 58, h: 0 }, up: 110 },
  bench: { f: { c0: 20, c1: 46, r0: 46, r1: 58, h: 0 }, up: 110 },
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
 *   lot (whole lot, tiny) · duel (pool + counter: the 12.02 comparison) · counter · backroom · front (counter + back room) · bi · types (three bays) · bayClassic · bayPro · bayServerless
 *   · caches · answer · stock · bench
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

/* ── Lanes for `Mover` ────────────────────────────────────────────────────────────────────── */

const TOKEN_H = 0.5;
const CORRIDOR_R = 14.2;

/** A query token from report screen k to the queue's tail. */
export const arriveLane = (k = 0): LanePath => {
  const [c, r] = reportScreenAt(k);
  return [[c, r - 0.6, TOKEN_H], [c, CORRIDOR_R, TOKEN_H], [QUEUE_C, CORRIDOR_R, TOKEN_H], [QUEUE_C, QUEUE_R1 - 0.3, TOKEN_H]];
};

/** From the queue's tail to slot `slot`. */
export const queueLane = (slot = 0): LanePath => {
  const [c, r] = queueSlot(slot);
  return [[QUEUE_C, QUEUE_R1 - 0.3, TOKEN_H], [c, r, TOKEN_H]];
};

/** From the head of the queue to the front of window i (east along the road, then up to the slab). */
export const serveLane = (i = 0): LanePath => {
  const [fc, fr] = windowFront(i);
  return [[QUEUE_C, QUEUE_R0, TOKEN_H], [QUEUE_C + 3, QUEUE_R0, TOKEN_H], [31, QUEUE_R0 + 1.6, TOKEN_H], [31, fr + 1.2, TOKEN_H], [fc, fr + 1.2, TOKEN_H], [fc, fr, TOKEN_H]];
};

/** A crate from the yard's gate to the stockroom's door (k spreads them side by side). */
export const fetchLane = (k = 0): LanePath => [[YARD_GATE[0] + (k % 3) * 0.5 - 0.5, YARD_GATE[1] + 0.2, 0.1], [YARD_GATE[0] + (k % 3) * 0.5 - 0.5, 54.2, 0.1], [STOCKROOM_F.c1 + 0.6 + (k % 2) * 0.4, 54.2, 0.1], [STOCKROOM_F.c1 + 0.6 + (k % 2) * 0.4, STOCKROOM_F.r1 + 0.4, 0.1]];

/** From the stockroom to the counter window beside it. */
export const stockLane = (): LanePath => [[STOCKROOM_F.c1 + 0.8, STOCKROOM_F.r1 - 0.4, 0.1], [STOCK_WINDOW_AT[0] - 0.6, STOCK_WINDOW_AT[1] - 2.6, 0.1]];

/** From the yard's gate to bench pin k (a DataFrame read from storage and pinned). */
export const benchLane = (k = 0): LanePath => {
  const [c] = benchPinAt(k);
  return [[YARD_GATE[0], YARD_GATE[1] + 0.2, 0.1], [YARD_GATE[0], 54.2, 0.1], [c, 54.2, 0.1], [c, 55.2, BENCH_F.h + 0.1]];
};
