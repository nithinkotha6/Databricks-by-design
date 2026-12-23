import type { Footprint, Station } from "@/sim/iso";
import type { WorldPoint } from "@/sim/path";
import { slotPads } from "@/sim/primitives/compute";

/*
 * The shared assembly floor of Track 03. One lot of 38 × 22 tiles; `c` runs east (+c, down-right on
 * screen) and `r` runs south (+r, down-left). Goods flow west → east:
 *
 *   storage yard (input files) → staging line (queued pallets) → bays (workstations, 2 rows) → out lane → result tray
 *   the control booth (driver) stands at the back (north); the sorting hub sits between the two bay rows.
 *
 * Bays fill column by column, so 2 executors sit one in each row and 8 make a 4 × 2 block (see `bay`).
 * Draw order: back to front by c + r. Scene parts draw above `FloorBase`; keep movers out of the hub footprint.
 */

export type ZoneId = "floor" | "yard" | "staging" | "bays" | "booth" | "hub" | "out" | "tray";

export const ZONES: Record<ZoneId, Footprint> = {
  floor: { c0: 0, c1: 38, r0: 0, r1: 22, h: 0 },
  yard: { c0: 0.5, c1: 8, r0: 6, r1: 18, h: 0 },
  staging: { c0: 9, c1: 11.2, r0: 4, r1: 20, h: 0 },
  /** The block the 8 bays can fill (painted limits, not a building). */
  bays: { c0: 12.3, c1: 26.2, r0: 4.6, r1: 18.4, h: 0 },
  booth: { c0: 18.25, c1: 20.25, r0: 0.5, r1: 2.5, h: 2 },
  hub: { c0: 17.25, c1: 21.25, r0: 10, r1: 13, h: 1.5 },
  out: { c0: 21.8, c1: 33, r0: 11, r1: 12, h: 0 },
  tray: { c0: 33.5, c1: 36.5, r0: 10, r1: 13, h: 0 },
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

/* ── Camera stations (the Inspect drawer covers the bottom 40%: use `inspect` or `inspectOf`) ── */

const CX = 487;
const CY = 438;

export const STATIONS = {
  /** Everything: yard, staging, booth, 8 bays, hub, out lane, tray. */
  floor: { fc: 18.5, fr: 10.5, s: 0.46, cx: CX, cy: CY },
  /** The control booth and the back bay row, where tags are dealt. */
  booth: { fc: 19.25, fr: 4.75, s: 1.15, cx: CX, cy: CY },
  /** All 8 bays and the hub between the rows. */
  bays: { fc: 19.25, fr: 11.5, s: 0.9, cx: CX, cy: CY },
  /** The sorting hub with its doors and the aisles around it. */
  hub: { fc: 20.5, fr: 11.5, s: 1.15, cx: CX, cy: CY },
  /** The storage yard, the staging line and the way between them. */
  yard: { fc: 5.75, fr: 12, s: 0.95, cx: CX, cy: CY },
  /** The out lane and the result tray. */
  tray: { fc: 30, fr: 11.5, s: 1.2, cx: CX, cy: CY },
  /** The whole floor, raised and a little smaller so its content sits in the top 60% above the Inspect drawer. */
  inspect: { fc: 18.5, fr: 10.5, s: 0.42, cx: CX, cy: 290 },
} satisfies Record<string, Station>;

/** Raise any station into the top 60% of the scene (for steps that open the Inspect drawer): smaller, centered at y = 290. */
export const inspectOf = (st: Station): Station => ({ ...st, s: st.s * 0.88, cy: 290 });

/* ── Bays and slot pads ───────────────────────────────────────────────────────────────────── */

export const MAX_BAYS = 8;
export const MAX_CORES = 8;
export const BAY_H = 0.75;
export const BAY_PITCH = 3.5;
const BAY_C0 = 13;
const BAY_ROWS = [5.5, 15.5] as const;

/** Bay column (0–3) and row (0 = back, 1 = front) of executor i: col = floor(i / 2), row = i mod 2. */
export const bayCell = (i: number): { col: number; row: 0 | 1 } => ({ col: Math.floor(i / 2), row: i % 2 === 0 ? 0 : 1 });

/** The 2 × 2 × 0.75 footprint of workstation i (0–7). */
export function bay(i: number): Footprint {
  const { col, row } = bayCell(i);
  const c0 = BAY_C0 + col * BAY_PITCH;
  const r0 = BAY_ROWS[row];
  return { c0, c1: c0 + 2, r0, r1: r0 + 2, h: BAY_H };
}

/** Ground point (c, r) of slot pad k (0–7) of bay i: a 4 × 2 grid, back row first (same pads as `Crew`). */
export function slot(i: number, k: number): [number, number] {
  return slotPads(bay(i))[k];
}

/** The same pad at the height of the bench top: where a bot, a pallet or a tag stands. */
export function slotTop(i: number, k: number, lift = 0): [number, number, number] {
  const [c, r] = slot(i, k);
  return [c, r, BAY_H + lift];
}

/** Executor and core of a global slot index g (executor-major: g = executor * cores + core; the order of `schedule`). */
export const slotOf = (g: number, cores: number): { bay: number; core: number } => ({ bay: Math.floor(g / cores), core: g % cores });

/** The centre of the booth's roof (its desk): where the blueprint roll lies. */
export const BOOTH_DESK: [number, number, number] = [(ZONES.booth.c0 + ZONES.booth.c1) / 2, (ZONES.booth.r0 + ZONES.booth.r1) / 2, ZONES.booth.h];

/** Where the stage gauge stands: at the boundary between a stage and the hub, west of it. */
export const GAUGE_AT: [number, number] = [ZONES.hub.c0 - 1.1, (ZONES.hub.r0 + ZONES.hub.r1) / 2];

/* ── The yard and the staging line ────────────────────────────────────────────────────────── */

/** The gate gap on the yard's south edge, as fractions along it (near the east end), and its centre column. */
export const GATE_FRACTION = [0.78, 0.94] as const;
export const GATE_C = ZONES.yard.c0 + (ZONES.yard.c1 - ZONES.yard.c0) * 0.86;

/** Centre of input-file slot i in the yard (5 columns × 8 rows, 1 tile crates). A `Crate` takes its corner: use `crateCorner`. */
export const yardSlot = (i: number): [number, number] => [1.4 + (i % 5) * 1.35, 6.9 + Math.floor(i / 5) * 1.3];

/** The top-left corner of a crate of `size` tiles centred on yard slot i. */
export const crateCorner = (i: number, size = 1): [number, number] => {
  const [c, r] = yardSlot(i);
  return [c - size / 2, r - size / 2];
};

/** Centre of queue position q on the staging line (2 columns × 15 rows, 30 positions, front of the line = 0). */
export const QUEUE_MAX = 30;
export const queueSlot = (q: number): [number, number] => [9.6 + (q % 2) * 1.0, 4.8 + Math.floor(q / 2) * 1.0];

/* ── Lanes: polylines for `Mover` ─────────────────────────────────────────────────────────── */

export type LanePath = ReadonlyArray<WorldPoint>;

/** Aisle rows (r) beside each bay row: the back row is served from its south side, the front row from its north side. */
export const AISLE = [8.7, 14.3] as const;
const EXIT_C = 26.9;
const DETOUR_C = 16.2;
const HUB_IN_R = ZONES.hub.r1 + 0.4;
const OUT_R = (ZONES.out.r0 + ZONES.out.r1) / 2;

/** Inbound door k (0–3) of the hub on its south face: where mappers hand in their blocks. */
export const hubIn = (k: number): [number, number] => [ZONES.hub.c0 + 0.7 + (((k % 4) + 4) % 4) * 0.95, ZONES.hub.r1];

/** Outbound door k (0–2) of the hub on its east face: where reducers collect their bins. */
export const hubOut = (k: number): [number, number] => [ZONES.hub.c1, ZONES.hub.r0 + 0.45 + (((k % 3) + 3) % 3) * 1.05];

/** Where a pallet leaves the floor: the out lane's last point, at the result tray. */
export const TRAY_AT: [number, number] = [ZONES.tray.c0 + 0.5, OUT_R];

const aisleOf = (i: number) => AISLE[bayCell(i).row];

export const LANES = {
  /** Hub outbound doors → result tray, along the out lane. */
  out: [[ZONES.hub.c1 + 0.4, OUT_R], [ZONES.tray.c0 + 0.5, OUT_R]] as LanePath,
  /** The aisles that serve the bay rows (for painted lanes). */
  aisleBack: [[11.4, AISLE[0]], [EXIT_C, AISLE[0]]] as LanePath,
  aisleFront: [[11.4, AISLE[1]], [EXIT_C, AISLE[1]]] as LanePath,
};

/** From yard slot `yardIdx` out of the gate to queue position `q`. */
export const intake = (yardIdx: number, q = 0): LanePath => [yardSlot(yardIdx), [GATE_C, ZONES.yard.r1 - 0.6], [GATE_C, ZONES.yard.r1 + 0.5], [9.7, ZONES.yard.r1 + 0.5], queueSlot(q)];

/** From a start point (default: the staging exit) along the aisle onto slot pad k of bay i. */
export function toSlot(i: number, k: number, from: readonly [number, number] = [ZONES.staging.c1, aisleOf(i)]): LanePath {
  const [pc, pr] = slot(i, k);
  const a = aisleOf(i);
  return [from, [12.2, a], [pc, a], [pc, pr, BAY_H + 0.05]];
}

/** From the booth's front to slot pad k of bay i, at tag height (a work order dealt from the booth). */
export function dealPath(i: number, k: number): LanePath {
  return [[BOOTH_DESK[0], ZONES.booth.r1 + 0.1, 1.2], slotTop(i, k, 0.25)];
}

/** From slot pad k of bay i to inbound door `door` of the hub (the back row goes round the west side). */
export function fromSlot(i: number, k: number, door = 0): LanePath {
  const [pc, pr] = slot(i, k);
  const a = aisleOf(i);
  const [dc] = hubIn(door);
  const lead: WorldPoint[] = [[pc, pr, BAY_H + 0.05], [pc, a]];
  return bayCell(i).row === 1
    ? [...lead, [dc, a], [dc, HUB_IN_R]]
    : [...lead, [DETOUR_C, a], [DETOUR_C, AISLE[1]], [dc, AISLE[1]], [dc, HUB_IN_R]];
}

/** From outbound door `door` of the hub, round its east side, onto slot pad k of bay i. */
export function hubToSlot(i: number, k: number, door = 0): LanePath {
  const [pc, pr] = slot(i, k);
  const a = aisleOf(i);
  const [oc, orr] = hubOut(door);
  const bend = ZONES.hub.c1 + 1.3;
  return [[oc + 0.4, orr], [bend, orr], [bend, a], [pc, a], [pc, pr, BAY_H + 0.05]];
}

/** From slot pad k of bay i to the result tray along the aisle and the out lane. */
export function slotToOut(i: number, k: number): LanePath {
  const [pc, pr] = slot(i, k);
  const a = aisleOf(i);
  return [[pc, pr, BAY_H + 0.05], [pc, a], [EXIT_C, a], [EXIT_C, OUT_R], TRAY_AT];
}
