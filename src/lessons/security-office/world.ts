import { project, type Footprint, type Point, type Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";
import { CATALOGS, type CatalogName, type LineageNodeId, type WorkspaceId } from "./estate";

/*
 * The shared Security Office campus of Track 05: ONE lot of 64 × 32 tiles (`c` runs east = down-right on screen, `r` runs south =
 * down-left). Five zones in the order a request meets them (they never overlap; the aisles between them are 2 tiles):
 *
 *   directory (c 0–21,  r 0–14)  catalog buildings with schema floors (a terrace that steps down toward the viewer), the campus
 *                                 directory board, two satellite workspace offices, one dashed foreign building bridged to an off-campus database
 *   gate      (c 23–41, r 0–11)  security office (key-box on its east wall), badge desk, a corridor with three turnstile gates in a row
 *   yard      (c 23–41, r 13–27) storage yard: a managed lot, two external lots with padlock signs, volume lockers (south of the gate; lane u 10)
 *   bays      (c 0–21,  r 16–32) the employees bay with 8 rows and its exit (filter screen, two result-tray spots), a policy plate, the customers bay
 *                                 (column strips), and below them the bronze / silver / gold table bays + a view frame
 *   genealogy (c 43–64, r 0–16)  the lineage graph (table nodes with column strips, notebook / pipeline / job / dashboard cards, a dashed
 *                                 Power BI node), a records board and CCTV spots
 *
 * API (pure; `bases.tsx` draws it, `parts.tsx` has the objects)
 *   ZoneId "lot" | "directory" | "gate" | "yard" | "bays" | "genealogy"; ZONES: Record<ZoneId, Footprint> (h = 0)
 *   at(zone, u, v, h?) -> [c, r, h] from zone-local (u east, v south); box(zone, u0, u1, v0, v1, h) -> Footprint; zoneCenter(zone) -> [c, r]
 *   STATIONS (cx 487, cy 438): campus | directory | buildings | gate | gateYard (gate + yard) | yard | bays | genealogy | …
 *     inspectOf(station) raises any station into the top 60% (smaller, centred at y = 290: for steps that open the Inspect drawer)
 *     frameAt(station, c, r, h?) -> frame [x, y] (for plates, callouts and leaders)
 *   SITES: named footprints and points in WORLD tiles (use these so every lesson puts things in the same place):
 *     directory: BUILDINGS[catalog] (Footprint, h = floors * FLOOR_H), DIRECTORY_BOARD, OFFICES[workspace], DATABASE (off-campus), BRIDGE (building → database)
 *     gate: OFFICE, BADGE_DESK, KEY_BOX_AT [c, r, h], GATES[0..2] [c, r] (passage along c), COMPUTE (a free area for a cluster)
 *     yard: LOTS.managed | landing | legacy (Footprint), LOT_GATES.* [c, r] (the fence gap), LOCKERS ([c, r] centres of the landing lot's row), HOLDING (free)
 *     bays: BAYS.bronze | silver | gold | employees | customers (Footprint), VIEW_FRAME, FILTER_SCREEN [c, r0, r1] (c and the span), TRAYS.A | B [c, r],
 *           POLICY_AT [c, r], rowFootprint(i) (rows 0–7), columnFootprint(k) (a whole column), cellFootprint(i, k), EMPLOYEE_COLS (widths)
 *     genealogy: NODES[LineageNodeId] -> {f: Footprint, kind: "table" | "card"}, nodeThreadAt(id, side) [c, r], columnAt(id, index) [c, r] (a
 *           table node's column strip centre), RECORDS_BOARD, CCTV_SPOTS
 *   Building geometry (catalog buildings are terraces): FLOOR_H, FLOOR_STEP, ROOF_BACK, BUILDING_W, buildingDepth(floors), floorStrip(f, i, n)
 *     -> the visible strip (Footprint) of floor i (0 = bottom) of a building with n floors (rooms stand on it)
 *   Lanes for `Mover` (from "../spark-floor"; draw the token with parts' `UserPuck` / `QueryToken`):
 *     STOPS: Record<StopId, [c, r, h]> — "entrance" "desk" "gate1" "gate2" "gate3" "corner" "yardGate" "j1" "managed" "landing" "j2" "legacy"
 *     walkPath(from, to) -> the waypoints between two stops, either direction (the stops form a tree: the spine entrance → … → j2, with
 *     branches j1 → managed / landing and j2 → legacy); PUCK_H (the height a token floats at)
 *     rowPath(i, who) -> a row's way out of the employees bay, through the filter screen slot, to tray "A" | "B"
 *     Directory and genealogy have no lanes: use `at()` and straight `Mover` paths.
 */

export type ZoneId = "lot" | "directory" | "gate" | "yard" | "bays" | "genealogy";
export type LanePath = ReadonlyArray<WorldPoint>;

export const ZONES: Record<ZoneId, Footprint> = {
  lot: { c0: 0, c1: 64, r0: 0, r1: 32, h: 0 },
  directory: { c0: 0, c1: 21, r0: 0, r1: 14, h: 0 },
  gate: { c0: 23, c1: 41, r0: 0, r1: 11, h: 0 },
  yard: { c0: 23, c1: 41, r0: 13, r1: 27, h: 0 },
  bays: { c0: 0, c1: 21, r0: 16, r1: 32, h: 0 },
  genealogy: { c0: 43, c1: 64, r0: 0, r1: 16, h: 0 },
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

/** The area a station frames (a footprint) and how far content rises above its back corner, in world px (tall buildings, billboards, labels). */
const VIEWS = {
  campus: { f: ZONES.lot, up: 150 },
  directory: { f: ZONES.directory, up: 180 },
  buildings: { f: { c0: 0, c1: 20.4, r0: 0, r1: 7, h: 0 }, up: 165 },
  gate: { f: { c0: 23, c1: 35.5, r0: 0, r1: 10, h: 0 }, up: 115 },
  gateWide: { f: ZONES.gate, up: 115 },
  gateYard: { f: { c0: 23, c1: 41, r0: 0, r1: 27, h: 0 }, up: 115 },
  yard: { f: ZONES.yard, up: 80 },
  bays: { f: ZONES.bays, up: 60 },
  genealogy: { f: ZONES.genealogy, up: 110 },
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
 *   campus (the whole lot, tiny) · directory · buildings (the row of three catalog buildings, closer) · gate (office, desk, the three turnstiles)
 *   · gateWide (the whole gate zone) · gateYard (gate and yard together) · yard · bays · genealogy
 */
export const STATIONS = Object.fromEntries(entries.map(([id, v]) => [id, fit(v, 600, CY)])) as Record<StationId, Station>;

/** The same stations raised into the top 60% of the scene (centred at y = 290), for steps that open the Inspect drawer: `inspectOf(STATIONS.bays)`. */
const RAISED = Object.fromEntries(entries.map(([id, v]) => [id, fit(v, 350, CY_RAISED)])) as Record<StationId, Station>;

/** Raise a station into the top 60% (the Inspect drawer covers the bottom 40%). The kit's own stations return a station tuned to fit; any other gets smaller and centred at y = 290. */
export const inspectOf = (station: Station): Station => {
  const id = entries.find(([key]) => STATIONS[key] === station)?.[0];
  return id ? RAISED[id] : { ...station, s: station.s * 0.7, cy: CY_RAISED };
};

/** A world point (c, r, h) in frame coordinates at a station. */
export const frameAt = (station: Station, c: number, r: number, h = 0): Point => project(station, c, r, h);

/* ── Catalog buildings: terraces ──────────────────────────────────────────────────────────── */

/** One floor's height, the depth of the strip a floor shows in front of the floor above it, the roof behind the top strip, the width. */
export const FLOOR_H = 0.85;
export const FLOOR_STEP = 1.1;
export const ROOF_BACK = 1.0;
export const BUILDING_W = 4.4;
export const buildingDepth = (floors: number): number => floors * FLOOR_STEP + ROOF_BACK;

/** The visible strip of floor i (0 = bottom) of a building footprint `f` with `n` floors: the part not covered by the floor above. */
export const floorStrip = (f: Footprint, i: number, n: number): Footprint => {
  const r1 = f.r1 - i * FLOOR_STEP;
  const r0 = i === n - 1 ? f.r0 : r1 - FLOOR_STEP;
  return { c0: f.c0, c1: f.c1, r0, r1, h: (i + 1) * FLOOR_H };
};

const BUILDING_U: Record<CatalogName, number> = { contoso: 0.6, contoso_dev: 8.0, erp_sqlserver: 15.4 };
const floorsOfCatalog = (name: CatalogName): number => CATALOGS.find((c) => c.name === name)?.schemas.length ?? 1;

export const BUILDINGS: Record<CatalogName, Footprint> = {
  contoso: box("directory", BUILDING_U.contoso, BUILDING_U.contoso + BUILDING_W, 0.8, 0.8 + buildingDepth(floorsOfCatalog("contoso")), floorsOfCatalog("contoso") * FLOOR_H),
  contoso_dev: box("directory", BUILDING_U.contoso_dev, BUILDING_U.contoso_dev + BUILDING_W, 0.8, 0.8 + buildingDepth(floorsOfCatalog("contoso_dev")), floorsOfCatalog("contoso_dev") * FLOOR_H),
  erp_sqlserver: box("directory", BUILDING_U.erp_sqlserver, BUILDING_U.erp_sqlserver + BUILDING_W, 0.8, 0.8 + buildingDepth(floorsOfCatalog("erp_sqlserver")), floorsOfCatalog("erp_sqlserver") * FLOOR_H),
};

/* ── Sites (world tiles) ──────────────────────────────────────────────────────────────────── */

export const DIRECTORY_BOARD = box("directory", 0.6, 3.4, 11.4, 11.7, 1.5);
export const OFFICES: Record<WorkspaceId, Footprint> = {
  prod: box("directory", 5.8, 8.0, 10.2, 12.4, 1.4),
  dev: box("directory", 9.6, 11.8, 10.2, 12.4, 1.4),
};
/** The off-campus database the foreign catalog is bridged to, and the bridge's two ends. */
export const DATABASE = box("directory", 15.2, 18.4, 10.2, 12.6, 1.0);
export const BRIDGE: readonly [[number, number], [number, number]] = [
  [BUILDINGS.erp_sqlserver.c0 + BUILDING_W / 2, BUILDINGS.erp_sqlserver.r1],
  [DATABASE.c0 + (DATABASE.c1 - DATABASE.c0) / 2, DATABASE.r0],
];

export const OFFICE = box("gate", 1.0, 5.0, 0.6, 4.6, 2.2);
export const BADGE_DESK = box("gate", 1.2, 3.2, 5.3, 6.3, 0.9);
/** The key-box hangs on the security office's east wall: [c, r, h] of its centre. */
export const KEY_BOX_AT: readonly [number, number, number] = [OFFICE.c1, (OFFICE.r0 + OFFICE.r1) / 2 + 0.6, 1.25];
const LANE_V = 7.9;
/** The three turnstile gates, centre [c, r]: the passage runs along c (a token walks east through all three). */
export const GATES: readonly [number, number][] = [4.2, 6.2, 8.2].map((u) => [ZONES.gate.c0 + u, ZONES.gate.r0 + LANE_V] as [number, number]);
/** A free area east of the office for a cluster (a lesson draws the compute that asks for the data). */
export const COMPUTE = box("gate", 12, 17.4, 0.8, 6.4, 0);

export const LOTS = {
  managed: box("yard", 0.6, 8.8, 1.2, 6.4, 0),
  landing: box("yard", 11.2, 17.6, 1.2, 6.4, 0),
  legacy: box("yard", 11.2, 17.6, 8.0, 13.2, 0),
} satisfies Record<string, Footprint>;
export type LotId = keyof typeof LOTS;
/** The fence gap of each lot: where its padlock sign stands, [c, r]. managed and landing face the lane (u 10) from either side. */
export const LOT_GATES: Record<LotId, readonly [number, number]> = {
  managed: [LOTS.managed.c1, ZONES.yard.r0 + 3.8],
  landing: [LOTS.landing.c0, ZONES.yard.r0 + 3.8],
  legacy: [LOTS.legacy.c0, ZONES.yard.r0 + 10.6],
};
/** Centres [c, r] of the landing lot's three volume lockers (1 × 0.5 × 1.5 t each), in a row along c at the lot's back. */
export const LOCKERS: readonly [number, number][] = [0, 1, 2].map((i) => [LOTS.landing.c0 + 1.5 + i * 1.5, LOTS.landing.r0 + 1.2] as [number, number]);
/** The bottom-left yard area, reserved (a lesson may draw a drop-hold or a retention bin here). */
export const HOLDING = box("yard", 0.6, 8.8, 8.0, 13.2, 0);

const BAY_H = 0.12;
export const BAYS = {
  bronze: box("bays", 0.8, 5.4, 10.8, 14.8, BAY_H),
  silver: box("bays", 7.2, 11.8, 10.8, 14.8, BAY_H),
  gold: box("bays", 13.4, 18.0, 10.8, 14.8, BAY_H),
  employees: box("bays", 0.8, 5.2, 0.6, 8.4, BAY_H),
  customers: box("bays", 14.6, 19.4, 0.6, 5.2, BAY_H),
} satisfies Record<string, Footprint>;
export const VIEW_FRAME = box("bays", 18.8, 20.4, 11.4, 13.2, 1.2);

/** The 8 employee rows run along c (row 0 is the north-most); the three cells of a row: emp_id, region, ssn (widths in tiles). */
export const EMPLOYEE_COLS = [1.1, 1.0, 1.7] as const;
export const ROW_D = 0.9;
export const rowFootprint = (i: number): Footprint => {
  const b = BAYS.employees;
  return { c0: b.c0 + 0.2, c1: b.c0 + 0.2 + EMPLOYEE_COLS.reduce((a, w) => a + w, 0), r0: b.r0 + 0.2 + i * ROW_D, r1: b.r0 + 0.2 + (i + 1) * ROW_D, h: BAY_H };
};
/** The footprint of column k (0 emp_id, 1 region, 2 ssn) across all 8 rows: a redaction bar covers it. */
export const columnFootprint = (k: number): Footprint => {
  const b = BAYS.employees;
  const c0 = b.c0 + 0.2 + EMPLOYEE_COLS.slice(0, k).reduce((a, w) => a + w, 0);
  return { c0, c1: c0 + EMPLOYEE_COLS[k], r0: b.r0 + 0.2, r1: b.r0 + 0.2 + 8 * ROW_D, h: BAY_H };
};
/** The cell of row i (0–7) in column k (0–2). */
export const cellFootprint = (i: number, k: number): Footprint => {
  const row = rowFootprint(i);
  const col = columnFootprint(k);
  return { c0: col.c0, c1: col.c1, r0: row.r0, r1: row.r1, h: BAY_H };
};
/** The filter screen stands across the bay's exit: its c and the r span it covers (8 slots, one per row). */
export const FILTER_SCREEN = { c: BAYS.employees.c1 + 0.9, r0: BAYS.employees.r0 + 0.2, r1: BAYS.employees.r0 + 0.2 + 8 * ROW_D } as const;
export const TRAYS: Record<"A" | "B", readonly [number, number]> = {
  A: [FILTER_SCREEN.c + 3.2, BAYS.employees.r0 + 2.4],
  B: [FILTER_SCREEN.c + 3.2, BAYS.employees.r0 + 5.6],
};
export const POLICY_AT: readonly [number, number] = [ZONES.bays.c0 + 12.0, ZONES.bays.r0 + 3.2];

/** Where a row leaves the bay and goes: out of its slot, along the row, then over to the analyst's tray. */
export const rowPath = (i: number, who: "A" | "B"): LanePath => {
  const f = rowFootprint(i);
  const r = (f.r0 + f.r1) / 2;
  const [tc, tr] = TRAYS[who];
  return [[f.c0 + 0.3, r, BAY_H + 0.05], [FILTER_SCREEN.c, r, BAY_H + 0.05], [FILTER_SCREEN.c + 1.4, r, BAY_H + 0.05], [tc - 1.2, tr], [tc, tr]];
};

/* ── The genealogy graph ──────────────────────────────────────────────────────────────────── */

const TABLE_W = 3.4;
const TABLE_D = 4.0;
const CARD_W = 1.7;
const CARD_D = 1.0;
/** Relative to a table node's north edge: the table thread leaves here, and column strip k is centred at STRIP_V0 + k * STRIP_D. */
const THREAD_V = 0.4;
export const STRIP_V0 = 1.3;
export const STRIP_D = 0.9;

interface NodeSite {
  f: Footprint;
  kind: "table" | "card";
}

const table = (u: number, v: number): NodeSite => ({ kind: "table", f: box("genealogy", u - TABLE_W / 2, u + TABLE_W / 2, v, v + TABLE_D, 0.1) });
/** A card is centred on the thread line of the table row it sits in (v is the table row's north edge). */
const card = (u: number, v: number): NodeSite => ({ kind: "card", f: box("genealogy", u - CARD_W / 2, u + CARD_W / 2, v - CARD_D / 2, v + CARD_D / 2, 0.1) });

export const NODES: Record<LineageNodeId, NodeSite> = {
  t_bronze_orders: table(2.4, 3.4),
  nb_clean_orders: card(5.9, 3.8),
  t_silver_orders: table(9.4, 3.4),
  pl_revenue: card(12.8, 3.8),
  t_gold_revenue: table(16.2, 3.4),
  v_revenue_daily: card(19.6, 3.8),
  dash_revenue: card(19.6, 8.8),
  powerbi: card(14.8, 9.6),
  job_nightly_etl: card(9.4, 0.9),
  t_bronze_shipments: table(2.4, 11.4),
  t_silver_shipments: table(9.4, 11.4),
  t_gold_fact_shipments: table(16.2, 11.4),
};

/** Where a thread meets a node: its west or east edge on the table-thread line (cards: their centre line). [c, r] */
export const nodeThreadAt = (id: LineageNodeId, side: "west" | "east" | "north" | "south"): [number, number] => {
  const { f, kind } = NODES[id];
  const r = kind === "table" ? f.r0 + THREAD_V : (f.r0 + f.r1) / 2;
  const c = (f.c0 + f.c1) / 2;
  return side === "west" ? [f.c0, r] : side === "east" ? [f.c1, r] : side === "north" ? [c, f.r0] : [c, f.r1];
};

/** The centre [c, r] of column strip k (0-based) of a table node: strips run along c, so a column thread between nodes is a straight line. */
export const columnAt = (id: LineageNodeId, k: number): [number, number] => {
  const { f } = NODES[id];
  return [(f.c0 + f.c1) / 2, f.r0 + STRIP_V0 + k * STRIP_D];
};

export const RECORDS_BOARD = box("genealogy", 17.6, 20.8, 0.6, 0.9, 1.0);
/** Where the base's two cameras stand: [c, r]. */
export const CCTV_SPOTS: readonly [number, number][] = [
  [ZONES.genealogy.c0 + 1.0, ZONES.genealogy.r0 + 9.2],
  [ZONES.genealogy.c0 + 6.6, ZONES.genealogy.r0 + 9.8],
];

/* ── The walk: the stops form a tree (lanes for `Mover`) ──────────────────────────────────── */

/** The height a token or an identity puck floats at. */
export const PUCK_H = 0.55;
export type StopId = "entrance" | "desk" | "gate1" | "gate2" | "gate3" | "corner" | "yardGate" | "j1" | "managed" | "landing" | "j2" | "legacy";

const LANE_C = ZONES.gate.c0 + 10;
const P = (c: number, r: number): [number, number, number] => [c, r, PUCK_H];
export const STOPS: Record<StopId, [number, number, number]> = {
  entrance: P(ZONES.gate.c0 + 0.4, ZONES.gate.r0 + LANE_V),
  desk: P(ZONES.gate.c0 + 2.2, ZONES.gate.r0 + LANE_V),
  gate1: P(GATES[0][0], GATES[0][1]),
  gate2: P(GATES[1][0], GATES[1][1]),
  gate3: P(GATES[2][0], GATES[2][1]),
  corner: P(LANE_C, ZONES.gate.r0 + LANE_V),
  yardGate: P(LANE_C, ZONES.yard.r0 + 0.6),
  j1: P(LANE_C, ZONES.yard.r0 + 3.8),
  managed: P(LOTS.managed.c0 + 5.2, ZONES.yard.r0 + 3.8),
  landing: P(LOTS.landing.c0 + 3.2, ZONES.yard.r0 + 3.8),
  j2: P(LANE_C, ZONES.yard.r0 + 10.6),
  legacy: P(LOTS.legacy.c0 + 3.2, ZONES.yard.r0 + 10.6),
};

const PARENT: Partial<Record<StopId, StopId>> = {
  desk: "entrance",
  gate1: "desk",
  gate2: "gate1",
  gate3: "gate2",
  corner: "gate3",
  yardGate: "corner",
  j1: "yardGate",
  managed: "j1",
  landing: "j1",
  j2: "j1",
  legacy: "j2",
};

const chainOf = (id: StopId): StopId[] => {
  const out: StopId[] = [id];
  for (let p = PARENT[id]; p; p = PARENT[p]) out.push(p);
  return out;
};

/** The waypoints from one stop to another (either direction): `walkPath("entrance", "gate3")`, `walkPath("j1", "legacy")`. */
export function walkPath(from: StopId, to: StopId): LanePath {
  const a = chainOf(from);
  const b = chainOf(to);
  const common = a.find((x) => b.includes(x)) as StopId;
  const up = a.slice(0, a.indexOf(common) + 1);
  const down = b.slice(0, b.indexOf(common)).reverse();
  return [...up, ...down].map((id) => STOPS[id]);
}
