import { project, type Footprint, type Point, type Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";
import type { TriggerKind } from "./estate";

/*
 * The shared Dispatch Tower lot (Track 10): ONE lot of 62 × 40 tiles (`c` runs east = down-right on screen, `r` runs south = down-left). The tower stands at the
 * west end with its dispatch board (the readable DAG hangs in front of it); the run timeline sits under the board; the three crew bays of 10.02 stand in a row
 * south of it; the four trigger sources are in the east wing; the alarm bell and the notification targets are east of the board. Zones never overlap and their
 * names are at most 11 characters:
 *
 *   board     (c 0–34,  r 1–13)   the dispatch tower (c 1.2–4.6) with the small dispatch board on its face, and the open floor where the DagBoard hangs (BOARD_AT)
 *   bell      (c 36–46, r 1–13)   the alarm bell on its post and four notification target stalls (email, team chat, pager, webhook)
 *   timeline  (c 6–34,  r 14–19)  the run timeline / matrix and the run strip (in-world UI: TIMELINE_AT, STRIP_AT)
 *   crews     (c 0–46,  r 21–35)  three crew bays side by side: 0 job-cluster bay (boot bar, lift-off), 1 serverless warm-pool bay, 2 all-purpose bay (shared with notebook users)
 *   triggers  (c 48–60, r 1–19)   clock tower, the landing-zone gate with its doorbell, the ledger lectern with its watcher, and the continuous loop-sign belt
 *
 * API (pure; `bases.tsx` draws it, `parts.tsx` has the objects)
 *   ZoneId "lot" | "board" | "bell" | "timeline" | "crews" | "triggers"; ZONES: Record<ZoneId, Footprint> (h = 0)
 *   at(zone, u, v, h?) -> [c, r, h] from zone-local (u east, v south); box(zone, u0, u1, v0, v1, h) -> Footprint; zoneCenter(zone) -> [c, r]
 *   STATIONS (cx 487, cy 438): lot | tower (tower + board + timeline) | board | timeline | bell | crews | bayJob | baySrv | bayAll | triggers | clock | gate | ledger | loop
 *     inspectOf(station) raises any station into the top 60% (for steps that open the Inspect drawer) · viewOf(footprint, up?, usableH?) fits any footprint ·
 *     frameAt(station, c, r, h?) -> frame [x, y] (for plates, callouts and leaders)
 *   SITES (world tiles)
 *     TOWER_F (tower building), TOWER_DOOR [c, r] · BOARD_AT [c, r, h] (anchor of the DagBoard billboard), BOARD_FACE (the small DispatchBoard's footprint on the tower face)
 *     TIMELINE_AT [c, r, h], STRIP_AT [c, r, h] (anchors of RunTimeline and RunStrip)
 *     BELL_AT [c, r, h] (the alarm bell), targetAt(i) -> [c, r] (notification stall i = 0 email · 1 team chat · 2 pager · 3 webhook)
 *     BAYS: bayOf(i) -> Footprint of crew bay i (i 0 job cluster · 1 serverless · 2 all-purpose), crewOf(i, workers) -> {outline, booth, stations[]} (Crew geometry inside the bay),
 *       bootBarAt(i) [c, r], meterAt(i) [c, r, h] (the DBU power meter), policyAt(i) [c, r] (policy plate at the bay entrance), poolSlots(i, n) -> Footprint[] (warm-pool pads),
 *       userSpot(i, k) -> [c, r] (a notebook user beside the all-purpose bay's booth)
 *     TRIGGER_AT: Record<TriggerKind, [c, r]> (home of each trigger source) · CLOCK_F (clock tower) · GATE_C, GATE_F (the landing-zone gate wall) · BELL_DOOR [c, r, h] (the
 *       doorbell on the gate lintel) · LECTERN_F (ledger lectern) · WATCHER_AT [c, r, h] · LOOP_BELT {c0, c1, r} and LOOP_SIGN_AT [c, r, h]
 *   Lanes for `Mover` (draw tokens at c = 0, r = 0; `Mover` is re-exported from "../spark-floor"):
 *     fireLane(kind) (a run token from a trigger source to the tower door) · crewLane(i) (tower door → bay i's booth: the run takes its crew) · ringLane(i) (the bell → target i) ·
 *     arrivalLane(k) (a file envelope from the south road to the gate) · beltLane(c0, c1) (along the continuous belt)
 */

export type ZoneId = "lot" | "board" | "bell" | "timeline" | "crews" | "triggers";
export type LanePath = ReadonlyArray<WorldPoint>;

export const ZONES: Record<ZoneId, Footprint> = {
  lot: { c0: -2, c1: 62, r0: 0, r1: 40, h: 0 },
  board: { c0: 0, c1: 34, r0: 1, r1: 13, h: 0 },
  bell: { c0: 36, c1: 46, r0: 1, r1: 13, h: 0 },
  timeline: { c0: 6, c1: 34, r0: 14, r1: 19, h: 0 },
  crews: { c0: 0, c1: 46, r0: 21, r1: 35, h: 0 },
  triggers: { c0: 48, c1: 60, r0: 1, r1: 19, h: 0 },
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

/* ── Sites ────────────────────────────────────────────────────────────────────────────────── */

export const TOWER_F: Footprint = { c0: 1.2, c1: 4.6, r0: 4, r1: 7.6, h: 5.2 };
export const TOWER_DOOR: readonly [number, number] = [2.9, 7.6];
/** The small dispatch board on the tower's south face. */
export const BOARD_FACE: Footprint = { c0: 1.6, c1: 4.2, r0: 7.6, r1: 7.75, h: 4.7 };
/** Where the readable DagBoard hangs: the foot of its two posts (`h` = the height of the board's lower edge). */
export const BOARD_AT: readonly [number, number, number] = [19, 8, 0.9];
export const TIMELINE_AT: readonly [number, number, number] = [20, 18.2, 0];
export const STRIP_AT: readonly [number, number, number] = [20, 15, 0];

export const BELL_AT: readonly [number, number, number] = [41, 4.5, 0];
const TARGET_SLOTS: readonly (readonly [number, number])[] = [
  [38.6, 8.4],
  [43.4, 8.4],
  [38.6, 11.4],
  [43.4, 11.4],
];
export const targetAt = (i: number): [number, number] => {
  const p = TARGET_SLOTS[((i % 4) + 4) % 4];
  return [p[0], p[1]];
};

/* ── The crew bays ────────────────────────────────────────────────────────────────────────── */

export const BAY_W = 14;
export const BAY_D = 12;

/** Crew bay i (0 job cluster · 1 serverless · 2 all-purpose): 14 × 12 tiles, side by side along c. */
export const bayOf = (i: number): Footprint => ({ c0: ZONES.crews.c0 + 1 + (i % 3) * 15, c1: ZONES.crews.c0 + 1 + (i % 3) * 15 + BAY_W, r0: ZONES.crews.r0 + 1, r1: ZONES.crews.r0 + 1 + BAY_D, h: 0 });

export interface CrewLayout {
  /** The dashed cluster-hall outline. */
  outline: Footprint;
  booth: Footprint;
  stations: Footprint[];
}

/** Where the booth and the workstations stand in bay i (the geometry `Crew` and `ClusterOutline` take): booth 2 × 2 × 2, workstations 2 × 2 × 0.75 in a grid of two columns. */
export function crewOf(i: number, workers = 4): CrewLayout {
  const f = bayOf(i);
  const booth: Footprint = { c0: f.c0 + 1.2, c1: f.c0 + 3.2, r0: f.r0 + 1.4, r1: f.r0 + 3.4, h: 2 };
  const stations = Array.from({ length: Math.max(0, Math.min(8, workers)) }, (_, k): Footprint => {
    const col = k % 2;
    const row = Math.floor(k / 2);
    return { c0: f.c0 + 5.2 + col * 3.6, c1: f.c0 + 7.2 + col * 3.6, r0: f.r0 + 0.9 + row * 2.9, r1: f.r0 + 2.9 + row * 2.9, h: 0.75 };
  });
  const rows = Math.max(1, Math.ceil(stations.length / 2));
  const outline: Footprint = { c0: f.c0 + 0.5, c1: f.c0 + 12.6, r0: f.r0 + 0.3, r1: f.r0 + 0.9 + rows * 2.9 + 0.6, h: 0 };
  return { outline, booth, stations };
}

/** Where the boot bar stands in front (south) of bay i. */
export const bootBarAt = (i: number): [number, number] => [bayOf(i).c0 + 7, bayOf(i).r0 + 9.4];
/** The DBU power meter on bay i (on its east front corner). */
export const meterAt = (i: number): [number, number, number] => [bayOf(i).c1 - 1.2, bayOf(i).r0 + 9.0, 0];
/** The policy plate at the entrance of bay i (west front corner). */
export const policyAt = (i: number): [number, number] => [bayOf(i).c0 + 1.2, bayOf(i).r0 + 9.6];
/** Warm-pool pads of the serverless bay: `n` standby workstation outlines in two columns. */
export const poolSlots = (i: number, n = 4): Footprint[] =>
  Array.from({ length: n }, (_, k): Footprint => {
    const f = bayOf(i);
    return { c0: f.c0 + 5.2 + (k % 2) * 3.6, c1: f.c0 + 7.2 + (k % 2) * 3.6, r0: f.r0 + 0.9 + Math.floor(k / 2) * 2.9, r1: f.r0 + 2.9 + Math.floor(k / 2) * 2.9, h: 0.75 };
  });
/** A notebook user's spot beside the booth of bay i (k = 0 to 3). */
export const userSpot = (i: number, k: number): [number, number] => [bayOf(i).c0 + 1.2 + (k % 2) * 1.5, bayOf(i).r0 + 5.2 + Math.floor(k / 2) * 1.5];

/* ── The triggers ─────────────────────────────────────────────────────────────────────────── */

export const CLOCK_F: Footprint = { c0: 49.9, c1: 51.9, r0: 3.9, r1: 5.9, h: 4.4 };
/** The landing-zone gate: a wall across c = 55.4 with a door gap at r 5 to 7, the doorbell on its lintel. */
export const GATE_C = 55.4;
export const GATE_F: Footprint = { c0: GATE_C - 0.15, c1: GATE_C + 0.15, r0: 2.2, r1: 9.6, h: 2.2 };
export const BELL_DOOR: readonly [number, number, number] = [GATE_C, 6, 2.2];
export const LECTERN_F: Footprint = { c0: 49.6, c1: 52.0, r0: 10.6, r1: 12.2, h: 1.0 };
export const WATCHER_AT: readonly [number, number, number] = [50.8, 11.4, 1.0];
export const LOOP_BELT = { c0: 49, c1: 59.5, r: 16 } as const;
export const LOOP_SIGN_AT: readonly [number, number, number] = [54.2, 16, 2.4];

export const TRIGGER_AT: Record<TriggerKind, readonly [number, number]> = {
  scheduled: [50.9, 5],
  "file-arrival": [GATE_C, 6],
  "table-update": [50.8, 11.4],
  continuous: [54.2, 16],
};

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
  lot: { f: ZONES.lot, up: 130 },
  tower: { f: { c0: 0, c1: 34, r0: 1, r1: 19, h: 0 }, up: 210 },
  board: { f: ZONES.board, up: 210 },
  timeline: { f: { c0: 6, c1: 34, r0: 8, r1: 19, h: 0 }, up: 150 },
  bell: { f: ZONES.bell, up: 130 },
  crews: { f: ZONES.crews, up: 110 },
  bayJob: { f: bayOf(0), up: 110 },
  baySrv: { f: bayOf(1), up: 110 },
  bayAll: { f: bayOf(2), up: 110 },
  triggers: { f: ZONES.triggers, up: 140 },
  clock: { f: { c0: 48, c1: 54, r0: 1, r1: 8, h: 0 }, up: 150 },
  gate: { f: { c0: 52, c1: 60, r0: 1, r1: 11, h: 0 }, up: 120 },
  ledger: { f: { c0: 48, c1: 54, r0: 9, r1: 14, h: 0 }, up: 100 },
  loop: { f: { c0: 48, c1: 60, r0: 13, r1: 19, h: 0 }, up: 110 },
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
 *   lot (whole lot, tiny) · tower (tower + board + timeline) · board · timeline · bell · crews (three bays) · bayJob · baySrv · bayAll · triggers (east wing)
 *   · clock · gate · ledger · loop (one trigger each)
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

const CORRIDOR_R = 13.6;
const CREW_R = 20.2;

/** A run token from trigger source `kind` to the tower door (west along the corridor south of the board). */
export const fireLane = (kind: TriggerKind): LanePath => {
  const [c, r] = TRIGGER_AT[kind];
  return [[c, r + 1.2, 0.1], [c, CORRIDOR_R, 0.1], [TOWER_DOOR[0], CORRIDOR_R, 0.1], [TOWER_DOOR[0], TOWER_DOOR[1] + 0.3, 0.1]];
};

/** From the tower door to the booth of crew bay i: the run takes its crew. */
export const crewLane = (i: number): LanePath => {
  const b = crewOf(i).booth;
  return [[TOWER_DOOR[0], TOWER_DOOR[1] + 0.3, 0.1], [TOWER_DOOR[0], CREW_R, 0.1], [(b.c0 + b.c1) / 2, CREW_R, 0.1], [(b.c0 + b.c1) / 2, b.r0 - 0.3, 0.1]];
};

/** From the alarm bell to notification target i. */
export const ringLane = (i: number): LanePath => {
  const [c, r] = targetAt(i);
  return [[BELL_AT[0], BELL_AT[1] + 0.8, 0.9], [c, r - 1.4, 0.9], [c, r - 0.3, 0.7]];
};

/** A file envelope from the south road to the landing-zone gate (k = 0 to 5 spreads the files along the road). */
export const arrivalLane = (k = 0): LanePath => [[GATE_C + 4 + k * 0.5, 14, 0.1], [GATE_C + 2.4, 6.4 + (k % 3) * 0.2, 0.1], [GATE_C + 0.3, 6, 0.3], [GATE_C - 2, 6, 0.1]];

/** Along the continuous belt from c0 to c1. */
export const beltLane = (c0: number = LOOP_BELT.c0, c1: number = LOOP_BELT.c1): LanePath => [[c0, LOOP_BELT.r, 0.1], [c1, LOOP_BELT.r, 0.1]];
