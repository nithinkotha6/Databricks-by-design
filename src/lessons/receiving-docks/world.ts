import { project, type Footprint, type Point, type Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";
import type { FeedFile } from "./estate";

/*
 * The shared Receiving Docks lot of Track 07: ONE lot of 68 × 24 tiles (`c` runs east = down-right on screen, `r` runs south = down-left).
 * Goods flow west → east through five zones (they never overlap; the aisles between them are 2 tiles):
 *
 *   depot     (c 0–10,  r 0–24)  two source depots (A "QLIK REPLICATE · illustrative scenario", B "PARTNER FILES") with a dispatch bay on their east face,
 *                                the depot road (c 9) the delivery carts drive on, and the supplier building (a database / SaaS app) at the south-west
 *   yard      (c 12–32, r 0–20)  the landing lot: four lanes (r 3.5, 7.5, 11.5, 15.5) running east to the dock doors; files lie on a lane's north
 *                                shoulder (18 slots per lane); the listing clerk walks the south shoulder
 *   dock      (c 34–46, r 0–24)  the dock wall (c 34–35.2) with four door gaps, one per lane (door k = lane k = ingestion dock k of 07.01), a bell
 *                                on each lintel, short intake belts, a collector, the MAIN belt (r 9.5), and the clerk desk (receipt roll, ticket queue)
 *   template  (c 48–58, r 0–20)  the packing-template board north of the belt, a scan gate across it, the schema-card rack, the rescued bin south of it
 *   exit      (c 60–68, r 0–20)  the sink gate (Delta's write check) and the bronze bay (`contoso.bronze.orders`) where records leave
 *
 * API (pure; `bases.tsx` draws it, `parts.tsx` has the objects)
 *   ZoneId "lot" | "depot" | "yard" | "dock" | "template" | "exit"; ZONES: Record<ZoneId, Footprint> (h = 0)
 *   at(zone, u, v, h?) -> [c, r, h] from zone-local (u east, v south); box(zone, u0, u1, v0, v1, h) -> Footprint; zoneCenter(zone) -> [c, r]
 *   STATIONS (cx 487, cy 438): campus | depot | yard | doors | dock | desk | template | exit | intake (depot to dock) | line (dock to exit)
 *     inspectOf(station) raises any station into the top 60% (smaller, centred at y = 290: for steps that open the Inspect drawer)
 *     frameAt(station, c, r, h?) -> frame [x, y] (for plates, callouts and leaders)
 *   SITES (named footprints and points in WORLD tiles: use them so every lesson puts things in the same place)
 *     depot:    DEPOTS.A | B (Footprint), DEPOT_BAY(id) [c, r], DEPOT_ROAD_C, SUPPLIER (Footprint), SUPPLIER_BAY [c, r]
 *     yard:     LANE_R[0..3] (lane centre lines), LANES (Footprint of each lane's road), SLOTS_PER_LANE (18), slotAt(lane, slot) [c, r] (file centre on the
 *               north shoulder), slotOfFile(file) [c, r], YARD_EAST_C (c where lanes meet the doors)
 *     dock:     WALL (Footprint), DOORS[0..3] {r, gap: [r0, r1]}, DOORBELL_AT(k) [c, r, h], DOOR_AT(k) [c, r] (west face of the wall, on the lane),
 *               STUBS (intake belts), COLLECTOR (Footprint), MAIN_R, MAIN_BELT {c0, c1, r}, DESK (Footprint), RECEIPT_AT [c, r, h], TICKETS_AT [c, r, h],
 *               CHECKOFF_AT [c, r, h] (COPY INTO's list, at the desk east of the ticket queue)
 *     template: TEMPLATE_BOARD (Footprint), GATE_C (the scan gate's c), SCHEMA_CARD_AT(i) [c, r] (i 0–3), BIN_AT [c, r]
 *     exit:     SINK_C, BRONZE_BAY (Footprint)
 *   Lanes for `Mover` (from "../spark-floor"; every path is a list of [c, r] or [c, r, h]):
 *     cartPath(depot, lane, slot) -> a delivery cart's drive: depot bay → road → lane → the slot (it unloads there); cartBack(depot, lane, slot) drives home
 *     checkInPath(lane, slot) -> from a file's slot, onto the lane, through door `lane`, along its intake belt to the collector and the main belt
 *     doorPath(lane) -> from the lane's west end to the collector (a cart or a file already on the lane)
 *     MAIN_PATH -> the main belt from the collector to the template gate; PAST_TEMPLATE -> gate to the sink gate; TO_BRONZE -> sink gate into the bronze bay
 *     rescuePath -> from the scan gate down to the rescued bin
 *     ticketPath(k) -> a ticket from door k's bell to the ticket queue (arc it with Mover `arc`)
 *     clerkRoute(lanes?) -> the listing clerk's serpentine walk over the first `lanes` lanes (south shoulder), clerkLaneEnd(i) [c, r]
 *     truckPath("door" | "exit") -> the supplier truck from its bay along the south road to dock door 3 or to the bronze bay
 *   WALL_SEGMENTS: the solid pieces of the dock wall between the door gaps (Footprints; `bases.tsx` draws them with the lintels).
 */

export type ZoneId = "lot" | "depot" | "yard" | "dock" | "template" | "exit";
export type LanePath = ReadonlyArray<WorldPoint>;

export const ZONES: Record<ZoneId, Footprint> = {
  lot: { c0: 0, c1: 68, r0: 0, r1: 24, h: 0 },
  depot: { c0: 0, c1: 10, r0: 0, r1: 24, h: 0 },
  yard: { c0: 12, c1: 32, r0: 0, r1: 20, h: 0 },
  dock: { c0: 34, c1: 46, r0: 0, r1: 24, h: 0 },
  template: { c0: 48, c1: 58, r0: 0, r1: 20, h: 0 },
  exit: { c0: 60, c1: 68, r0: 0, r1: 20, h: 0 },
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

/** The area a station frames (a footprint) and how far content rises above its back corner, in world px (tall things, labels). */
const VIEWS = {
  campus: { f: ZONES.lot, up: 120 },
  depot: { f: { c0: 0, c1: 11, r0: 0, r1: 24, h: 0 }, up: 80 },
  yard: { f: { c0: 11, c1: 33, r0: 0, r1: 20, h: 0 }, up: 70 },
  doors: { f: { c0: 22, c1: 44, r0: 0, r1: 22, h: 0 }, up: 110 },
  dock: { f: ZONES.dock, up: 120 },
  desk: { f: { c0: 33, c1: 47, r0: 12, r1: 24, h: 0 }, up: 100 },
  template: { f: { c0: 47, c1: 59, r0: 0, r1: 16, h: 0 }, up: 110 },
  exit: { f: { c0: 59, c1: 68, r0: 2, r1: 16, h: 0 }, up: 90 },
  intake: { f: { c0: 0, c1: 46, r0: 0, r1: 24, h: 0 }, up: 110 },
  line: { f: { c0: 33, c1: 68, r0: 0, r1: 24, h: 0 }, up: 120 },
} satisfies Record<string, { f: Footprint; up: number }>;

export type StationId = keyof typeof VIEWS;

/** Fit a view into the frame: the scale that keeps its whole content inside `usableH` frame px (and the frame's width), centred on its content. */
function fit({ f, up }: { f: Footprint; up: number }, usableH: number, cy: number): Station {
  const left = (f.c0 - f.r1) * 32 - 24;
  const right = (f.c1 - f.r0) * 32 + 24;
  const top = (f.c0 + f.r0) * 16 - up;
  const bottom = (f.c1 + f.r1) * 16 + 30;
  const s = Math.floor(Math.min(1.05, 840 / (right - left), usableH / (bottom - top)) * 100) / 100;
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  return { fc: (x / 32 + y / 16) / 2, fr: (y / 16 - x / 32) / 2, s, cx: CX, cy };
}

const entries = Object.entries(VIEWS) as Array<[StationId, (typeof VIEWS)[StationId]]>;

/**
 * Camera stations (cx 487, cy 438): each frames one area with all its content inside the scene.
 *   campus (the whole lot, tiny) · depot · yard (the four lanes) · doors (the east half of the yard with the dock wall) · dock (the whole dock zone)
 *   · desk (the clerk desk: receipt roll, ticket queue) · template (board, gate, cards, rescued bin) · exit (sink gate and bronze bay)
 *   · intake (depot, yard and dock) · line (dock to exit)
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

/* ── Depot ────────────────────────────────────────────────────────────────────────────────── */

/** Lane centre lines (r): lane k runs east from the depot road to dock door k. */
export const LANE_R: readonly [number, number, number, number] = [3.5, 7.5, 11.5, 15.5];

export type DepotId = "A" | "B";
/** The two source depots (2 × 2 × 1 t): A serves the scenario feed; B a partner's file drops. Their dispatch bay faces east, on a lane's line. */
export const DEPOTS: Record<DepotId, Footprint> = {
  A: { c0: 4.6, c1: 6.6, r0: LANE_R[0] - 1, r1: LANE_R[0] + 1, h: 1 },
  B: { c0: 4.6, c1: 6.6, r0: LANE_R[1] - 1, r1: LANE_R[1] + 1, h: 1 },
};
/** The delivery road (c) the carts drive on between the depots and the lanes. */
export const DEPOT_ROAD_C = 9;
/** Where a depot's cart waits (its dispatch bay): [c, r]. */
export const DEPOT_BAY = (id: DepotId): [number, number] => [DEPOTS[id].c1 + 0.9, id === "A" ? LANE_R[0] : LANE_R[1]];
/** The supplier building (a database or SaaS app off campus) and the bay its truck leaves from. */
export const SUPPLIER: Footprint = { c0: 1.4, c1: 4.2, r0: 18.4, r1: 21.2, h: 1.1 };
export const SUPPLIER_BAY: readonly [number, number] = [5.2, 19.8];

/* ── Yard ─────────────────────────────────────────────────────────────────────────────────── */

export const SLOTS_PER_LANE = 18;
/** c where the lanes meet the dock wall (the doors' west face). */
export const YARD_EAST_C = 34;
/** Each lane's road (a strip 1.2 tiles wide). */
export const LANES: readonly Footprint[] = LANE_R.map((r) => ({ c0: ZONES.yard.c0 + 0.2, c1: YARD_EAST_C, r0: r - 0.6, r1: r + 0.6, h: 0 }));

/** The centre [c, r] of file slot `slot` (0–17) of a lane: on the lane's NORTH shoulder, one tile apart. */
export const slotAt = (lane: number, slot: number): [number, number] => [ZONES.yard.c0 + 1.2 + slot * 1.0, LANE_R[lane] - 0.95];
/** The slot of a delivered file. */
export const slotOfFile = (f: Pick<FeedFile, "lane" | "slot">): [number, number] => slotAt(f.lane, f.slot);

/* ── Dock ─────────────────────────────────────────────────────────────────────────────────── */

export const WALL: Footprint = { c0: 34, c1: 35.2, r0: 0.4, r1: 17.4, h: 2.2 };
const GAP = 1.15;
/** The four doors (north to south): the lane's r and the gap in the wall [r0, r1]. Door k is ingestion dock k of 07.01 (DOCKS[k].door). */
export const DOORS = LANE_R.map((r) => ({ r, gap: [r - GAP, r + GAP] as const }));
/** The wall's solid segments between and around the door gaps (draw each as a Box). */
const WALL_CUTS = [WALL.r0, ...DOORS.flatMap((d) => [d.gap[0], d.gap[1]]), WALL.r1];
export const WALL_SEGMENTS: readonly Footprint[] = WALL_CUTS.filter((_, i) => i % 2 === 0).map((r0, j) => ({ ...WALL, r0, r1: WALL_CUTS[2 * j + 1] }));
/** Where a door's bell hangs: on the lintel, above the gap. [c, r, h] */
export const DOORBELL_AT = (k: number): [number, number, number] => [WALL.c0 + 0.6, DOORS[k].r, WALL.h + 0.05];
/** The door's threshold on the lane (the wall's west face): [c, r]. */
export const DOOR_AT = (k: number): [number, number] => [WALL.c0, DOORS[k].r];

export const STUB_C1 = 41;
/** The short intake belts behind the doors, [c0, c1, r]; they feed the collector. */
export const STUBS: readonly (readonly [number, number, number])[] = LANE_R.map((r) => [WALL.c1, STUB_C1, r] as const);
/** The collector strip joins the stubs, and the MAIN belt leaves it east at r 9.5. */
export const COLLECTOR: Footprint = { c0: STUB_C1, c1: STUB_C1 + 1.4, r0: LANE_R[0] - 0.5, r1: LANE_R[3] + 0.5, h: 0.1 };
export const MAIN_R = (LANE_R[0] + LANE_R[3]) / 2;
export const MAIN_BELT = { c0: COLLECTOR.c1, c1: 64, r: MAIN_R } as const;

/** The clerk desk at the dock's south: desk, receipt roll, ticket queue, and the clerk's chair space. */
export const DESK: Footprint = box("dock", 2.2, 6.2, 18.2, 19.8, 0.9);
export const RECEIPT_AT: readonly [number, number, number] = [DESK.c0 + 1.1, (DESK.r0 + DESK.r1) / 2, DESK.h];
export const TICKETS_AT: readonly [number, number, number] = [DESK.c1 + 1.1, (DESK.r0 + DESK.r1) / 2, 0];
/** COPY INTO's checkoff list stands at the clerk desk, east of the ticket queue (a lesson may place it at a door instead). */
export const CHECKOFF_AT: readonly [number, number, number] = [DESK.c1 + 2.4, (DESK.r0 + DESK.r1) / 2, 0.9];

/* ── Template ─────────────────────────────────────────────────────────────────────────────── */

/** The packing template board (standing on legs, north of the belt) and the scan gate across the belt just before it. */
export const TEMPLATE_BOARD: Footprint = box("template", 2.3, 6.8, 5.4, 5.75, 2.6);
export const GATE_C = ZONES.template.c0 + 1.2;
/** Schema card i (0–3) in its rack east of the board: [c, r]. */
export const SCHEMA_CARD_AT = (i: number): [number, number] => [ZONES.template.c0 + 7.4 + i * 0.8, 5.7];
/** The rescued bin south of the belt, and the free area around it. */
export const BIN_AT: readonly [number, number] = [ZONES.template.c0 + 3.6, 13.0];

/* ── Exit ─────────────────────────────────────────────────────────────────────────────────── */

export const SINK_C = ZONES.exit.c0 + 1.6;
export const BRONZE_BAY: Footprint = box("exit", 4.2, 7.4, MAIN_R - 1.6, MAIN_R + 1.6, 0.8);

/* ── Lanes for Mover ──────────────────────────────────────────────────────────────────────── */

/** The height a token or a carried file floats at on the belts. */
export const CARRY_H = 0.12;

/** A delivery cart's drive from a depot bay to a lane slot (it unloads at the slot's c, on the lane). */
export const cartPath = (depot: DepotId, lane: number, slot: number): LanePath => {
  const [bc, br] = DEPOT_BAY(depot);
  const c = slotAt(lane, slot)[0];
  return [[bc, br], [DEPOT_ROAD_C, br], [DEPOT_ROAD_C, LANE_R[lane]], [Math.max(DEPOT_ROAD_C + 1, c), LANE_R[lane]]];
};

/** The empty cart drives home. */
export const cartBack = (depot: DepotId, lane: number, slot: number): LanePath => [...cartPath(depot, lane, slot)].reverse();

/** A file already on the lane rolls west to east to the collector through door `lane`. */
export const doorPath = (lane: number): LanePath => [
  [ZONES.yard.c0 + 0.8, LANE_R[lane], CARRY_H],
  [WALL.c0, LANE_R[lane], CARRY_H],
  [WALL.c1, LANE_R[lane], CARRY_H],
  [STUB_C1 + 0.7, LANE_R[lane], CARRY_H],
];

/** Check-in: from a slot onto the lane, through the door, along the intake belt, to the collector and onto the main belt. */
export const checkInPath = (lane: number, slot: number): LanePath => {
  const [c, r] = slotAt(lane, slot);
  return [[c, r, CARRY_H], [c, LANE_R[lane], CARRY_H], [WALL.c0, LANE_R[lane], CARRY_H], [WALL.c1, LANE_R[lane], CARRY_H], [STUB_C1 + 0.7, LANE_R[lane], CARRY_H], [STUB_C1 + 0.7, MAIN_R, CARRY_H], [MAIN_BELT.c0 + 0.8, MAIN_R, CARRY_H]];
};

/** Along the main belt from the collector to the scan gate, past the template, to the sink gate, and into the bronze bay. */
export const MAIN_PATH: LanePath = [[MAIN_BELT.c0 + 0.8, MAIN_R, CARRY_H], [GATE_C - 0.7, MAIN_R, CARRY_H]];
export const PAST_TEMPLATE: LanePath = [[GATE_C - 0.7, MAIN_R, CARRY_H], [SINK_C - 0.9, MAIN_R, CARRY_H]];
export const TO_BRONZE: LanePath = [[SINK_C - 0.9, MAIN_R, CARRY_H], [SINK_C + 0.9, MAIN_R, CARRY_H], [BRONZE_BAY.c0 + 0.4, MAIN_R, BRONZE_BAY.h]];
/** A rescued fragment leaves the belt at the scan gate and drops into the bin. */
export const rescuePath: LanePath = [[GATE_C, MAIN_R, CARRY_H], [BIN_AT[0], MAIN_R + 1.0, CARRY_H], [BIN_AT[0], BIN_AT[1] - 0.5, 0.7]];

/** A ticket from door k's bell to the ticket queue (use Mover `arc`). */
export const ticketPath = (k: number): LanePath => {
  const [bc, br, bh] = DOORBELL_AT(k);
  return [[bc, br, bh], [TICKETS_AT[0], TICKETS_AT[1], 0.9]];
};

/** The listing clerk's serpentine walk along the south shoulders of the first `lanes` lanes (west to east on lane 0, back on lane 1, …). */
export const clerkRoute = (lanes = 4): LanePath => {
  const out: [number, number][] = [];
  const west = ZONES.yard.c0 + 0.6;
  const east = YARD_EAST_C - 1.4;
  for (let i = 0; i < lanes; i++) {
    const r = LANE_R[i] + 1.05;
    const [a, b] = i % 2 === 0 ? [west, east] : [east, west];
    out.push([a, r], [b, r]);
  }
  return out;
};
/** Where the clerk finishes lane i: [c, r]. */
export const clerkLaneEnd = (i: number): [number, number] => [i % 2 === 0 ? YARD_EAST_C - 1.4 : ZONES.yard.c0 + 0.6, LANE_R[i] + 1.05];

/** The supplier truck's route along the south road (r 22) to dock door 3 (it bypasses the yard) or to the bronze bay (it writes the table). */
export const truckPath = (to: "door" | "exit"): LanePath => {
  const road = 22;
  if (to === "door") return [SUPPLIER_BAY, [SUPPLIER_BAY[0], road], [WALL.c0 - 1.5, road], [WALL.c0 - 1.5, LANE_R[3]], [WALL.c1 + 0.8, LANE_R[3]]];
  return [SUPPLIER_BAY, [SUPPLIER_BAY[0], road], [BRONZE_BAY.c0 - 1.2, road], [BRONZE_BAY.c0 - 1.2, BRONZE_BAY.r1 + 0.9], [BRONZE_BAY.c0 + 0.2, BRONZE_BAY.r1 + 0.9]];
};
