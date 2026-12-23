import { project, type Footprint, type Point, type Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";

/*
 * The shared Conveyor Hall of Track 06: ONE lot of 40 × 44 tiles (`c` runs east = down-right on screen, `r` runs south = down-left).
 * Goods flow west → east along ONE belt (r = 8). Six zones (they never overlap; names are at most 11 characters):
 *
 *   intake (c 0–9,   r 2–14)   the source (the table `contoso.bronze.orders`, or a message rail arriving from off-campus along the belt's line, c < 0) and the unbounded input table
 *   gate   (c 10–15, r 2–14)   the trigger gate across the belt, the stream logbook on its post, the tray queue before it
 *   line   (c 16–27, r 2–14)   the assembly line: the SAME plan runs on every tray (3 workstations beside the belt)
 *   sink   (c 28–39, r 2–14)   the silver table (`contoso.silver.orders`, Delta) with the ledger of commits beside it
 *   board  (c 0–30,  r 16–30)  the event-time rail (0.8 tile per minute, 10:00 at c 3), window bands, tally board (state), watermark, late chute
 *   join   (c 0–31,  r 32–44)  two belts (orders on r 35, shipments on r 41) feeding a holding area (the join's state) and an output tray
 *
 * API (pure; `bases.tsx` draws it, `parts.tsx` has the objects)
 *   ZoneId "lot" | "intake" | "gate" | "line" | "sink" | "board" | "join"; ZONES: Record<ZoneId, Footprint> (h = 0)
 *   at(zone, u, v, h?) -> [c, r, h] from zone-local (u east, v south); box(zone, u0, u1, v0, v1, h) -> Footprint; zoneCenter(zone) -> [c, r]
 *   STATIONS (cx 487, cy 438): hall | flow | intake | gate | gateLine | line | sink | board | boardWest | join
 *     inspectOf(station) raises any station into the top 60% (smaller, centred at y = 290: for steps that open the Inspect drawer)
 *     viewOf(footprint, up?, usableH?) fits any footprint · frameAt(station, c, r, h?) -> frame [x, y] (for plates, callouts and leaders)
 *   SITES (world tiles): BELT_R, BELT_H, BELT (the one belt: c0, c1, r) · SOURCE_TABLE_F, INPUT_TABLE_F (the unbounded input table), RAIL_SPUR (message rail)
 *     GATE_AT [c, r], GATE_POST [c, r], LOGBOOK_AT [c, r, h] · TRAY_AT.{form, gate, line[3], sink} (belt c of each tray stop) · STATION_F[3] (workstations)
 *     SINK_TABLE_F, LEDGER_F, pageAt(i) · RAIL, timeC(min), eventAt(min), windowBandF(w, row?), TALLY_AT [c, r], WATERMARK_R [r0, r1], LATE_CHUTE_F,
 *     latePath(min) · ORDERS_BELT, SHIPMENTS_BELT, HOLDING_F, holdSlot(side, k), JOIN_OUT [c, r]
 *   Lanes for `Mover` (from "../spark-floor"; draw tokens at c = 0, r = 0): beltPath(c0, c1, h?) -> a straight lane along the main belt ·
 *     trayPath(from, to) with TrayStop "form" | "gate" | "line0" | "line1" | "line2" | "sink" · latePath(min) (rail → late chute) ·
 *     joinPath(side, c0, c1) (a join belt lane), intoHolding(side, c, k) (belt → holding slot), outOfHolding(side, k) (slot → output tray)
 */

export type ZoneId = "lot" | "intake" | "gate" | "line" | "sink" | "board" | "join";
export type LanePath = ReadonlyArray<WorldPoint>;

export const ZONES: Record<ZoneId, Footprint> = {
  lot: { c0: -6, c1: 40, r0: 0, r1: 44, h: 0 },
  intake: { c0: 0, c1: 9, r0: 2, r1: 14, h: 0 },
  gate: { c0: 10, c1: 15, r0: 2, r1: 14, h: 0 },
  line: { c0: 16, c1: 27, r0: 2, r1: 14, h: 0 },
  sink: { c0: 28, c1: 39, r0: 2, r1: 14, h: 0 },
  board: { c0: 0, c1: 31, r0: 16, r1: 30, h: 0 },
  join: { c0: 0, c1: 32, r0: 32, r1: 44, h: 0 },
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
  hall: { f: { c0: -6, c1: 40, r0: 0, r1: 44, h: 0 }, up: 120 },
  flow: { f: { c0: -6, c1: 40, r0: 2, r1: 14, h: 0 }, up: 110 },
  intake: { f: { c0: -6, c1: 9, r0: 2, r1: 14, h: 0 }, up: 100 },
  gate: { f: { c0: 8, c1: 17, r0: 2, r1: 14, h: 0 }, up: 130 },
  gateLine: { f: { c0: 9, c1: 28, r0: 2, r1: 14, h: 0 }, up: 130 },
  line: { f: ZONES.line, up: 110 },
  sink: { f: ZONES.sink, up: 100 },
  board: { f: ZONES.board, up: 130 },
  boardWest: { f: { c0: 0, c1: 17, r0: 16, r1: 30, h: 0 }, up: 130 },
  join: { f: ZONES.join, up: 90 },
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
 *   hall (the whole lot, tiny) · flow (intake → sink along the belt) · intake · gate · gateLine (gate + assembly line) · line · sink
 *   · board (the whole event-time area) · boardWest (its first ~15 minutes, closer) · join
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

/* ── The main belt and its zones ──────────────────────────────────────────────────────────── */

export const BELT_R = 8;
/** Height of the belt's top surface: a tray or a record rides at this height. */
export const BELT_H = 0.1;
/** The one belt, west → east: from the source to the sink's table. */
export const BELT = { c0: 3.2, c1: 31, r: BELT_R } as const;

export const SOURCE_TABLE_F: Footprint = box("intake", 0.3, 2.9, 3.6, 8.4, 0.5);
/** The unbounded input table: a long low bay north of the belt; its east end is open (dashed). */
export const INPUT_TABLE_F: Footprint = box("intake", 3.4, 8.8, 2.2, 4.4, 0.18);
/** The message-rail spur (Kafka or Event Hubs source): it arrives from OFF-campus (c < 0) along the belt's own line and meets the belt's west end. */
export const RAIL_SPUR = { c0: -5, c1: 3.2, r: BELT_R } as const;

export const GATE_AT: readonly [number, number] = [12.5, BELT_R];
/** The gate post (the boom pivot) on the belt's north side. */
export const GATE_POST: readonly [number, number] = [12.5, BELT_R - 0.85];
/** The stream logbook's clipboard stands on its own post, north-east of the gate post (clear of the gate's display): [c, r, h of its bottom]. */
export const LOGBOOK_AT: readonly [number, number, number] = [13.8, BELT_R - 3.8, 1.05];

/** Belt c of each tray stop: formed before the gate, released through it, three workstations, the sink. */
export const TRAY_AT = { form: 11.2, gate: 12.5, line: [17.6, 21.5, 25.4] as readonly number[], sink: 30 } as const;
export type TrayStop = "form" | "gate" | "line0" | "line1" | "line2" | "sink";
const stopC = (s: TrayStop): number => (s === "form" ? TRAY_AT.form : s === "gate" ? TRAY_AT.gate : s === "sink" ? TRAY_AT.sink : TRAY_AT.line[Number(s.slice(4))]);

/** Height a tray rides at (its centre point; trays are 0.1 high on the belt). */
export const TRAY_H = BELT_H;

/** A straight lane along the main belt from c0 to c1 (a tray, a record or a token rides it). */
export const beltPath = (c0: number, c1: number, h = TRAY_H): LanePath => [[c0, BELT_R, h], [c1, BELT_R, h]];

/** The lane of a tray between two stops: `trayPath("form", "sink")`. */
export const trayPath = (from: TrayStop, to: TrayStop): LanePath => beltPath(stopC(from), stopC(to));

/** The three workstations of the assembly line, north of the belt (2 × 1.4 × 0.8). */
export const STATION_F: readonly Footprint[] = TRAY_AT.line.map((c) => ({ c0: c - 1.1, c1: c + 1.1, r0: BELT_R - 2.6, r1: BELT_R - 1.2, h: 0.8 }));

/** The silver table (the sink) and the ledger (its Delta log) beside it; page i of the ledger shelf. */
export const SINK_TABLE_F: Footprint = box("sink", 3.0, 9.4, 2.4, 8.6, 0.3);
export const LEDGER_F: Footprint = box("sink", 3.0, 4.4, 10.2, 11.2, 0.7);
export const pageAt = (i: number): [number, number] => [LEDGER_F.c1 + 0.5 + i * 0.7, LEDGER_F.r0 + 0.1];

/* ── The board: event time ────────────────────────────────────────────────────────────────── */

/** The event-time rail: 0.8 tile per minute, 10:00 at c = 3 (so 10:30 is c = 27). */
export const RAIL = { c0: 2.2, c1: 28.6, r: 22.5 } as const;
export const TIME_C0 = 3;
export const TILES_PER_MIN = 0.8;
export const timeC = (min: number): number => TIME_C0 + min * TILES_PER_MIN;
/** A point on the rail at an event time: where an event record stands. */
export const eventAt = (min: number, h = BELT_H): [number, number, number] => [timeC(min), RAIL.r, h];
/** The band for a time window, painted along the rail's south edge; `row` stacks overlapping (sliding) windows. */
export const windowBandF = (w: { startMin: number; endMin: number }, row = 0): Footprint => ({ c0: timeC(w.startMin), c1: timeC(w.endMin), r0: RAIL.r + 0.65 + row * 0.8, r1: RAIL.r + 1.4 + row * 0.8, h: 0 });
/** The tally board stands north of the rail; its west end (c, r of its south face). */
export const TALLY_AT: readonly [number, number] = [3, 17.6];
/** A watermark line crosses the rail between these two r. */
export const WATERMARK_R: readonly [number, number] = [20.9, 25.4];
/** A long ghosted trough south of the bands where late records slide in. */
export const LATE_CHUTE_F: Footprint = { c0: 3, c1: 28, r0: 26.3, r1: 27.7, h: 0.45 };
/** A late record slides from its place on the rail down into the chute. */
export const latePath = (min: number): LanePath => [[timeC(min), RAIL.r, BELT_H + 0.05], [timeC(min), 25.4, 0.1], [timeC(min), 27.0, 0.5]];

/* ── The join ─────────────────────────────────────────────────────────────────────────────── */

export const ORDERS_BELT = { c0: 2, c1: 28.5, r: 35 } as const;
export const SHIPMENTS_BELT = { c0: 2, c1: 28.5, r: 41 } as const;
/** The join's state: a painted waiting zone between the two belts. */
export const HOLDING_F: Footprint = { c0: 19.5, c1: 27.5, r0: 36.2, r1: 39.8, h: 0 };
/** Slot k (0–3) of a side in the holding area: orders wait in the north row, shipments in the south row. */
export const holdSlot = (side: "order" | "shipment", k: number): [number, number] => [20.4 + k * 1.9, side === "order" ? 37.2 : 38.8];
/** Where matched pairs leave: the output tray east of the holding area. */
export const JOIN_OUT: readonly [number, number] = [30.5, 38];

/** A lane along a join belt from c0 to c1 (`side` picks the belt). */
export const joinPath = (side: "order" | "shipment", c0: number, c1: number): LanePath => {
  const r = side === "order" ? ORDERS_BELT.r : SHIPMENTS_BELT.r;
  return [[c0, r, BELT_H], [c1, r, BELT_H]];
};
/** From belt position c off the belt and into slot k of the holding area. */
export const intoHolding = (side: "order" | "shipment", c: number, k: number): LanePath => {
  const [sc, sr] = holdSlot(side, k);
  const r = side === "order" ? ORDERS_BELT.r : SHIPMENTS_BELT.r;
  return [[c, r, BELT_H], [sc, r, BELT_H], [sc, sr, 0.05]];
};
/** From slot k of the holding area to the output tray (a matched pair leaves). */
export const outOfHolding = (side: "order" | "shipment", k: number): LanePath => {
  const [sc, sr] = holdSlot(side, k);
  return [[sc, sr, 0.05], [HOLDING_F.c1 + 0.8, sr, 0.05], [JOIN_OUT[0], JOIN_OUT[1], 0.05]];
};
