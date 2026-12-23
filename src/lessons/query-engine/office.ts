import { project, type Footprint, type Point, type Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";

/*
 * The planning-office world shared by 04.01 (query lifecycle) and 04.02 (Catalyst rules): the booth's upper floor, drawn as one lot
 * of 27 × 16 tiles (`c` runs east = down-right on screen, `r` runs south = down-left). Six rooms in two rows; a query follows a U:
 *
 *   back row (r 1.5–7.5):   Parser  →  Analyzer  →  Optimizer  ─┐
 *   front row (r 9–15):     Desk    ←  Codegen   ←  Physical Planner ┘      (the Desk is the driver's blueprint desk: the plan leaves for the floor)
 *
 * API (pure; `OfficeBase.tsx` draws it)
 *   RoomId "parser" | "analyzer" | "optimizer" | "planner" | "codegen" | "desk"; ROOM_ORDER (the query's order of visit)
 *   ZONES: Record<"lot" | RoomId, Footprint> (h = 0); at(zone, u, v, h?) -> [c, r, h] from zone-local (u east, v south);
 *     box(zone, u0, u1, v0, v1, h) -> Footprint; roomCenter(room) -> [c, r]
 *   ROOMS: Record<RoomId, {factory, real, objectId, description}> hover-card and plate text (factory name / real name)
 *   STATIONS (cx 487, cy 438): office (the whole lot) | parser | analyzer | optimizer | planner | codegen | desk (one room, zoom 1.2)
 *     | inspect (the whole lot raised and smaller so its content stays in the top 60% above the Inspect drawer)
 *   inspectOf(station) raises any station into the top 60% (smaller, centred at y = 290); frameAt(station, c, r, h?) -> frame [x, y]
 *   Lanes for `Mover` (from "../spark-floor"): ROUTE (the whole U, intake → desk), roomPath(from, to) -> the waypoints between two stops
 *     ("intake" | RoomId), e.g. roomPath("parser", "analyzer"); STOP: Record<"intake" | RoomId, [c, r, h]> where the query rests in each room;
 *     PUCK_H (the height the query token floats at). Draw the token with `QueryPuck` inside the `Mover`.
 */

export type RoomId = "parser" | "analyzer" | "optimizer" | "planner" | "codegen" | "desk";
export type ZoneId = "lot" | RoomId;
export type StopId = "intake" | RoomId;
export type LanePath = ReadonlyArray<WorldPoint>;

export const ROOM_ORDER: readonly RoomId[] = ["parser", "analyzer", "optimizer", "planner", "codegen", "desk"];

const ROOM_W = 7;
const BACK = { r0: 1.5, r1: 7.5 } as const;
const FRONT = { r0: 9, r1: 15 } as const;
const COLS = [1, 9.5, 18] as const;

const room = (c0: number, row: { r0: number; r1: number }): Footprint => ({ c0, c1: c0 + ROOM_W, r0: row.r0, r1: row.r1, h: 0 });

export const ZONES: Record<ZoneId, Footprint> = {
  lot: { c0: 0, c1: 27, r0: 0, r1: 16, h: 0 },
  parser: room(COLS[0], BACK),
  analyzer: room(COLS[1], BACK),
  optimizer: room(COLS[2], BACK),
  planner: room(COLS[2], FRONT),
  codegen: room(COLS[1], FRONT),
  desk: room(COLS[0], FRONT),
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

export const roomCenter = (id: RoomId): [number, number] => [(ZONES[id].c0 + ZONES[id].c1) / 2, (ZONES[id].r0 + ZONES[id].r1) / 2];

/** Hover-card and plate text of each room. `objectId` is the dictionary object its card shows. */
export const ROOMS: Record<RoomId, { factory: string; real: string; objectId: string; description: string }> = {
  parser: {
    factory: "TRANSCRIPTION DESK",
    real: "Parser",
    objectId: "question-card",
    description: "Reads the SQL text and builds a plan tree whose names are not checked yet. A syntax error stops here.",
  },
  analyzer: {
    factory: "DIRECTORY CHECK",
    real: "Analyzer · Unity Catalog lookup",
    objectId: "campus-directory",
    description: "Looks every table and column up in the catalog and fills in types. A misspelled name fails here, before any task runs.",
  },
  optimizer: {
    factory: "ENGINEERING ROOM",
    real: "Optimizer · Catalyst rules",
    objectId: "rule-card",
    description: "Catalyst's rules rewrite the logical plan: filters move down, unused columns drop, constants fold.",
  },
  planner: {
    factory: "ROUTING DESK",
    real: "Physical planner",
    objectId: "plan-card",
    description: "Picks a physical operator for each step, such as the join strategy, and where data has to be shuffled.",
  },
  codegen: {
    factory: "MACHINE SHOP",
    real: "Whole-stage codegen",
    objectId: "fused-machine",
    description: "Fuses the operators of a stage into one generated loop, so rows pass between them without extra calls.",
  },
  desk: {
    factory: "BOOTH DESK",
    real: "Driver · Spark job",
    objectId: "blueprint-roll",
    description: "The finished plan goes to the driver, which runs it on the floor as a Spark job.",
  },
};

/* ── Camera stations (the Inspect drawer covers the bottom 40%: use `inspect` or `inspectOf`) ── */

const CX = 487;
const CY = 438;
const [LOT_C, LOT_R] = [(ZONES.lot.c0 + ZONES.lot.c1) / 2, (ZONES.lot.r0 + ZONES.lot.r1) / 2];

const roomStation = (id: RoomId): Station => {
  const [fc, fr] = roomCenter(id);
  return { fc, fr, s: 1.2, cx: CX, cy: CY };
};

export const STATIONS = {
  /** The whole lot: six rooms and the route. */
  office: { fc: LOT_C, fr: LOT_R, s: 0.56, cx: CX, cy: CY },
  parser: roomStation("parser"),
  analyzer: roomStation("analyzer"),
  optimizer: roomStation("optimizer"),
  planner: roomStation("planner"),
  codegen: roomStation("codegen"),
  desk: roomStation("desk"),
  /** The whole lot, raised and a little smaller so its content sits in the top 60% above the Inspect drawer. */
  inspect: { fc: LOT_C, fr: LOT_R, s: 0.5, cx: CX, cy: 290 },
} satisfies Record<string, Station>;

/** Raise any station into the top 60% of the scene (for steps that open the Inspect drawer): smaller, centred at y = 290. */
export const inspectOf = (st: Station): Station => ({ ...st, s: st.s * 0.88, cy: 290 });

/** A world point (c, r, h) in frame coordinates at a station. */
export const frameAt = (st: Station, c: number, r: number, h = 0): Point => project(st, c, r, h);

/* ── The route ────────────────────────────────────────────────────────────────────────────── */

/** The height the query token floats at. */
export const PUCK_H = 0.55;

const BACK_LANE = 6.2;
const FRONT_LANE = 13.8;
const TURN_C = 25.8;

/** Where the query rests in each room (the intake is the lot's west edge). */
export const STOP: Record<StopId, [number, number, number]> = {
  intake: [0.3, BACK_LANE, PUCK_H],
  parser: [4.5, BACK_LANE, PUCK_H],
  analyzer: [13, BACK_LANE, PUCK_H],
  optimizer: [21.5, BACK_LANE, PUCK_H],
  planner: [21.5, FRONT_LANE, PUCK_H],
  codegen: [13, FRONT_LANE, PUCK_H],
  desk: [4.5, FRONT_LANE, PUCK_H],
};

const ROUTE_STOPS: readonly StopId[] = ["intake", "parser", "analyzer", "optimizer", "planner", "codegen", "desk"];

/** The whole route as waypoints with the stop each one is (the U-turn corners are plain waypoints). */
const WAYPOINTS: ReadonlyArray<{ p: [number, number, number]; stop?: StopId }> = [
  { p: STOP.intake, stop: "intake" },
  { p: STOP.parser, stop: "parser" },
  { p: STOP.analyzer, stop: "analyzer" },
  { p: STOP.optimizer, stop: "optimizer" },
  { p: [TURN_C, BACK_LANE, PUCK_H] },
  { p: [TURN_C, FRONT_LANE, PUCK_H] },
  { p: STOP.planner, stop: "planner" },
  { p: STOP.codegen, stop: "codegen" },
  { p: STOP.desk, stop: "desk" },
];

/** Intake → desk along the whole U. */
export const ROUTE: LanePath = WAYPOINTS.map((w) => w.p);

/** The waypoints from one stop to another (either direction): `roomPath("parser", "analyzer")`. */
export function roomPath(from: StopId, to: StopId): LanePath {
  const a = WAYPOINTS.findIndex((w) => w.stop === from);
  const b = WAYPOINTS.findIndex((w) => w.stop === to);
  const slice = WAYPOINTS.slice(Math.min(a, b), Math.max(a, b) + 1).map((w) => w.p);
  return a <= b ? slice : slice.reverse();
}

/** The stop after `id` in the query's order (the desk is last). */
export const nextStop = (id: StopId): RoomId | undefined => ROUTE_STOPS[ROUTE_STOPS.indexOf(id) + 1] as RoomId | undefined;
