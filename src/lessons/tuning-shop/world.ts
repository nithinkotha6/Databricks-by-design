import { project, type Footprint, type Point, type Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";

/*
 * The shared Tuning Shop of Track 11: ONE lot of 64 × 54 tiles (`c` runs east = down-right on screen, `r` runs south = down-left). Seven zones that never
 * overlap (names are at most 11 characters):
 *
 *   yard   (c 0–18,  r 2–16)   the landing yard: a pile of tiny envelopes, the reader forklift (a reader bot), the latency meter spot
 *   press  (c 20–38, r 2–16)   the compaction press: in lane (west) → press → out lane (east) with the full crates, the Delta ledger, the maintenance bot
 *   wall   (c 0–18,  r 18–34)  the file wall: a standing board of 100 file labels (screen-aligned, readable at the `wall` station) on a plinth
 *   layout (c 20–60, r 18–34)  three bays side by side: partition rooms (rooms), Z-path (z), shelving rack (rack)
 *   dock   (c 0–38,  r 36–54)  the overloaded dock: 200 pallets in a 20 × 10 grid (the stage line S3), the towering skewed pallet, the salt splitter and the fix lanes
 *   screen (c 40–58, r 36–50)  the control screen (Spark UI / query profile) on a wall, with a table in front for in-world cards
 *
 * API (pure; `bases.tsx` draws it, `parts.tsx` has the objects)
 *   ZoneId "lot" | "yard" | "press" | "wall" | "layout" | "dock" | "screen"; ZONES: Record<ZoneId, Footprint> (h = 0)
 *   at(zone, u, v, h?) -> [c, r, h] from zone-local (u east, v south); box(zone, u0, u1, v0, v1, h) -> Footprint; zoneCenter(zone) -> [c, r]
 *   STATIONS (cx 487, cy 438): shop | yard | press | yardPress | wall | layout | rooms | z | rack | dock | dockTower | screen | dockScreen
 *     inspectOf(station) raises a station into the top 60% (for steps that open the Inspect drawer: the Inspect drawer covers the bottom 40%)
 *     viewOf(footprint, up?, usableH?) fits any footprint · frameAt(station, c, r, h?) -> frame [x, y] (plates, callouts, leaders)
 *   SITES (world tiles)
 *     yard:   SWARM_F (where the envelopes lie) · READER_AT [c, r] · METER_AT [c, r, h] · YARD_OUT [c, r] (belt c where envelopes leave)
 *     press:  IN_LANE / OUT_LANE {c0, c1, r} · PRESS_AT [c, r] · PRESS_F · OUT_F (crates land here) · LEDGER_F · pageAt(i) · BOT_AT [c, r] · SCRAP_AT [c, r]
 *     wall:   WALL_F (the pedestal the board stands on) · WALL_AT [c, r, h] (centre of the screen-aligned board's foot) · COUNTER_AT
 *     layout: BAYS {rooms, z, rack}: Footprint (each 12 × 13) · roomCell(i, cols?) -> room footprints of the rooms bay · BAY_LABEL(bay) -> [c, r] of its sign
 *     dock:   STAGE_F (the S3 line segment around the 200 pallets) · palletAt(i) -> [c, r] (i 0–199, 20 × 10) · TOWER_AT [c, r] · SPLITTER_AT [c, r] · pieceAt(k, n)
 *             SIDE_TRAY_AT [c, r] (diverted rows) · SMALL_AT [c, r] (the small side) · EXEC_AT(i) (4 executor pads) · BAR_AT [c, r, h] (stage bar) · HIST_AT [c, r, h]
 *     screen: SCREEN_F (the wall) · CARD_AT [c, r, h]
 *   Lanes for `Mover` (from "../spark-floor"; draw tokens at c = 0, r = 0): yardToPress(from?) (yard → press inlet) · pressToOut(k?) (press → out lane crate slot k) ·
 *     towerToPiece(k, n) (the hot pallet's load → piece k of n) · towerToSide() (diverted rows → side tray) · smallToExec(i) (small side → executor pad i)
 */

export type ZoneId = "lot" | "yard" | "press" | "wall" | "layout" | "dock" | "screen";
export type LanePath = ReadonlyArray<WorldPoint>;

export const ZONES: Record<ZoneId, Footprint> = {
  lot: { c0: -4, c1: 60, r0: 0, r1: 54, h: 0 },
  yard: { c0: 0, c1: 18, r0: 2, r1: 16, h: 0 },
  press: { c0: 20, c1: 38, r0: 2, r1: 16, h: 0 },
  wall: { c0: 0, c1: 18, r0: 18, r1: 34, h: 0 },
  layout: { c0: 20, c1: 60, r0: 18, r1: 34, h: 0 },
  dock: { c0: 0, c1: 38, r0: 36, r1: 54, h: 0 },
  screen: { c0: 40, c1: 58, r0: 36, r1: 50, h: 0 },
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

const BAY_W = 12;
/** The three bays of the layout zone, side by side (each 12 × 13 tiles). */
export const BAYS = {
  rooms: { c0: 20.5, c1: 20.5 + BAY_W, r0: 19.5, r1: 32.5, h: 0 },
  z: { c0: 34, c1: 34 + BAY_W, r0: 19.5, r1: 32.5, h: 0 },
  rack: { c0: 47.5, c1: 47.5 + BAY_W, r0: 19.5, r1: 32.5, h: 0 },
} as const satisfies Record<string, Footprint>;
export type BayId = keyof typeof BAYS;

const VIEWS = {
  shop: { f: ZONES.lot, up: 120 },
  yard: { f: ZONES.yard, up: 110 },
  press: { f: ZONES.press, up: 120 },
  yardPress: { f: { c0: 0, c1: 38, r0: 2, r1: 16, h: 0 }, up: 120 },
  wall: { f: { c0: 2, c1: 16, r0: 22, r1: 30, h: 0 }, up: 230 },
  layout: { f: ZONES.layout, up: 130 },
  rooms: { f: BAYS.rooms, up: 100 },
  z: { f: BAYS.z, up: 100 },
  rack: { f: BAYS.rack, up: 130 },
  dock: { f: ZONES.dock, up: 150 },
  dockTower: { f: { c0: 14, c1: 38, r0: 36, r1: 52, h: 0 }, up: 170 },
  screen: { f: ZONES.screen, up: 140 },
  dockScreen: { f: { c0: 0, c1: 58, r0: 36, r1: 54, h: 0 }, up: 150 },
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
 *   shop (the whole lot, tiny) · yard · press · yardPress (yard + press along one row) · wall (the file wall, close: its labels read here) · layout (three bays)
 *   · rooms | z | rack (one bay, close) · dock (200 pallets and the tower) · dockTower (the tower, the splitter and the fix lanes) · screen · dockScreen (dock + screen)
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

/* ── The yard and the press ───────────────────────────────────────────────────────────────── */

/** Where the tiny envelopes lie (a low heap). */
export const SWARM_F: Footprint = box("yard", 1.5, 10.5, 2.5, 10, 0);
export const READER_AT: readonly [number, number] = [ZONES.yard.c0 + 13, ZONES.yard.r0 + 11.4];
/** Spot of the latency meter (an in-world gauge), east of the heap: [c, r, h]. */
export const METER_AT: readonly [number, number, number] = [ZONES.yard.c0 + 16.5, ZONES.yard.r0 + 5.5, 0];
/** Belt c where the envelopes leave the yard (the in lane starts here). */
export const YARD_OUT: readonly [number, number] = [ZONES.yard.c1 + 1, 8];

export const IN_LANE = { c0: 19, c1: 27.6, r: 8 } as const;
export const OUT_LANE = { c0: 31, c1: 32.6, r: 8 } as const;
export const PRESS_AT: readonly [number, number] = [29.3, 8];
export const PRESS_F: Footprint = { c0: PRESS_AT[0] - 1.1, c1: PRESS_AT[0] + 1.1, r0: PRESS_AT[1] - 0.7, r1: PRESS_AT[1] + 0.7, h: 1 };
/** Where the full crates land after the press. */
export const OUT_F: Footprint = box("press", 12.3, 17.7, 4.2, 8.2, 0);
export const LEDGER_F: Footprint = box("press", 1.2, 2.8, 10.8, 12.2, 0.7);
/** Page i of the ledger shelf (the OPTIMIZE commit's page and the ones before it). */
export const pageAt = (i: number): [number, number] => [LEDGER_F.c1 + 0.5 + i * 0.7, LEDGER_F.r0 + 0.1];
export const BOT_AT: readonly [number, number] = [ZONES.press.c0 + 7.5, ZONES.press.r0 + 11.5];
/** The scrap crew's spot (VACUUM hauls the removed files): east of the bot. */
export const SCRAP_AT: readonly [number, number] = [ZONES.press.c0 + 12, ZONES.press.r0 + 11.5];

/* ── The file wall ────────────────────────────────────────────────────────────────────────── */

/** The wall's pedestal; the board of 100 labels stands on it (screen-aligned) and is centred on WALL_AT. */
export const WALL_F: Footprint = box("wall", 8.4, 9.6, 8.4, 9.2, 0.35);
export const WALL_AT: readonly [number, number, number] = [(WALL_F.c0 + WALL_F.c1) / 2, (WALL_F.r0 + WALL_F.r1) / 2, WALL_F.h];
export const COUNTER_AT: readonly [number, number] = [WALL_AT[0], WALL_F.r1 + 1.5];

/* ── The layout bays ──────────────────────────────────────────────────────────────────────── */

/** Room footprints (1.6 × 1.6) of the rooms bay in a cols-wide grid (default 4 across); i = 0 is the north-west room. */
export const roomCell = (i: number, cols = 4): Footprint => {
  const b = BAYS.rooms;
  const col = i % cols;
  const row = Math.floor(i / cols);
  const w = (BAY_W - 1) / cols;
  return { c0: b.c0 + 0.5 + col * w + 0.1, c1: b.c0 + 0.5 + (col + 1) * w - 0.1, r0: b.r0 + 1.2 + row * 2.3, r1: b.r0 + 1.2 + row * 2.3 + 2.1, h: 0 };
};
/** Centre of the sign of a bay (its name plate stands on the bay's south edge). */
export const BAY_LABEL = (bay: BayId): [number, number] => [(BAYS[bay].c0 + BAYS[bay].c1) / 2, BAYS[bay].r1 + 0.4];

/* ── The dock ─────────────────────────────────────────────────────────────────────────────── */

const GRID_C0 = ZONES.dock.c0 + 2;
const GRID_R0 = ZONES.dock.r0 + 4;
export const GRID_COLS = 20;
export const GRID_PITCH = 0.62;
/** The stage: a painted segment around the 200 pallets. */
export const STAGE_F: Footprint = box("dock", 1, 15.2, 2.6, 11, 0);
/** Centre of pallet i (0–199): 20 across (c), 10 rows (r). */
export const palletAt = (i: number): [number, number] => [GRID_C0 + (i % GRID_COLS) * GRID_PITCH + 0.3, GRID_R0 + Math.floor(i / GRID_COLS) * GRID_PITCH + 0.3];
export const TOWER_AT: readonly [number, number] = [ZONES.dock.c0 + 19.5, ZONES.dock.r0 + 7];
export const SPLITTER_AT: readonly [number, number] = [ZONES.dock.c0 + 24, ZONES.dock.r0 + 7];
/** Piece k of n of a split hot pallet (AQE slices, salted sub-keys): a column east of the splitter, centred on the tower's row. */
export const pieceAt = (k: number, n: number): [number, number] => [ZONES.dock.c0 + 29, TOWER_AT[1] + (k - (n - 1) / 2) * Math.min(0.95, 6.8 / Math.max(1, n))];
export const SIDE_TRAY_AT: readonly [number, number] = [ZONES.dock.c0 + 19.5, ZONES.dock.r0 + 14.2];
export const SMALL_AT: readonly [number, number] = [ZONES.dock.c0 + 24, ZONES.dock.r0 + 14.2];
/** Executor pad i (0–3) of the broadcast fix, in a row south-east of the tower. */
export const EXEC_AT = (i: number): [number, number] => [ZONES.dock.c0 + 28 + i * 2.2, ZONES.dock.r0 + 14.2];
export const BAR_AT: readonly [number, number, number] = [ZONES.dock.c0 + 1, ZONES.dock.r0 + 1, 0.1];
export const HIST_AT: readonly [number, number, number] = [ZONES.dock.c0 + 34, ZONES.dock.r0 + 1.5, 0.1];

/* ── The control screen ───────────────────────────────────────────────────────────────────── */

export const SCREEN_F: Footprint = box("screen", 2, 16, 3, 3.5, 1.6);
/** In-world cards (query profile, Spark UI) stand on the table south of the wall: [c, r, h]. */
export const CARD_AT: readonly [number, number, number] = [ZONES.screen.c0 + 9, ZONES.screen.r0 + 5, 0];

/* ── Lanes for Mover ──────────────────────────────────────────────────────────────────────── */

const lane = (...pts: WorldPoint[]): LanePath => pts;
const BELT_Z = 0.1;

/** From a spot in the yard (default the heap's east edge) out through the yard exit and along the in lane to the press inlet. */
export const yardToPress = (from: readonly [number, number] = [SWARM_F.c1 - 1, 8]): LanePath => lane([from[0], from[1], BELT_Z], [IN_LANE.c0, IN_LANE.r, BELT_Z], [PRESS_F.c0 + 0.3, IN_LANE.r, BELT_Z]);
/** From the press outlet along the out lane to crate slot k (0–5) of the landing pad. */
export const pressToOut = (k = 0): LanePath => lane([PRESS_F.c1 - 0.2, OUT_LANE.r, BELT_Z], [OUT_F.c0 + 0.7 + (k % 3) * 1.3, OUT_LANE.r, BELT_Z], [OUT_F.c0 + 0.7 + (k % 3) * 1.3, OUT_F.r0 + 0.9 + Math.floor(k / 3) * 1.6, 0.05]);
/** The hot pallet's load to slice / sub-key k of n (through the splitter when salting). */
export const towerToPiece = (k: number, n: number): LanePath => {
  const [pc, pr] = pieceAt(k, n);
  return lane([TOWER_AT[0] + 0.7, TOWER_AT[1], 0.3], [SPLITTER_AT[0], SPLITTER_AT[1], 0.3], [pc - 0.8, pr, 0.05], [pc, pr, 0.05]);
};
/** The hot key's rows leave the stage by a bypass to the side tray (the split-off lane). */
export const towerToSide = (): LanePath => lane([TOWER_AT[0], TOWER_AT[1] + 0.8, 0.3], [TOWER_AT[0], SIDE_TRAY_AT[1] - 0.8, 0.05], [SIDE_TRAY_AT[0], SIDE_TRAY_AT[1], 0.05]);
/** A copy of the small side travels to executor pad i. */
export const smallToExec = (i: number): LanePath => {
  const [ec, er] = EXEC_AT(i);
  return lane([SMALL_AT[0] + 0.6, SMALL_AT[1], 0.05], [ec, er, 0.05]);
};
