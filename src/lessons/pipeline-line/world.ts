import { project, type Footprint, type Point, type Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";

/*
 * The shared Self-Building Line lot of Track 09: ONE lot of 58 × 26 tiles (`c` runs east = down-right on screen, `r` runs south = down-left).
 * The line runs west → east along the belt row r 15: the Auto Loader dock feeds the bronze bay, a flow belt joins each bay to the next, and the
 * spec sheet on its lectern and the control panel stand behind (north of) the line. Named zones (they may overlap; they only frame stations):
 *
 *   spec   (c 0–12,  r 0–9)    the lectern with the spec sheet (north-west)
 *   dock   (c 0–10,  r 10–20)  the Auto Loader dock: a landing patch where files lie (c 0–5), the dock wall with ONE door (c 5–6.2, r 15), the intake belt
 *   line   (c 10–58, r 10–20)  bays: bronze (c 11–17), silver (c 27–33), gold (c 43–49) all r 12.5–17.5, joined by flow belts at r 15; the view frame
 *                              east of the gold bay (c 52–56). The bay's footprint is its Delta table; a streaming table's intake hopper stands at its
 *                              west end, a materialized view's display case wraps it
 *   panel  (c 22–52, r 0–10)   the control panel (c 30–38, r 2.5–4.5), the event-roll printer (c 40–41.4, r 3–4.4) and, above the line, the update
 *                              strip on a gantry (r 9.6, h 3.2 to 3.9, c 11–49)
 *   qc     (c 14–32, r 10–24)  the QC gate over the bronze → silver belt (c 22) and the quarantine cage south of it (c 22, r 20)
 *
 * API (pure; `bases.tsx` draws it, `parts.tsx` has the objects)
 *   ZoneId "lot" | "spec" | "dock" | "line" | "panel" | "qc"; ZONES: Record<ZoneId, Footprint> (h = 0)
 *   at(zone, u, v, h?) -> [c, r, h] from zone-local (u east, v south); box(zone, u0, u1, v0, v1, h) -> Footprint; zoneCenter(zone) -> [c, r]
 *   STATIONS (cx 487, cy 438): floor | lectern | dock | bronze | silver | gold | line | panel | qc
 *     inspectOf(station) raises any station into the top 60% (smaller, centred at y = 290: for steps that open the Inspect drawer)
 *     frameAt(station, c, r, h?) -> frame [x, y] (for plates, callouts and leaders)
 *   SITES (use them so every lesson puts things in the same place; all in WORLD tiles)
 *     BELT_R (15) · LECTERN (Footprint) · SPEC_AT [c, r, h] (the sheet's centre on the lectern) · DOCK_WALL_SEGMENTS · DOCK_DOOR_AT [c, r] · DOCK_C0/DOCK_C1
 *     · LANDING_PATCH (Footprint) · fileSlot(i) [c, r] (i 0–11: where a landing file lies) · INTAKE_BELT {c0, c1, r}
 *     · BAYS: Record<NodeId, Footprint> (bronze, silver, gold; r 12.5–17.5, h 0.8) · hopperAt(bay) [c, r] · FLOW_BELTS: [{c0, c1}] (bronze→silver, silver→gold)
 *     · VIEW_FRAME (Footprint) · SIBLING {bay, belt, hopper} (the failure scenario's independent flow: a small bay south of bronze, c 11–17, r 20.5–25)
 *     · NODE_AT (the graph overlay's anchors: files, files2, bronze, silver, gold, view, sibling) · NODE_TOP(id)
 *     · PANEL (Footprint) · PRINTER_AT [c, r, h] · STRIP {c0, c1, r, h0, h1} · QC_C (22) · QC_GATE_AT [c, r] · CAGE (Footprint) · CAGE_AT [c, r] · CHUTE_AT [c, r]
 *   Lanes for `Mover` (from "../spark-floor"; every path is a list of [c, r] or [c, r, h]):
 *     intakePath() dock door → the bronze hopper · flowPath(0|1) bay exit → the next bay's hopper (flow 0 passes the QC gate at QC_C) · qcPass() the stretch
 *     of flow 0 through the gate · dropPath() from the gate down into the chute (the row falls through) · divertPath() from the gate along the divert arm
 *     into the quarantine cage · filePath(i) a landing file onto the intake belt · rowIn(layer) a row dropped into a bay (layer bronze | silver | gold)
 */

export type ZoneId = "lot" | "spec" | "dock" | "line" | "panel" | "qc";
export type NodeId = "bronze" | "silver" | "gold";
export type LanePath = ReadonlyArray<WorldPoint>;

export const ZONES: Record<ZoneId, Footprint> = {
  lot: { c0: 0, c1: 58, r0: 0, r1: 26, h: 0 },
  spec: { c0: 0, c1: 12, r0: 0, r1: 9, h: 0 },
  dock: { c0: 0, c1: 10, r0: 10, r1: 20, h: 0 },
  line: { c0: 10, c1: 58, r0: 10, r1: 20, h: 0 },
  panel: { c0: 22, c1: 52, r0: 0, r1: 10, h: 0 },
  qc: { c0: 14, c1: 32, r0: 10, r1: 24, h: 0 },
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
  floor: { f: ZONES.lot, up: 130 },
  lectern: { f: { c0: 0, c1: 12, r0: 0, r1: 10, h: 0 }, up: 90 },
  dock: { f: { c0: 0, c1: 20, r0: 9, r1: 21, h: 0 }, up: 90 },
  bronze: { f: { c0: 8, c1: 20, r0: 10, r1: 21, h: 0 }, up: 90 },
  silver: { f: { c0: 24, c1: 36, r0: 10, r1: 21, h: 0 }, up: 90 },
  gold: { f: { c0: 40, c1: 58, r0: 10, r1: 21, h: 0 }, up: 110 },
  line: { f: { c0: 4, c1: 58, r0: 8, r1: 26, h: 0 }, up: 130 },
  panel: { f: { c0: 22, c1: 52, r0: 0, r1: 11, h: 0 }, up: 100 },
  qc: { f: { c0: 14, c1: 32, r0: 10, r1: 24, h: 0 }, up: 110 },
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
 *   floor (the whole lot, tiny) · lectern (the spec sheet) · dock (Auto Loader dock and the bronze bay) · bronze · silver · gold (with the view frame)
 *   · line (the three bays, belts, strip) · panel (control panel, event roll, update strip) · qc (the gate, the belt and the cage)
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

/* ── Spec ─────────────────────────────────────────────────────────────────────────────────── */

/** The belt row every flow runs along. */
export const BELT_R = 15;

/** The lectern (a slanted desk 1.6 × 1.2 t) and the centre of the spec sheet on it. */
export const LECTERN: Footprint = { c0: 3, c1: 5, r0: 3, r1: 4.4, h: 1.0 };
export const SPEC_AT: readonly [number, number, number] = [4, 3.7, 1.0];

/* ── Dock ─────────────────────────────────────────────────────────────────────────────────── */

export const DOCK_C0 = 5;
export const DOCK_C1 = 6.2;
/** The dock wall's solid pieces (north and south of the single door gap r 13.85–16.15, which sits on the belt row). */
export const DOCK_WALL_SEGMENTS: readonly Footprint[] = [
  { c0: DOCK_C0, c1: DOCK_C1, r0: 11, r1: BELT_R - 1.15, h: 2.2 },
  { c0: DOCK_C0, c1: DOCK_C1, r0: BELT_R + 1.15, r1: 19, h: 2.2 },
];
export const DOCK_DOOR_AT: readonly [number, number] = [DOCK_C0, BELT_R];
export const LANDING_PATCH: Footprint = { c0: 0.2, c1: DOCK_C0, r0: 11, r1: 19, h: 0 };
/** Where landing file i (0–11) lies: three columns of four on the patch (one tile apart). */
export const fileSlot = (i: number): [number, number] => [1.1 + (i % 3) * 1.2, 11.9 + Math.floor(i / 3) * 1.55 + (i >= 6 ? 0.5 : 0)];
/** The intake belt from the dock door to the bronze bay's hopper. */
export const INTAKE_BELT = { c0: DOCK_C1, c1: 11, r: BELT_R } as const;

/* ── Bays and belts ───────────────────────────────────────────────────────────────────────── */

const bay = (c0: number): Footprint => ({ c0, c1: c0 + 6, r0: 12.5, r1: 17.5, h: 0.5 });
export const BAYS: Record<NodeId, Footprint> = { bronze: bay(11), silver: bay(27), gold: bay(43) };
/** The two flow belts: bronze → silver and silver → gold (the first carries the QC gate). */
export const FLOW_BELTS: readonly { c0: number; c1: number }[] = [
  { c0: BAYS.bronze.c1, c1: BAYS.silver.c0 },
  { c0: BAYS.silver.c1, c1: BAYS.gold.c0 },
];
/** Where a streaming table's intake hopper stands: the bay's west end, on the belt row. */
export const hopperAt = (id: NodeId): [number, number] => [BAYS[id].c0 + 0.85, BELT_R];
/** The view frame (a dashed glass frame east of the gold bay); it holds no data. */
export const VIEW_FRAME: Footprint = { c0: 52, c1: 56, r0: 13, r1: 17, h: 1.2 };

/** The independent second flow of the failure scenario (09.01 step 6): a small bay south of the bronze bay, fed by its own belt from a second source. */
export const SIBLING = {
  bay: { c0: 11, c1: 17, r0: 20.5, r1: 25, h: 0.5 } as Footprint,
  belt: { c0: 4, c1: 11, r: 22.75 },
  hopper: [11.85, 22.75] as readonly [number, number],
} as const;

/** Anchors of the graph overlay: the files sources, the three bays, the view and the sibling bay (c, r, h at the top of the object). */
export const NODE_AT: Record<NodeId | "files" | "files2" | "view" | "sibling", readonly [number, number, number]> = {
  files2: [2.6, SIBLING.belt.r, 1.6],
  sibling: [14, 21.0, 1.6],
  files: [2.6, BELT_R, 1.6],
  bronze: [(BAYS.bronze.c0 + BAYS.bronze.c1) / 2, 12.9, 1.6],
  silver: [(BAYS.silver.c0 + BAYS.silver.c1) / 2, 12.9, 1.6],
  gold: [(BAYS.gold.c0 + BAYS.gold.c1) / 2, 12.9, 2.4],
  view: [(VIEW_FRAME.c0 + VIEW_FRAME.c1) / 2, 13.2, 2.4],
};
export const NODE_TOP = (id: keyof typeof NODE_AT): [number, number, number] => [...NODE_AT[id]];

/* ── Panel ────────────────────────────────────────────────────────────────────────────────── */

export const PANEL: Footprint = { c0: 30, c1: 38, r0: 2.5, r1: 4.5, h: 1.4 };
export const PRINTER_AT: readonly [number, number, number] = [40.7, 3.7, 0];
/** The update strip's gantry: it spans c 11–49 over the line at r 9.6, from h0 to h1. */
export const STRIP = { c0: 11, c1: 49, r: 9.6, h0: 3.2, h1: 3.9 } as const;

/* ── QC ───────────────────────────────────────────────────────────────────────────────────── */

/** The QC gate stands over the bronze → silver belt, mid-belt. */
export const QC_C = (FLOW_BELTS[0].c0 + FLOW_BELTS[0].c1) / 2;
export const QC_GATE_AT: readonly [number, number] = [QC_C, BELT_R];
/** The quarantine cage south of the belt, fed by the divert arm; the chute under the gate drops dropped rows to the floor. */
export const CAGE: Footprint = { c0: QC_C - 1.3, c1: QC_C + 1.3, r0: 19.2, r1: 21.6, h: 1.0 };
export const CAGE_AT: readonly [number, number] = [QC_C, 20.4];
export const CHUTE_AT: readonly [number, number] = [QC_C + 0.9, 16.9];

/* ── Lanes for Mover ──────────────────────────────────────────────────────────────────────── */

/** The height a token or a row floats at on the belts. */
export const CARRY_H = 0.12;

/** Intake: from the dock door along the intake belt to the bronze hopper. */
export const intakePath = (): LanePath => [
  [DOCK_C0 - 0.4, BELT_R, CARRY_H],
  [DOCK_C1 + 0.2, BELT_R, CARRY_H],
  [...hopperAt("bronze"), 0.5],
];

/** A landing file onto the intake belt: from its slot to the dock door. */
export const filePath = (i: number): LanePath => {
  const [c, r] = fileSlot(i);
  return [[c, r, 0.1], [c, BELT_R, 0.1], [DOCK_C0 - 0.4, BELT_R, CARRY_H]];
};

/** Flow k (0 bronze → silver, 1 silver → gold): from the bay's east edge along the belt to the next bay's hopper. */
export const flowPath = (k: 0 | 1): LanePath => {
  const b = FLOW_BELTS[k];
  const next: NodeId = k === 0 ? "silver" : "gold";
  return [[b.c0 - 0.4, BELT_R, BAYS[k === 0 ? "bronze" : "silver"].h], [b.c0 + 0.2, BELT_R, CARRY_H], [b.c1 - 0.2, BELT_R, CARRY_H], [...hopperAt(next), 0.5]];
};

/** The stretch of flow 0 that passes through the QC gate. */
export const qcPass = (): LanePath => [[QC_C - 1.6, BELT_R, CARRY_H], [QC_C, BELT_R, CARRY_H], [QC_C + 1.6, BELT_R, CARRY_H]];

/** A dropped row falls through the gate into the chute. */
export const dropPath = (): LanePath => [[QC_C, BELT_R, CARRY_H], [CHUTE_AT[0], CHUTE_AT[1] - 0.6, CARRY_H], [CHUTE_AT[0], CHUTE_AT[1], 0]];

/** A diverted row rides the arm south into the quarantine cage. */
export const divertPath = (): LanePath => [[QC_C, BELT_R, CARRY_H], [QC_C, BELT_R + 1.6, CARRY_H], [CAGE_AT[0], CAGE.r0 + 0.5, CAGE.h]];

/** A row dropped into a bay (from the belt's end into the table). */
export const rowIn = (id: NodeId): LanePath => [[BAYS[id].c0 - 0.2, BELT_R, CARRY_H], [BAYS[id].c0 + 1.8, BELT_R, BAYS[id].h]];
