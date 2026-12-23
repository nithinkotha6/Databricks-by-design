import type { Footprint, Station } from "@/sim/iso";

/*
 * The migration lessons' world (00.01 and 00.02): two 8 × 8 lots side by side on the iso diagonal,
 * the Synapse estate on the left and the lakehouse on the right. Inside a lot, `u` runs east (+c)
 * and `v` runs south (+r). Everything is built from existing dictionary objects, labeled in plain
 * text; Synapse names are labels, never new sprites.
 */

export type LotId = "synapse" | "databricks";
export const LOT_ORDER: LotId[] = ["synapse", "databricks"];
export const LOTS: Record<LotId, { c0: number; r0: number }> = {
  synapse: { c0: 3, r0: 14 },
  databricks: { c0: 14, r0: 14 },
};

export const at = (lot: LotId, u: number, v: number, h = 0): [number, number, number] => [LOTS[lot].c0 + u, LOTS[lot].r0 + v, h];

export const box = (lot: LotId, u0: number, u1: number, v0: number, v1: number, h: number): Footprint => ({
  c0: LOTS[lot].c0 + u0,
  c1: LOTS[lot].c0 + u1,
  r0: LOTS[lot].r0 + v0,
  r1: LOTS[lot].r0 + v1,
  h,
});

const CX = 487;
const CY = 438;
const lotStation = (lot: LotId): Station => ({ fc: LOTS[lot].c0 + 4.6, fr: LOTS[lot].r0 + 4.6, s: 1.22, cx: CX, cy: CY });

export const STATIONS = {
  overview: { fc: 14.3, fr: 17.6, s: 0.78, cx: CX, cy: CY },
  synapse: lotStation("synapse"),
  databricks: lotStation("databricks"),
} satisfies Record<string, Station>;

/* ── The Synapse lot ──────────────────────────────────────────────────────────────────────── */

export const S = {
  /** The primary ADLS account: a fenced yard whose south gate faces the pipeline lane. */
  yard: { u0: 0.4, u1: 3.8, v0: 0.5, v1: 3.9 },
  /** The dedicated SQL pool: the sealed warehouse. */
  pool: { u0: 4.6, u1: 7.6, v0: 0.6, v1: 3.6, h: 2.0 },
  /** The pipeline's lane from the yard's gate to the pool's one door. */
  lane: { u0: 1.6, u1: 6.4, v0: 4.55, v1: 5.15 },
  spark: [[1.0, 6.5], [1.9, 6.5], [2.8, 6.5]] as ReadonlyArray<readonly [number, number]>,
  /** The zone the 4 to 8 a.m. window marks on the ground (a ring, not a building). */
  window: { u0: 3.5, u1: 6.1, v0: 5.75, v1: 7.45 },
  analyst: [6.7, 6.5] as const,
} as const;

/** Where Power BI users stand in line outside the pool: east of the pool's door, running south. */
export const QUEUE: ReadonlyArray<readonly [number, number]> = Array.from({ length: 8 }, (_, i) => [7.15, 4.0 + i * 0.5] as const);

/** The copy route: yard gate → lane → the pool's door. */
export const PIPE: ReadonlyArray<readonly [number, number]> = [[2.1, 3.95], [2.1, 4.85], [6.1, 4.85], [6.1, 3.75]];

/** Where the three access gates stand in the Synapse estate (ADLS ACL, Synapse RBAC, SQL permission). */
export const SYN_GATES = [
  { id: "acl", f: { u0: 1.6, u1: 2.6, v0: 3.9, v1: 4.1, h: 1.2 }, factory: "ADLS ACL", real: "Folder ACL on the lake" },
  { id: "rbac", f: { u0: 3.7, u1: 4.7, v0: 4.74, v1: 4.96, h: 1.2 }, factory: "SYNAPSE RBAC", real: "Workspace role" },
  { id: "sql", f: { u0: 5.6, u1: 6.6, v0: 3.62, v1: 3.82, h: 1.2 }, factory: "SQL PERMISSION", real: "GRANT inside the pool" },
] as const;

/* ── The Databricks lot ───────────────────────────────────────────────────────────────────── */

export const D = {
  yard: { u0: 1.8, u1: 5.8, v0: 0.5, v1: 3.9 },
  ledger: { u0: 0.3, u1: 1.1, v0: 2.7, v1: 3.4, h: 0.75 },
  office: { u0: 6.3, u1: 7.7, v0: 0.6, v1: 2.0, h: 1.7 },
  counter: { u0: 6.2, u1: 7.7, v0: 3.0, v1: 4.4, h: 0.9 },
  tower: { u0: 0.3, u1: 0.9, v0: 0.6, v1: 1.2, h: 3.2 },
  gate: { u0: 3.3, u1: 4.3, v0: 3.88, v1: 4.12, h: 1.3 },
  compute: [[1.6, 6.4], [2.4, 6.4], [3.2, 6.4], [4.0, 6.4]] as ReadonlyArray<readonly [number, number]>,
} as const;

/** Lot-local (u, v) waypoints as world (c, r) tiles, for the shared `Walker`. */
export const lotRoute = (lot: LotId, route: ReadonlyArray<readonly [number, number]>): Array<readonly [number, number]> =>
  route.map(([u, v]) => [LOTS[lot].c0 + u, LOTS[lot].r0 + v] as const);

/** Crate slots in a yard: 3 columns × 3 rows of 0.7-tile crates. */
export const CRATE = 0.7;
export const crateSlots = (lot: LotId): Array<readonly [number, number]> => {
  const y = lot === "synapse" ? S.yard : D.yard;
  const u0 = y.u0 + (lot === "synapse" ? 0.5 : 0.6);
  return Array.from({ length: 9 }, (_, i) => [u0 + (i % 3) * 1.05, y.v0 + 0.4 + Math.floor(i / 3) * 1.05] as const);
};
