import { project, type Footprint, type Point, type Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";
import type { FactoryStation } from "./estate";

/*
 * The Repair Bay of Track 14: ONE lot of 64 × 52 tiles (`c` runs east = down-right on screen, `r` runs south = down-left). Five zones that never overlap (names are at most 11 characters):
 *
 *   wall   (c 0–30,  r 2–18)   the control-room monitor wall: the monitor cabinet stands at the back (MONITOR_AT: the Spark UI replica and the query profile are pinned to it) and the
 *                              MODEL FLOOR in front of it paints the four stages S15–S18 of the demo query, one pad per task (`stageF`, `taskAt`): zoom here when a click finds a stage or a task
 *   bay    (c 32–62, r 2–18)   the repair bay floor: the incident console (decision tree card on its table) and the RCA desk (the root-cause card)
 *   line   (c 0–44,  r 20–30)  a compact whole-factory strip, west → east: receiving dock · bronze, silver, gold bays on a belt · dispatch tower (job bell, power meter) · service counter and
 *                              report screen: the 14.05 chain lights up each station (`FactoryStrip` in parts.tsx)
 *   bench  (c 0–30,  r 32–50)  the memory lessons: the workbench with its sliding divider (execution | storage), task pads in front, the spill puddle floor, and the foreman's (driver's) desk
 *   queue  (c 32–62, r 32–50)  the incident queue: four alert slots (a beacon, a bell and a plate each) and a replay floor south of them
 *
 * API (pure; `bases.tsx` draws the floors, `parts.tsx` the objects)
 *   ZoneId "lot" | "wall" | "bay" | "line" | "bench" | "queue"; ZONES: Record<ZoneId, Footprint> (h = 0)
 *   at(zone, u, v, h?) -> [c, r, h] from zone-local (u east, v south); box(zone, u0, u1, v0, v1, h) -> Footprint; zoneCenter(zone) -> [c, r]
 *   STATIONS (cx 487, cy 438): repair | wall | stages | bay | console | rca | line | dock | tower | counter | bench | workbench | desk | queue
 *     inspectOf(station) raises a station into the top 60% (for steps that open the Inspect drawer: the Inspect drawer covers the bottom 40%)
 *     viewOf(footprint, up?, usableH?) fits any footprint · frameAt(station, c, r, h?) -> frame [x, y] · stageStation(id) / taskStation(id, i) / slotStation(i) -> a station
 *   SITES (world tiles)
 *     wall:   MONITOR_F (the cabinet) · MONITOR_AT [c, r, h] (the foot of the screen-aligned monitor) · STAGE_IDS [15, 16, 17, 18] · stageF(id) · taskAt(id, i) -> [c, r] · STAGE_PAD (pallet scale 0.45)
 *     bay:    CONSOLE_F (the table) · CONSOLE_AT [c, r, h] (foot of the decision-tree card) · RCA_F (the desk) · RCA_AT [c, r, h] (foot of the RCA card) · BOARD_F (the plinth) · BOARD_AT [c, r, h] (foot of the chain board)
 *             the three pinned cards are wider than the stations that frame them together: use `console` / `rca` stations, or a `scale` on each, when two share a step
 *     line:   STRIP_R (belt row) · STATION_F: Record<FactoryStation, Footprint> (dock, line = the three bays' bounding box, tower, counter) · DOCK_F · BAY_F {bronze, silver, gold} · TOWER_F · COUNTER_F ·
 *             SCREEN_F (report screen) · BELL_AT · METER_AT · stationAt(station) -> [c, r]
 *     bench:  BENCH_F (the workbench) · BENCH_TOP (surface height) · benchAt(frac) -> c along the bench (0 = west end) · padAt(k) (task pads, k 0–7) · SPILL_AT [c, r] · DESK_F (the driver's desk) ·
 *             MANAGER_AT [c, r] (the manager bot behind it) · paperAt(k) -> [c, r, h] (k 0–23: paper piles on the desk)
 *     queue:  SLOT_F(i) / SLOT_AT(i) [c, r] / SLOT_BELL(i) / SLOT_BEACON(i) / SLOT_PLATE(i) (i 0–3) · REPLAY_F (the replay floor)
 *   Lanes for `Mover` (from "../spark-floor", re-exported by parts.tsx; draw tokens at c = 0, r = 0): taskToBench(k) (a task pad → the bench) · taskToDesk(k) (a task pad → the foreman's desk: results
 *     piling up) · benchToFloor() (the bench's overflow → the spill puddle) · slotToConsole(i) / consoleToSlot(i) · stationLane(from, to) (belt row along the strip)
 */

export type ZoneId = "lot" | "wall" | "bay" | "line" | "bench" | "queue";
export type LanePath = ReadonlyArray<WorldPoint>;

export const ZONES: Record<ZoneId, Footprint> = {
  lot: { c0: -2, c1: 64, r0: 0, r1: 52, h: 0 },
  wall: { c0: 0, c1: 30, r0: 2, r1: 18, h: 0 },
  bay: { c0: 32, c1: 62, r0: 2, r1: 18, h: 0 },
  line: { c0: 0, c1: 44, r0: 20, r1: 30, h: 0 },
  bench: { c0: 0, c1: 30, r0: 32, r1: 50, h: 0 },
  queue: { c0: 32, c1: 62, r0: 32, r1: 50, h: 0 },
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

/* ── Sites: the monitor wall and the model floor ─────────────────────────────────────────── */

export const STAGE_IDS = [15, 16, 17, 18] as const;
export type StageId = (typeof STAGE_IDS)[number];
/** Pallet scale on a task pad of the model floor (pads are 1.1 tiles apart). */
export const STAGE_PAD = 0.45;
const PITCH = 1.1;
const STAGE_COLS: Record<StageId, number> = { 15: 1, 16: 2, 17: 8, 18: 1 };
const STAGE_TASKS: Record<StageId, number> = { 15: 1, 16: 4, 17: 32, 18: 1 };
const STAGE_C0: Record<StageId, number> = { 15: 4, 16: 7.4, 17: 11.4, 18: 21.8 };
const STAGE_R0 = 10.2;

/** The painted floor of a stage on the model floor (S15 customers scan · S16 orders scan · S17 sort and join · S18 final aggregate). */
export function stageF(id: StageId): Footprint {
  const cols = STAGE_COLS[id];
  const rows = Math.ceil(STAGE_TASKS[id] / cols);
  const c0 = STAGE_C0[id];
  return { c0, c1: c0 + Math.max(2.6, cols * PITCH + 0.6), r0: STAGE_R0, r1: STAGE_R0 + Math.max(2.6, rows * PITCH + 0.6), h: 0 };
}

/** Centre of task pad i of a stage (row-major; i = 0 is the north-west pad). */
export function taskAt(id: StageId, i: number): [number, number] {
  const f = stageF(id);
  const cols = STAGE_COLS[id];
  const rows = Math.ceil(STAGE_TASKS[id] / cols);
  const w = cols * PITCH;
  const d = rows * PITCH;
  const c0 = (f.c0 + f.c1) / 2 - w / 2;
  const r0 = (f.r0 + f.r1) / 2 - d / 2;
  return [c0 + (i % cols) * PITCH + PITCH / 2, r0 + Math.floor(i / cols) * PITCH + PITCH / 2];
}

export const MONITOR_F: Footprint = box("wall", 6.3, 8.7, 2.7, 4.3, 0.9);
/** The foot of the screen-aligned monitor (a `MonitorWall`/`SparkUiScreen` stands here): [c, r, h]. */
export const MONITOR_AT: readonly [number, number, number] = [7.5, 3.5, 0.9];

/* ── Sites: the repair bay ─────────────────────────────────────────────────────────────────── */

export const CONSOLE_F: Footprint = box("bay", 5.6, 10.4, 7.6, 9.6, 0.8);
export const CONSOLE_AT: readonly [number, number, number] = [at("bay", 8, 8.6)[0], at("bay", 8, 8.6)[1], 0.8];
export const RCA_F: Footprint = box("bay", 20.6, 25.4, 7.6, 9.6, 0.8);
export const RCA_AT: readonly [number, number, number] = [at("bay", 23, 8.6)[0], at("bay", 23, 8.6)[1], 0.8];
/** The foot of the chain board (a screen-aligned board on the bay's back wall). */
export const BOARD_F: Footprint = box("bay", 14.4, 16.6, 4.4, 5.6, 0.9);
export const BOARD_AT: readonly [number, number, number] = [at("bay", 15.5, 5)[0], at("bay", 15.5, 5)[1], 0.9];

/* ── Sites: the factory strip ──────────────────────────────────────────────────────────────── */

export const STRIP_R = 25;
export const DOCK_F: Footprint = { c0: 2, c1: 8, r0: 22.6, r1: 27.4, h: 1 };
export const BAY_F = {
  bronze: { c0: 11, c1: 15, r0: 23, r1: 27, h: 0.5 },
  silver: { c0: 17, c1: 21, r0: 23, r1: 27, h: 0.5 },
  gold: { c0: 23, c1: 27, r0: 23, r1: 27, h: 0.5 },
} as const satisfies Record<string, Footprint>;
export const TOWER_F: Footprint = { c0: 30, c1: 32.4, r0: 23.8, r1: 26.2, h: 3 };
export const COUNTER_F: Footprint = { c0: 35, c1: 39.5, r0: 22.8, r1: 27.2, h: 1.3 };
export const SCREEN_F: Footprint = { c0: 40.6, c1: 42.2, r0: 23.4, r1: 26.6, h: 1.4 };
export const BELL_AT: readonly [number, number, number] = [31.2, 23.3, 3];
export const METER_AT: readonly [number, number, number] = [33.3, 24.6, 0];
export const STATION_F: Record<FactoryStation, Footprint> = {
  dock: DOCK_F,
  line: { c0: BAY_F.bronze.c0, c1: BAY_F.gold.c1, r0: 23, r1: 27, h: 0.5 },
  tower: TOWER_F,
  counter: { c0: COUNTER_F.c0, c1: SCREEN_F.c1, r0: 22.8, r1: 27.2, h: 1.3 },
};
export const stationAt = (s: FactoryStation): [number, number] => [(STATION_F[s].c0 + STATION_F[s].c1) / 2, (STATION_F[s].r0 + STATION_F[s].r1) / 2];

/* ── Sites: the bench ──────────────────────────────────────────────────────────────────────── */

export const BENCH_F: Footprint = box("bench", 3, 17, 4, 7.5, 1);
export const BENCH_TOP = BENCH_F.h;
/** c at fraction `frac` (0–1) along the bench from its west end: the sliding divider and the fill levels use it. */
export const benchAt = (frac: number): number => BENCH_F.c0 + 0.3 + (BENCH_F.c1 - BENCH_F.c0 - 0.6) * Math.min(1, Math.max(0, frac));
/** Task pad k (0–7) in front of the bench: pallets of the running tasks stand here. */
export const padAt = (k: number): [number, number] => [BENCH_F.c0 + 1.3 + k * 1.7, BENCH_F.r1 + 2.2];
export const SPILL_AT: readonly [number, number] = [BENCH_F.c0 + 7, BENCH_F.r1 + 4.6];
export const DESK_F: Footprint = box("bench", 20, 27, 5, 8.6, 0.8);
export const MANAGER_AT: readonly [number, number] = [DESK_F.c0 + 3.5, DESK_F.r0 - 0.8];
/** Paper pile k (0–23) on the foreman's desk: 6 across, 4 deep; piles grow as the lesson adds them. */
export const paperAt = (k: number): [number, number, number] => [DESK_F.c0 + 0.7 + (k % 6) * 1.0, DESK_F.r0 + 0.6 + Math.floor(k / 6) * 0.78, DESK_F.h];

/* ── Sites: the queue ──────────────────────────────────────────────────────────────────────── */

const SLOT_W = 6.4;
export const SLOT_F = (i: number): Footprint => ({ c0: ZONES.queue.c0 + 0.9 + i * 7.2, c1: ZONES.queue.c0 + 0.9 + i * 7.2 + SLOT_W, r0: ZONES.queue.r0 + 3, r1: ZONES.queue.r0 + 9.4, h: 0 });
export const SLOT_AT = (i: number): [number, number] => [(SLOT_F(i).c0 + SLOT_F(i).c1) / 2, (SLOT_F(i).r0 + SLOT_F(i).r1) / 2];
/** The slot's alarm bell, beacon post and name plate. */
export const SLOT_BELL = (i: number): [number, number, number] => [SLOT_F(i).c0 + 1, SLOT_F(i).r0 + 1.1, 0];
export const SLOT_BEACON = (i: number): [number, number, number] => [SLOT_AT(i)[0], SLOT_F(i).r0 + 1.5, 1.5];
export const SLOT_PLATE = (i: number): [number, number, number] => [SLOT_AT(i)[0], SLOT_F(i).r1 + 0.2, 0];
export const REPLAY_F: Footprint = box("queue", 1, 29, 11.5, 17, 0);

/* ── Camera stations (the Inspect drawer covers the bottom 40%: use `inspectOf`) ─────────── */

const CX = 487;
const CY = 438;
const CY_RAISED = 290;

interface View {
  f: Footprint;
  /** How far content rises above the area's back corner, in world px (tall parts). */
  up: number;
  /** A pinned (screen-sized) card standing at world (c, r, h) and rising `px` screen px: the scale leaves room for it above its foot. */
  pin?: { c: number; r: number; h: number; px: number };
}

const VIEWS = {
  repair: { f: ZONES.lot, up: 140 },
  wall: { f: { c0: 3, c1: 25, r0: 2, r1: 17, h: 0 }, up: 60, pin: { c: 7.5, r: 3.5, h: 0.9, px: 440 } },
  stages: { f: { c0: 3, c1: 25, r0: 9.5, r1: 17, h: 0 }, up: 100 },
  bay: { f: ZONES.bay, up: 120, pin: { c: 55, r: 10.6, h: 0.8, px: 360 } },
  console: { f: { c0: 34, c1: 46, r0: 5, r1: 13, h: 0 }, up: 60, pin: { c: 40, r: 10.6, h: 0.8, px: 340 } },
  rca: { f: { c0: 49, c1: 61, r0: 5, r1: 13, h: 0 }, up: 60, pin: { c: 55, r: 10.6, h: 0.8, px: 360 } },
  line: { f: ZONES.line, up: 130 },
  dock: { f: { c0: 0, c1: 16, r0: 21, r1: 29, h: 0 }, up: 120 },
  tower: { f: { c0: 26, c1: 44, r0: 21, r1: 29, h: 0 }, up: 150 },
  counter: { f: { c0: 33, c1: 44, r0: 21, r1: 29, h: 0 }, up: 130 },
  bench: { f: { c0: 1, c1: 30, r0: 33, r1: 47, h: 0 }, up: 190 },
  workbench: { f: { c0: 1, c1: 19, r0: 34, r1: 46, h: 0 }, up: 170 },
  desk: { f: { c0: 17, c1: 30, r0: 34, r1: 46, h: 0 }, up: 150 },
  queue: { f: { c0: 32, c1: 62, r0: 33, r1: 47, h: 0 }, up: 190 },
} satisfies Record<string, View>;

export type StationId = keyof typeof VIEWS;

/** Fit a view into the frame: the scale that keeps its whole content inside `usableH` frame px (and the frame's width), centred on its content. A pinned card may use the frame's margins (+90 px at rest). */
function fit({ f, up, pin }: View, usableH: number, cy: number): Station {
  const left = (f.c0 - f.r1) * 32 - 24;
  const right = (f.c1 - f.r0) * 32 + 24;
  let top = (f.c0 + f.r0) * 16 - up;
  const bottom = (f.c1 + f.r1) * 16 + 30;
  let s = Math.min(1.05, 840 / (right - left), usableH / (bottom - top));
  if (pin) {
    const room = usableH > 400 ? usableH + 90 : usableH;
    const foot = (pin.c + pin.r) * 16 - pin.h * 32;
    s = Math.min(s, Math.max(0.2, (room - pin.px) / (bottom - foot)));
    top = Math.min(top, foot - pin.px / s);
  }
  s = Math.floor(s * 100) / 100;
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  return { fc: (x / 32 + y / 16) / 2, fr: (y / 16 - x / 32) / 2, s, cx: CX, cy };
}

/** A station that frames any footprint (`up` = how far content rises above its back corner; `usableH` = 600 at rest, 350 when raised for the drawer). */
export const viewOf = (f: Footprint, up = 110, usableH = 600): Station => fit({ f, up }, usableH, usableH > 400 ? CY : CY_RAISED);

const entries = Object.entries(VIEWS) as Array<[StationId, View]>;

/**
 * Camera stations (cx 487, cy 438): each frames one area with all its content inside the scene.
 *   repair (the whole lot, tiny) · wall (the monitor wall and the model floor: the Spark UI replica reads here) · stages (the model floor close) · bay · console (the decision tree) · rca (the RCA desk)
 *   · line (the factory strip) · dock | tower | counter (one station of the strip, close) · bench (the memory floor) · workbench · desk (the foreman's desk) · queue (the four alert slots)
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

/** A station on one stage of the model floor (a stage was clicked in the Spark UI: zoom to it). */
export const stageStation = (id: StageId, usableH = 600): Station => viewOf(stageF(id), 100, usableH);
/** A station on one task pad of a stage. */
export function taskStation(id: StageId, i: number, usableH = 600): Station {
  const [c, r] = taskAt(id, i);
  return viewOf({ c0: c - 1.6, c1: c + 1.6, r0: r - 1.6, r1: r + 1.6, h: 0 }, 90, usableH);
}
/** A station on alert slot i (0–3). */
export const slotStation = (i: number, usableH = 600): Station => viewOf({ ...SLOT_F(i), r1: SLOT_F(i).r1 + 1.5 }, 140, usableH);

/* ── Lanes for Mover ──────────────────────────────────────────────────────────────────────── */

const lane = (...pts: WorldPoint[]): LanePath => pts;
const FLOOR_Z = 0.05;

/** A task pad in front of the bench (k 0–7) up onto the bench top. */
export const taskToBench = (k: number): LanePath => lane([padAt(k)[0], padAt(k)[1], FLOOR_Z], [padAt(k)[0], BENCH_F.r1 + 0.4, FLOOR_Z], [padAt(k)[0], BENCH_F.r1 - 0.8, BENCH_TOP + 0.05]);
/** A task pad to the foreman's desk (results piling up on the driver). */
export const taskToDesk = (k: number): LanePath => lane([padAt(k)[0], padAt(k)[1], FLOOR_Z], [DESK_F.c0 - 1, padAt(k)[1], FLOOR_Z], [DESK_F.c0 - 1, DESK_F.r1 + 0.5, FLOOR_Z], [DESK_F.c0 + 1.5, DESK_F.r1 - 0.8, DESK_F.h + 0.05]);
/** The bench's overflow (its front edge) to the spill puddle on the floor. */
export const benchToFloor = (c: number = benchAt(0.7)): LanePath => lane([c, BENCH_F.r1 - 0.4, BENCH_TOP + 0.05], [c, BENCH_F.r1 + 0.5, FLOOR_Z], [SPILL_AT[0], SPILL_AT[1], FLOOR_Z]);
/** From alert slot i to the incident console, and back (the fix leaves the console for the slot). */
export const slotToConsole = (i: number): LanePath => lane([SLOT_AT(i)[0], SLOT_F(i).r0 - 0.4, FLOOR_Z], [SLOT_AT(i)[0], ZONES.bay.r1 + 0.5, FLOOR_Z], [CONSOLE_AT[0], CONSOLE_F.r1 + 0.4, FLOOR_Z]);
export const consoleToSlot = (i: number): LanePath => [...slotToConsole(i)].reverse();
/** Along the factory strip's belt row from one station to another. */
export const stationLane = (from: FactoryStation, to: FactoryStation): LanePath => lane([stationAt(from)[0], STRIP_R + 2.4, FLOOR_Z], [stationAt(to)[0], STRIP_R + 2.4, FLOOR_Z]);
