import { project, type Footprint, type Point } from "@/sim/iso";
import type { Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";
import { BRIDGE, BUILDINGS, CATALOGS, DATABASE, DIRECTORY_BOARD, floorStrip, inspectOf, OFFICES, STATIONS, ZONES, type CatalogName, type WorkspaceId } from "../security-office";

/*
 * Lesson 05.01's placements on the shared Security Office directory zone. The resting station frames the whole directory (catalog
 * buildings at the back, the directory board and the two workspace offices at the front); the Inspect step raises the buildings view.
 * Lanes for the query token follow the kit's own wiring: the cable along r = CABLE_R from the board to each office, and the binding
 * links along each office's lane up to a building's front.
 */

export const ST: Station = STATIONS.directory;
export const ST_INSPECT: Station = inspectOf(STATIONS.buildings);

/** The kit's own fit (stations frame a footprint, with `up` px of content above its back corner), for the steps that look at part of the zone. */
function fitStation(f: Footprint, up: number): Station {
  const left = (f.c0 - f.r1) * 32 - 24;
  const right = (f.c1 - f.r0) * 32 + 24;
  const top = (f.c0 + f.r0) * 16 - up;
  const bottom = (f.c1 + f.r1) * 16 + 30;
  const s = Math.floor(Math.min(1.05, 840 / (right - left), 600 / (bottom - top)) * 100) / 100;
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  return { fc: (x / 32 + y / 16) / 2, fr: (y / 16 - x / 32) / 2, s, cx: 487, cy: 438 };
}

/** Step 1: the two offices, their registries and the board (no buildings yet). Steps 2 to 4: the two catalog buildings, the board and the offices. */
export const ST1: Station = fitStation({ c0: 0, c1: 13.5, r0: 6.8, r1: 14, h: 0 }, 150);
export const ST2: Station = fitStation({ c0: 0, c1: 13, r0: 0, r1: 14, h: 0 }, 180);
/** Step 4 has the most controls (they cover the lower right): the same frame, moved up and to the left. */
export const ST4: Station = { ...ST2, cx: ST2.cx - 45, cy: ST2.cy - 25 };

export const OWN_CATALOGS: readonly CatalogName[] = ["contoso", "contoso_dev"];
export const ALL_CATALOGS: readonly CatalogName[] = ["contoso", "contoso_dev", "erp_sqlserver"];

export const otherOf = (w: WorkspaceId): WorkspaceId => (w === "prod" ? "dev" : "prod");
const mid = (f: Footprint): number => (f.c0 + f.c1) / 2;
export const officeMid = (w: WorkspaceId): number => mid(OFFICES[w]);

/** The cable from the board along this r to each office, and each office's binding lane (mirrors DirectoryBase). */
export const CABLE_R = ZONES.directory.r0 + 13.2;
export const LANE: Record<WorkspaceId, number> = { prod: ZONES.directory.r0 + 8.5, dev: ZONES.directory.r0 + 9.2 };
export const BOARD_C = mid(DIRECTORY_BOARD);
/** How far the dashed stub of an unattached office reaches along the cable (tiles). */
export const STUB = 1.4;

/** An office to the board and back: the token walks the cable. */
export const toBoard = (w: WorkspaceId): WorldPoint[] => [
  [officeMid(w), OFFICES[w].r1],
  [officeMid(w), CABLE_R],
  [BOARD_C, CABLE_R],
  [BOARD_C, DIRECTORY_BOARD.r1 + 0.15],
];

/** An office toward the board along the cable, stopping at `k` of the way along the horizontal leg (a cable that is not connected). */
export const toBoardStub = (w: WorkspaceId, k: number): WorldPoint[] => [
  [officeMid(w), OFFICES[w].r1],
  [officeMid(w), CABLE_R],
  [officeMid(w) + (BOARD_C - officeMid(w)) * k, CABLE_R],
];

export const frontOf = (c: CatalogName): [number, number] => [mid(BUILDINGS[c]), BUILDINGS[c].r1];

/** An office up its lane to a building's front; `stop` (0 to 1) ends the last leg early: a door that stays shut. */
export const toCatalog = (w: WorkspaceId, c: CatalogName, stop = 1): WorldPoint[] => {
  const [bc, br] = frontOf(c);
  const lane = LANE[w];
  return [
    [officeMid(w), OFFICES[w].r0],
    [officeMid(w), lane],
    [bc, lane],
    [bc, lane + (br - lane) * stop],
  ];
};

/** The point a shut door stops a token at. */
export const doorStop = (w: WorkspaceId, c: CatalogName): [number, number] => {
  const p = toCatalog(w, c, 0.5)[3];
  return [p[0], p[1]];
};

/* ── Step 1: a registry in each workspace ─────────────────────────────────────────────────── */

export const REGISTRY: Record<WorkspaceId, Footprint> = {
  prod: { c0: OFFICES.prod.c0 + 0.1, c1: OFFICES.prod.c1 - 0.1, r0: 7.2, r1: 7.6, h: 1.0 },
  dev: { c0: OFFICES.dev.c0 + 0.1, c1: OFFICES.dev.c1 - 0.1, r0: 7.2, r1: 7.6, h: 1.0 },
};
/** The wall between the two registries (c) and the row the token reaches it along. */
export const GAP_C = (OFFICES.prod.c1 + OFFICES.dev.c0) / 2;
export const GAP_R = 9.0;

export const toOwnRegistry = (w: WorkspaceId): WorldPoint[] => [[officeMid(w), OFFICES[w].r0], [officeMid(w), REGISTRY[w].r1 + 0.25]];
export const toOtherRegistry = (w: WorkspaceId): WorldPoint[] => [[officeMid(w), OFFICES[w].r0], [officeMid(w), GAP_R], [GAP_C, GAP_R]];

/* ── The foreign building and its database (step 5) ───────────────────────────────────────── */

export const ERP_FRONT = frontOf("erp_sqlserver");
export const DB_TOP: [number, number] = [BRIDGE[1][0], BRIDGE[1][1]];
export const DB_CENTER: [number, number] = [mid(DATABASE), (DATABASE.r0 + DATABASE.r1) / 2];

/** Prod's office to the foreign building, down the bridge to the database; `stop` ends the bridge leg early (a link that is down). */
export const toSource = (stop = 1): WorldPoint[] => {
  const [bc, br] = ERP_FRONT;
  const lane = LANE.prod;
  return [
    [officeMid("prod"), OFFICES.prod.r0],
    [officeMid("prod"), lane],
    [bc, lane],
    [bc, br],
    [bc + (DB_TOP[0] - bc) * stop, br + (DB_TOP[1] - br) * stop],
  ];
};

/* ── Rooms: where a catalog's floors and rooms stand (mirrors the kit's building layout) ──── */

const ROOM_U0 = 1.5;
const ROOM_PITCH = 0.78;

export const floorCount = (c: CatalogName): number => CATALOGS.find((x) => x.name === c)?.schemas.length ?? 1;
export const stripOf = (c: CatalogName, i: number): Footprint => floorStrip(BUILDINGS[c], i, floorCount(c));

/** The centre [c, r, z] of room k on floor i of a catalog. */
export const roomAt = (c: CatalogName, i: number, k: number): [number, number, number] => {
  const s = stripOf(c, i);
  return [s.c0 + ROOM_U0 + k * ROOM_PITCH, s.r1 - 0.62, s.h];
};

/** The floor's top strip as a frame polygon (a click or drop target). */
export const stripPoly = (st: Station, c: CatalogName, i: number): Point[] => {
  const s = stripOf(c, i);
  return [project(st, s.c0, s.r0, s.h), project(st, s.c1, s.r0, s.h), project(st, s.c1, s.r1, s.h), project(st, s.c0, s.r1, s.h)];
};

/** A room as a frame polygon (a click or drop target): its footprint at mid-height, so neighbouring rooms never overlap. */
export const roomPoly = (st: Station, c: CatalogName, i: number, k: number): Point[] => {
  const [rc, rr, z] = roomAt(c, i, k);
  return [[rc - 0.39, rr - 0.31], [rc + 0.39, rr - 0.31], [rc + 0.39, rr + 0.31], [rc - 0.39, rr + 0.31]].map(([a, b]) => project(st, a, b, z + 0.3));
};

/** A world point on the map for a catalog, a schema or an object name given as parts (["contoso", "silver"]): the sign, the floor, the room. */
export function pointOfName(parts: readonly string[]): [number, number, number] | null {
  const [cat, sch, obj] = parts;
  const catalog = CATALOGS.find((c) => c.name === cat);
  if (!catalog) return null;
  const f = BUILDINGS[catalog.name];
  if (!sch) return [f.c0 + 1.0, f.r0 + 0.5, catalog.schemas.length * 0.85 + 0.95];
  const i = catalog.schemas.findIndex((s) => s.name === sch);
  if (i < 0) return null;
  if (!obj) {
    const s = stripOf(catalog.name, i);
    return [(s.c0 + s.c1) / 2, (s.r0 + s.r1) / 2, s.h];
  }
  const k = catalog.schemas[i].objects.findIndex((o) => o.name === obj);
  if (k < 0) return null;
  const [c, r, z] = roomAt(catalog.name, i, k);
  return [c, r, z + 0.6];
}

/** The hex sign and name on a building's roof, as a frame rectangle. */
export const signRect = (st: Station, c: CatalogName): [number, number, number, number] => {
  const f = BUILDINGS[c];
  const [x, y] = project(st, f.c0 + 1.0, f.r0 + 0.5, floorCount(c) * 0.85 + 0.95);
  const foreign = c === "erp_sqlserver";
  const w = (foreign ? c.length + 10 : c.length) * 4.5 + 22;
  return [x - 14, y - 26, x + 14 + w, y + 8];
};

/** The directory board as a frame rectangle. */
export const boardRect = (st: Station): [number, number, number, number] => {
  const f = DIRECTORY_BOARD;
  const corners = [0, f.h].flatMap((h) => [[f.c0, f.r0], [f.c1, f.r0], [f.c1, f.r1], [f.c0, f.r1]].map(([a, b]) => project(st, a, b, h)));
  const xs = corners.map((p) => p[0]);
  const ys = corners.map((p) => p[1]);
  return [Math.min(...xs) - 4, Math.min(...ys) - 4, Math.max(...xs) + 4, Math.max(...ys) + 4];
};

/** Is this catalog open to this office? A catalog is open to every workspace unless it is bound (the default of Unity Catalog). */
export const reaches = (w: WorkspaceId, c: CatalogName, open: boolean): boolean => open || (CATALOGS.find((x) => x.name === c)?.bound.includes(w) ?? false);
