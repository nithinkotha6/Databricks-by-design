import { project, type Footprint, type Point, type Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";
import { ENV_IDS, type ComponentId, type EnvId, type PatternId } from "./estate";

/*
 * The shared Campus Blueprint lot (Track 13): ONE lot of 110 x 64 tiles (`c` runs east = down-right on screen, `r` runs south = down-left). Zones never overlap
 * (except `empty` and `campus`, which are the SAME ground: the lot before and after it is built); names are at most 11 characters:
 *
 *   patterns (c 0-50,  r 0-15)    three blueprint bays side by side: 0 Lambda, 1 Kappa, 2 lakehouse (15 x 12 tiles each); belts run west to east inside each
 *   halls    (c 0-50,  r 17-34)   the regional metastore board at the back, a catalog house per environment, and the three workspace halls dev, test, prod
 *   rail     (c 0-50,  r 36-44)   the CI/CD shipping rail along r = 39.5, with a stage gate at each stop and a spur up to each hall
 *   partners (c 52-108, r 0-27)   the provider campus (west: storage yard, security office with its pickup window, a catalog house), the road with the recipient's
 *                                 truck, the recipient campus (east), and below them the three data-mesh domain buildings with their domain flags
 *   empty    (c 52-100, r 30-62)  the empty lot of 13.04 (48 x 32 tiles): the sites of every campus component (CAMPUS_SITES) are fixed here
 *   campus   (c 52-100, r 30-62)  the same ground, finished: <CampusMap/> draws every earlier zone's facade on its site
 *
 * API (pure; `bases.tsx` draws it, `parts.tsx` has the objects)
 *   ZoneId "lot" | "patterns" | "halls" | "rail" | "partners" | "empty" | "campus"; ZONES: Record<ZoneId, Footprint> (h = 0)
 *   at(zone, u, v, h?) -> [c, r, h] from zone-local (u east, v south); box(zone, u0, u1, v0, v1, h) -> Footprint; zoneCenter(zone) -> [c, r]
 *   STATIONS (cx 487, cy 438): lot | patterns | bayLambda | bayKappa | bayLakehouse | halls | rail | partners | provider | window | recipient | mesh | empty | campus
 *     inspectOf(station) raises any station into the top 60% (smaller, centred at y = 290: for steps that open the Inspect drawer)
 *     viewOf(footprint, up?, usableH?) fits any footprint (usableH 600 at rest, 350 raised) · siteView(componentId) frames one campus component
 *     frameAt(station, c, r, h?) -> frame [x, y] (for plates, callouts and leaders)
 *   SITES (world tiles)
 *     patterns:  bayOf(pattern) -> Footprint (0 lambda, 1 kappa, 2 lakehouse) · bayAt(pattern, u, v, h?) -> [c, r, h] from bay-local (u east 0-15, v south 0-12)
 *                BAY_LINES[pattern] -> [{id, label, v, u0, u1}] the belts of that blueprint (bay-local; v = the belt's row) · lineLane(pattern, lineId) -> LanePath
 *                bayStations(pattern) -> named sites inside the bay (source, merge, serving, log, ... in bay-local u, v)
 *     halls:     HALL_F[env] (workspace hall) · CATALOG_F[env] (catalog house) · hallDoor(env) [c, r] · catalogFront(env) [c, r] · METASTORE_F (the metastore board)
 *                METASTORE_PORT(env) [c, r] (where the metastore's line meets that catalog) · HALL_CATALOGS (env -> catalog name)
 *     rail:      RAIL_R, RAIL_X: Record<StageId, number> (c of each stage gate) · railLane(from?, to?) (a blueprint tube rides the rail between two stops)
 *                spurLane(env) (rail -> hall door) · REPO_AT [c, r] (where the revision stamp and the packed tube start) · railPoint(stage) [c, r]
 *     partners:  PROVIDER_F, RECIPIENT_F (campus pads) · PROVIDER_YARD, PROVIDER_OFFICE, PROVIDER_CATALOG · WINDOW_AT [c, r, h] (east wall of the office) · YARD_GATE [c, r]
 *                RECIPIENT_HALL, RECIPIENT_CATALOG (the catalog created from the share) · TRUCK_HOME [c, r] · ROAD_R
 *                truckLane("approach" | "window" | "yard" | "home") -> LanePath (a PartnerTruck rides these) · ticketLane() (window -> truck) · DOMAIN_F[domain]
 *                (domain building) · domainFlagAt(domain) [c, r, h] · domainWindowAt(domain) [c, r, h] · MESH_HUB (the metastore board of the mesh)
 *     campus:    CAMPUS_SITES: Record<SiteId, Footprint> (SiteId = every ComponentId plus "repair-bay", "sql-server", "iot-plant", "files-depot")
 *                siteAt(id) -> [c, r] (its centre) · siteLabelAt(id) [c, r, h]
 *   Lanes for `Mover` (from "../spark-floor"; draw parts at c = 0, r = 0): lineLane · railLane · spurLane · truckLane · ticketLane
 */

export type ZoneId = "lot" | "patterns" | "halls" | "rail" | "partners" | "empty" | "campus";
export type LanePath = ReadonlyArray<WorldPoint>;

export const ZONES: Record<ZoneId, Footprint> = {
  lot: { c0: 0, c1: 110, r0: 0, r1: 64, h: 0 },
  patterns: { c0: 0, c1: 50, r0: 0, r1: 15, h: 0 },
  halls: { c0: 0, c1: 50, r0: 17, r1: 34, h: 0 },
  rail: { c0: 0, c1: 50, r0: 36, r1: 44, h: 0 },
  partners: { c0: 52, c1: 108, r0: 0, r1: 29, h: 0 },
  empty: { c0: 52, c1: 100, r0: 30, r1: 62, h: 0 },
  campus: { c0: 52, c1: 100, r0: 30, r1: 62, h: 0 },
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

/* -- Patterns: three blueprint bays ---------------------------------------------------------- */

export const PATTERN_ORDER: readonly PatternId[] = ["lambda", "kappa", "lakehouse"];
export const BAY_W = 15;
export const BAY_D = 12;

/** Blueprint bay of a pattern: 15 x 12 tiles, side by side along c. */
export const bayOf = (pattern: PatternId): Footprint => {
  const i = PATTERN_ORDER.indexOf(pattern);
  return { c0: 1 + i * 16, c1: 1 + i * 16 + BAY_W, r0: 1.5, r1: 1.5 + BAY_D, h: 0 };
};

/** A world point from bay-local (u east 0-15, v south 0-12, h). */
export const bayAt = (pattern: PatternId, u: number, v: number, h = 0): [number, number, number] => [bayOf(pattern).c0 + u, bayOf(pattern).r0 + v, h];

export interface BayLine {
  id: string;
  label: string;
  /** The belt's row (bay-local v) and its extent (bay-local u). */
  v: number;
  u0: number;
  u1: number;
}

/** The belts of each blueprint (bay-local). Lambda has two lines that meet at the merge station; Kappa has the live line and the replay line; the lakehouse has one. */
export const BAY_LINES: Record<PatternId, readonly BayLine[]> = {
  lambda: [
    { id: "batch", label: "Batch layer", v: 4.2, u0: 2.4, u1: 9.2 },
    { id: "speed", label: "Speed layer", v: 8.6, u0: 2.4, u1: 9.2 },
    { id: "serve", label: "Serving", v: 6.4, u0: 10.6, u1: 12.6 },
  ],
  kappa: [
    { id: "stream", label: "Stream line", v: 5.4, u0: 2.4, u1: 12.6 },
    { id: "replay", label: "Replay", v: 9.2, u0: 2.4, u1: 9.2 },
  ],
  lakehouse: [{ id: "line", label: "One line", v: 6.2, u0: 2.4, u1: 12.6 }],
};

/** A lane along one belt of a blueprint, for a tray or a token riding it (the height of a belt surface). */
export const lineLane = (pattern: PatternId, lineId: string, h = 0.1): LanePath => {
  const l = BAY_LINES[pattern].find((x) => x.id === lineId) ?? BAY_LINES[pattern][0];
  return [bayAt(pattern, l.u0, l.v, h), bayAt(pattern, l.u1, l.v, h)];
};

export interface BayStation {
  u: number;
  v: number;
}

/** Named fixtures inside a bay (bay-local), so every lesson puts the same thing in the same place. */
export const bayStations = (pattern: PatternId): Record<string, BayStation> => {
  if (pattern === "lambda") return { source: { u: 1.1, v: 6.4 }, batchStore: { u: 5.8, v: 2.0 }, speedStore: { u: 5.8, v: 10.6 }, merge: { u: 10, v: 6.4 }, serving: { u: 13.4, v: 6.4 } };
  if (pattern === "kappa") return { source: { u: 1.1, v: 1.9 }, log: { u: 7.5, v: 1.9 }, rebuilt: { u: 11, v: 9.2 }, serving: { u: 13.4, v: 5.4 } };
  return { source: { u: 1.1, v: 6.2 }, bronze: { u: 4.6, v: 3.4 }, silver: { u: 8.0, v: 3.4 }, gold: { u: 11.4, v: 3.4 }, serving: { u: 13.6, v: 6.2 } };
};

/* -- Halls: environments --------------------------------------------------------------------- */

const HALL_CX: Record<EnvId, number> = { dev: 9.5, test: 25.5, prod: 41.5 };
export const HALL_F: Record<EnvId, Footprint> = {
  dev: box("halls", HALL_CX.dev - 3.2, HALL_CX.dev + 3.2, 12.2, 16.2, 2.0),
  test: box("halls", HALL_CX.test - 3.2, HALL_CX.test + 3.2, 12.2, 16.2, 2.0),
  prod: box("halls", HALL_CX.prod - 3.2, HALL_CX.prod + 3.2, 12.2, 16.2, 2.0),
};
/** The catalog house of each environment (a terrace of three floors: bronze, silver, gold), north of its hall. */
export const CATALOG_F: Record<EnvId, Footprint> = {
  dev: box("halls", HALL_CX.dev - 2.2, HALL_CX.dev + 2.2, 3.6, 3.6 + 4.3, 2.55),
  test: box("halls", HALL_CX.test - 2.2, HALL_CX.test + 2.2, 3.6, 3.6 + 4.3, 2.55),
  prod: box("halls", HALL_CX.prod - 2.2, HALL_CX.prod + 2.2, 3.6, 3.6 + 4.3, 2.55),
};
export const HALL_CATALOGS: Record<EnvId, string> = { dev: "contoso_dev", test: "contoso_test", prod: "contoso" };

/** The regional metastore: the directory board and its sign, at the back of the halls zone. */
export const METASTORE_F: Footprint = box("halls", 29, 33, 0.8, 1.1, 1.5);
export const METASTORE_PORT = (env: EnvId): [number, number] => [CATALOG_F[env].c0 + 2.2, CATALOG_F[env].r0 + 0.4];
export const catalogFront = (env: EnvId): [number, number] => [(CATALOG_F[env].c0 + CATALOG_F[env].c1) / 2, CATALOG_F[env].r1];
export const hallDoor = (env: EnvId): [number, number] => [(HALL_F[env].c0 + HALL_F[env].c1) / 2, HALL_F[env].r1];
/** The back of a hall (where a binding link ends). */
export const hallBack = (env: EnvId): [number, number] => [(HALL_F[env].c0 + HALL_F[env].c1) / 2, HALL_F[env].r0];

/* -- Rail: the CI/CD shipping rail ------------------------------------------------------------ */

export const RAIL_R = 39.5;
export type StageId = "validate" | "deploy-dev" | "test" | "deploy-prod";
/** The c of each stage gate: validate before the dev hall, then deploy to dev, run tests and deploy to prod at the halls' doors. */
export const RAIL_X: Record<StageId, number> = { validate: 3.2, "deploy-dev": HALL_CX.dev, test: HALL_CX.test, "deploy-prod": HALL_CX.prod };
export const RAIL_ENDS: readonly [number, number] = [1, 49];
export const REPO_AT: readonly [number, number] = [1.6, RAIL_R];
export const railPoint = (stage: StageId): [number, number] => [RAIL_X[stage], RAIL_R];

const STAGE_ORDER: readonly StageId[] = ["validate", "deploy-dev", "test", "deploy-prod"];

/** A blueprint tube rides the rail from one stop to another (`from` and `to`: a stage id, or "repo" for the start). */
export const railLane = (from: StageId | "repo" = "repo", to: StageId = "deploy-prod", h = 0.15): LanePath => {
  const a = from === "repo" ? REPO_AT[0] : RAIL_X[from];
  const stops = STAGE_ORDER.filter((s) => RAIL_X[s] > a && RAIL_X[s] <= RAIL_X[to]).map((s) => [RAIL_X[s], RAIL_R, h] as const);
  return [[a, RAIL_R, h], ...stops];
};

/** From the rail up to a hall's door and back: the tube is carried in. */
export const spurLane = (env: EnvId, h = 0.15): LanePath => {
  const [c, r] = hallDoor(env);
  return [[c, RAIL_R, h], [c, r + 0.6, h]];
};

/* -- Partners -------------------------------------------------------------------------------- */

export const PROVIDER_F: Footprint = box("partners", 0, 21, 0.5, 14, 0);
export const RECIPIENT_F: Footprint = box("partners", 36, 56, 0.5, 14, 0);
export const PROVIDER_OFFICE: Footprint = box("partners", 12, 17, 1.8, 5.8, 2.2);
export const PROVIDER_YARD: Footprint = box("partners", 7.5, 19.5, 7.2, 13, 0);
export const PROVIDER_CATALOG: Footprint = box("partners", 1.2, 5.6, 2.4, 6.7, 2.55);
/** The pickup window is on the east wall of the provider's security office: [c, r, h]. */
export const WINDOW_AT: readonly [number, number, number] = [PROVIDER_OFFICE.c1, 3.8, 0];
export const YARD_GATE: readonly [number, number] = [PROVIDER_YARD.c1, 10.1];
export const ROAD_R = 3.8;
export const TRUCK_HOME: readonly [number, number] = [ZONES.partners.c0 + 34, 6.4];
export const RECIPIENT_HALL: Footprint = box("partners", 41, 47.4, 2.2, 6.4, 2.0);
export const RECIPIENT_CATALOG: Footprint = box("partners", 49, 53.4, 2.4, 6.7, 2.55);

/** The partner truck's lanes: the road in, the window (it shows its pass), the provider's yard gate (it loads in place), and home. */
export const truckLane = (leg: "approach" | "window" | "yard" | "home"): LanePath => {
  const wx = WINDOW_AT[0] + 2.4;
  const yx = YARD_GATE[0] + 1.4;
  if (leg === "approach") return [[TRUCK_HOME[0], TRUCK_HOME[1], 0.05], [wx + 6, ROAD_R, 0.05], [wx, ROAD_R, 0.05]];
  if (leg === "window") return [[wx, ROAD_R, 0.05], [wx - 0.1, ROAD_R, 0.05]];
  if (leg === "yard") return [[wx, ROAD_R, 0.05], [yx, ROAD_R, 0.05], [yx, YARD_GATE[1], 0.05], [YARD_GATE[0] + 0.6, YARD_GATE[1], 0.05]];
  return [[YARD_GATE[0] + 0.6, YARD_GATE[1], 0.05], [yx, YARD_GATE[1], 0.05], [yx, ROAD_R + 3, 0.05], [TRUCK_HOME[0], TRUCK_HOME[1], 0.05]];
};

/** The pickup ticket's path from the window to the truck (rides above the road). */
export const ticketLane = (): LanePath => [[WINDOW_AT[0] + 0.2, WINDOW_AT[1], 1.0], [WINDOW_AT[0] + 2.0, ROAD_R, 1.1]];

export const MESH_HUB: Footprint = box("partners", 29, 33, 17.4, 17.7, 1.5);
const DOMAIN_U: Record<string, number> = { sales: 3, finance: 20.5, "supply-chain": 38 };
const DOMAIN_V = 21.6;
export const DOMAIN_F: Record<"sales" | "finance" | "supply-chain", Footprint> = {
  sales: box("partners", DOMAIN_U.sales, DOMAIN_U.sales + 4.8, DOMAIN_V, DOMAIN_V + 4.6, 2.55),
  finance: box("partners", DOMAIN_U.finance, DOMAIN_U.finance + 4.8, DOMAIN_V, DOMAIN_V + 4.6, 2.55),
  "supply-chain": box("partners", DOMAIN_U["supply-chain"], DOMAIN_U["supply-chain"] + 4.8, DOMAIN_V, DOMAIN_V + 4.6, 2.55),
};
export const domainFlagAt = (d: keyof typeof DOMAIN_F): [number, number, number] => [DOMAIN_F[d].c1 - 0.7, DOMAIN_F[d].r0 + 0.5, DOMAIN_F[d].h];
/** A domain's pickup window (its published data product) on the east wall of its building. */
export const domainWindowAt = (d: keyof typeof DOMAIN_F): [number, number, number] => [DOMAIN_F[d].c1, DOMAIN_F[d].r1 - 1.2, 0];

/* -- Campus: fixed sites of the 13.04 lot ----------------------------------------------------- */

export type SiteId = ComponentId | "repair-bay" | "sql-server" | "iot-plant" | "files-depot" | "landing-zone";

/** The site of every component on the 48 x 32 lot (c, r are world tiles): sources off campus in the west, the ingestion docks, the storage yard in the middle (the self-building line inside it), governance in the north, serving in the east. */
export const CAMPUS_SITES: Record<SiteId, Footprint> = {
  "sql-server": box("empty", 0.5, 3.5, 5, 8, 1.1),
  "qlik-replicate": box("empty", 0.5, 3.5, 10, 13, 1.0),
  "files-depot": box("empty", 0.5, 3.5, 15, 18, 1.0),
  "iot-plant": box("empty", 0.5, 3.5, 22, 25, 1.2),
  "lakeflow-connect": box("empty", 6, 10, 5.4, 7.6, 0),
  "auto-loader": box("empty", 8.6, 10.6, 13.4, 19.4, 1.5),
  "event-hubs": box("empty", 3.8, 13.5, 22.6, 24.4, 0),
  adls: box("empty", 13, 31, 9, 27, 0),
  pipeline: box("empty", 15, 29, 11, 17.2, 0),
  governance: box("empty", 14, 20, 1, 5, 2.2),
  "access-connector": box("empty", 20, 20.5, 2.5, 3.5, 0.5),
  metastore: box("empty", 22.5, 26.5, 2.4, 2.7, 1.5),
  observability: box("empty", 28, 31.2, 2.4, 2.7, 1.2),
  jobs: box("empty", 35, 38.2, 2.8, 6, 4.6),
  bundles: box("empty", 40, 44.5, 3.2, 4.6, 0.5),
  warehouse: box("empty", 34.5, 39.5, 12, 17, 1.3),
  powerbi: box("empty", 43, 46.5, 13.6, 14, 1.5),
  "repair-bay": box("empty", 34.5, 40.5, 22, 28, 1.8),
  "landing-zone": box("empty", 13.8, 18.4, 19, 25, 0),
};

export const siteAt = (id: SiteId): [number, number] => {
  const f = CAMPUS_SITES[id];
  return [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2];
};
/** Where a site's label hangs: above its centre, at its roof height. */
export const siteLabelAt = (id: SiteId): [number, number, number] => {
  const f = CAMPUS_SITES[id];
  const [c, r] = siteAt(id);
  return [c, r, f.h];
};

/* -- Camera stations (the Inspect drawer covers the bottom 40%: use `inspectOf`) ------------------ */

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
  patterns: { f: ZONES.patterns, up: 90 },
  bayLambda: { f: bayOf("lambda"), up: 90 },
  bayKappa: { f: bayOf("kappa"), up: 90 },
  bayLakehouse: { f: bayOf("lakehouse"), up: 90 },
  halls: { f: ZONES.halls, up: 140 },
  rail: { f: { c0: 0, c1: 50, r0: 17, r1: 42, h: 0 }, up: 140 },
  partners: { f: ZONES.partners, up: 120 },
  provider: { f: { c0: 52, c1: 74, r0: 0, r1: 14.5, h: 0 }, up: 120 },
  window: { f: { c0: 58, c1: 84, r0: 0, r1: 13, h: 0 }, up: 110 },
  recipient: { f: { c0: 86, c1: 108, r0: 0, r1: 14.5, h: 0 }, up: 120 },
  mesh: { f: { c0: 52, c1: 108, r0: 15, r1: 29, h: 0 }, up: 110 },
  empty: { f: ZONES.empty, up: 130 },
  campus: { f: ZONES.campus, up: 130 },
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
 *   lot (whole lot, tiny) . patterns (the three bays) . bayLambda . bayKappa . bayLakehouse (one bay each) . halls (metastore, catalogs, halls)
 *   . rail (halls + the shipping rail) . partners (both campuses and the mesh) . provider . window (the pickup window and the road) . recipient . mesh (the three domains)
 *   . empty and campus (the same lot, before and after it is built)
 */
export const STATIONS = Object.fromEntries(entries.map(([id, v]) => [id, fit(v, 600, CY)])) as Record<StationId, Station>;

const RAISED = Object.fromEntries(entries.map(([id, v]) => [id, fit(v, 350, CY_RAISED)])) as Record<StationId, Station>;

/** Raise a station into the top 60% (the Inspect drawer covers the bottom 40%). The kit's own stations return a station tuned to fit; any other gets smaller and centred at y = 290. */
export const inspectOf = (station: Station): Station => {
  const id = entries.find(([key]) => STATIONS[key] === station)?.[0];
  return id ? RAISED[id] : { ...station, s: station.s * 0.7, cy: CY_RAISED };
};

/** A station framing one campus site (padded), raised for the drawer when `raised`. */
export const siteView = (id: SiteId, raised = false): Station => {
  const f = CAMPUS_SITES[id];
  const pad = id === "adls" || id === "pipeline" ? 1 : 4;
  return viewOf({ c0: f.c0 - pad, c1: f.c1 + pad, r0: f.r0 - pad, r1: f.r1 + pad, h: 0 }, 100 + f.h * 32, raised ? 350 : 600);
};

/** A world point (c, r, h) in frame coordinates at a station. */
export const frameAt = (station: Station, c: number, r: number, h = 0): Point => project(station, c, r, h);

/** The environments in order, for a lesson that maps over the halls. */
export const HALL_ORDER: readonly EnvId[] = ENV_IDS;
