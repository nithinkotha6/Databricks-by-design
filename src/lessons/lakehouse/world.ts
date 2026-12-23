import type { Footprint, Station } from "@/sim/iso";

/*
 * Lesson 01.02 geometry. Three lots of 8 × 8 tiles run down the iso diagonal (warehouse, lake,
 * lakehouse). Inside a lot, `u` runs east (+c) and `v` runs south (+r), so the south edge
 * (v = 8) faces the viewer on the left.
 */

export type LotId = "warehouse" | "lake" | "lakehouse";

export const LOT_ORDER: LotId[] = ["warehouse", "lake", "lakehouse"];
export const LOTS: Record<LotId, { c0: number; r0: number }> = {
  warehouse: { c0: 2, r0: 14 },
  lake: { c0: 13, r0: 14 },
  lakehouse: { c0: 24, r0: 14 },
};

/** A world point from lot-local (u, v, h). */
export const at = (lot: LotId, u: number, v: number, h = 0): [number, number, number] => [LOTS[lot].c0 + u, LOTS[lot].r0 + v, h];

/** A footprint from lot-local bounds. */
export const box = (lot: LotId, u0: number, u1: number, v0: number, v1: number, h: number): Footprint => ({
  c0: LOTS[lot].c0 + u0,
  c1: LOTS[lot].c0 + u1,
  r0: LOTS[lot].r0 + v0,
  r1: LOTS[lot].r0 + v1,
  h,
});

const CX = 487;
const CY = 438;

const lotStation = (lot: LotId): Station => ({ fc: LOTS[lot].c0 + 5.2, fr: LOTS[lot].r0 + 4.5, s: 0.95, cx: CX, cy: CY });

export const STATIONS = {
  overview: { fc: 19.2, fr: 17.2, s: 0.62, cx: CX, cy: CY },
  warehouse: lotStation("warehouse"),
  lake: lotStation("lake"),
  lakehouse: lotStation("lakehouse"),
} satisfies Record<string, Station>;

/* ── The yard ─────────────────────────────────────────────────────────────────────────────── */

export const YARD = { u0: 1.8, u1: 7.6, v0: 0.5, v1: 5.0 } as const;
/** The gate gap on the yard's south edge, as fractions along it, and its center. */
export const GATE_FRACTION = [0.41, 0.586] as const;
export const GATE = { u: 4.7, v: YARD.v1 } as const;

/** Crate slots in the yard: 5 columns × 3 rows, one crate each (0.85 tiles). */
export const slot = (i: number): { u: number; v: number } => ({ u: 2.2 + (i % 5) * 1.15, v: 0.9 + Math.floor(i / 5) * 1.3 });

export const CRATE = 0.85;

/** The table's files: six orders files and a totals file, then each writer's three new files. */
export interface FileDef {
  id: string;
  slot: number;
  /** "old" files exist at v6; "A" and "B" are the writers' new files; "T" is the shared totals file. */
  who: "old" | "A" | "B" | "T";
}
export const OLD_FILES: FileDef[] = Array.from({ length: 6 }, (_, i) => ({ id: `O${i + 1}`, slot: i, who: "old" as const }));
export const TOTALS: FileDef = { id: "T", slot: 6, who: "T" };
export const A_FILES: FileDef[] = [1, 2, 3].map((k) => ({ id: `A${k}`, slot: 6 + k, who: "A" as const }));
export const B_FILES: FileDef[] = [1, 2, 3].map((k) => ({ id: `B${k}`, slot: 9 + k, who: "B" as const }));

/** Valid table versions in file counts: v6 (7 files), v7 (A's batch), v8 (both). */
export const VERSION_FILES = { v6: 7, v7: 10, v8: 13 } as const;

/* ── Objects ──────────────────────────────────────────────────────────────────────────────── */

export const SHELL = { u0: 1.4, u1: 6.6, v0: 1.0, v1: 5.6, h: 2.2 } as const;
export const OFFICE = { u0: 6.3, u1: 7.8, v0: 6.2, v1: 7.7, h: 1.7 } as const;
/** The ledger's lectern sits outside the fence, west of the yard; pages wait on the ground beside it. */
export const LEDGER = { u0: 0.3, u1: 1.1, v0: 3.6, v1: 4.3, h: 0.75 } as const;
export const PAGE_A = { u: 0.25, v: 4.55 } as const;
export const PAGE_B = { u: 0.95, v: 4.55 } as const;
export const TURNSTILE = { u0: 4.2, u1: 5.2, v0: 4.88, v1: 5.12, h: 1.3 } as const;

/** Engines waiting outside the fence. */
export const ENGINES = [
  { id: "spark", u: 1.9, v: 6.5, factory: "SPARK", real: "Apache Spark" },
  { id: "sql", u: 3.7, v: 6.5, factory: "SQL", real: "SQL warehouse" },
  { id: "python", u: 5.5, v: 6.5, factory: "PYTHON", real: "Python script" },
] as const;
export type EngineId = (typeof ENGINES)[number]["id"];

/** Where the scenario's actors stand: writers outside the gate, the reader behind them. */
export const WRITER_A = { u: 2.2, v: 6.2 } as const;
export const WRITER_B = { u: 4.2, v: 6.2 } as const;
export const READER_HOME = { u: 3.2, v: 7.4 } as const;
/** The reader's lane through the yard. */
export const LANE_V = 4.65;
