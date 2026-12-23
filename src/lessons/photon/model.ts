/*
 * Lesson 04.04 · Photon: the modelled numbers. Nothing here is measured: every speed, share and cost in this lesson
 * comes from the small models below and is labelled "modelled" on screen. They show the SHAPE of an effect, not what
 * a real query gets (Databricks gives no single factor; see the panel copy).
 *
 * 1. The race (steps 1-4): a fixed cost per motion plus a cost per value, in "cost units" (1 unit = 50 ms of scene time).
 *    The classic line moves one row per motion; the Photon line moves a batch, and SIMD makes each value cheaper.
 * 2. The pipeline (step 5): four stations whose shares of the classic time are illustrative. Photon runs a station
 *    GAIN times faster; at a station it cannot run, the work (and everything above it) stays classic, plus a transition.
 * 3. The cost (step 7): time x hourly rate, with an illustrative 50/50 split of the node's price between VM and DBUs.
 */

export const VALUES = 24;
export const UNIT = 50;
export const OVERHEAD = 4;
export const BATCHES = [1, 2, 4, 8] as const;
export const SIMDS = [1, 2, 4] as const;
export const DEFAULT_BATCH = 8;
export const DEFAULT_SIMD = 1;

/** Scene time an item takes to cross a line, and when the first one enters (ms). */
export const TRAVEL = 2400;
export const ENTRY = 400;
/** The classic line's garbage-collection pauses (illustrative): the first at `first` ms, then one every `every` ms, each `len` ms long. */
export const GC = { first: 1500, every: 3000, len: 450 } as const;
export const GC_SHARE = GC.len / GC.every;

export type Engine = "classic" | "photon";

/** Cost of one motion that carries `batch` values: a fixed overhead plus one unit per value, divided by the SIMD width. */
export const motionCost = (batch: number, simd = 1) => OVERHEAD + batch / simd;
const rate = (batch: number, simd: number) => batch / motionCost(batch, simd);

/** Modelled throughput of a line relative to the classic line without pauses. */
export const gain = (batch: number, simd = 1, gc = false) => rate(batch, simd) / (rate(1, 1) * (gc ? 1 - GC_SHARE : 1));

/* â”€â”€ The line a run draws â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

export interface Pause {
  at: number;
  len: number;
}

export const pausesUpTo = (end: number): Pause[] => {
  const out: Pause[] = [];
  for (let at: number = GC.first; at < end; at += GC.every) out.push({ at, len: GC.len });
  return out;
};

/** Scene time â†’ time the line has actually run (pauses taken out). */
export const eff = (v: number, pauses: readonly Pause[]) => v - pauses.reduce((s, p) => s + Math.min(Math.max(v - p.at, 0), p.len), 0);

/** The inverse of `eff`: the scene time at which the line has run `e` ms. */
export const unwarp = (e: number, pauses: readonly Pause[]) => pauses.reduce((v, p) => (v >= p.at ? v + p.len : v), e);

export type ItemKind = "record" | "strip";

export interface RunItem {
  id: number;
  kind: ItemKind;
  /** How many values it carries (1 for a record). */
  values: number;
  /** Keyframes: scene ms and the position `c` on the belt. */
  at: number[];
  cs: number[];
  /** When it reaches the tray. */
  arrive: number;
}

export interface Run {
  engine: Engine;
  batch: number;
  simd: number;
  items: RunItem[];
  pauses: Pause[];
  /** Scene ms at which the last value has landed. */
  end: number;
}

export const C_IN = 9.4;
export const C_OUT = 29.6;

export function planRun({ engine, batch, simd, gc }: { engine: Engine; batch: number; simd: number; gc: boolean }): Run {
  const b = engine === "photon" ? batch : 1;
  const w = engine === "photon" ? simd : 1;
  const n = Math.ceil(VALUES / b);
  const per = motionCost(b, w) * UNIT;
  const horizon = ENTRY + n * per + TRAVEL + 4000;
  const pauses = engine === "classic" && gc ? pausesUpTo(horizon) : [];
  const items: RunItem[] = Array.from({ length: n }, (_, k) => {
    const e0 = ENTRY + k * per;
    const e1 = e0 + TRAVEL;
    const v0 = unwarp(e0, pauses);
    const v1 = unwarp(e1, pauses);
    const at = [v0];
    const cs = [C_IN];
    for (const p of pauses) {
      if (p.at > v0 && p.at + p.len < v1) {
        const c = C_IN + ((C_OUT - C_IN) * (eff(p.at, pauses) - e0)) / TRAVEL;
        at.push(p.at, p.at + p.len);
        cs.push(c, c);
      }
    }
    at.push(v1);
    cs.push(C_OUT);
    return { id: k, kind: engine === "photon" ? "strip" : "record", values: Math.min(b, VALUES - k * b), at, cs, arrive: v1 };
  });
  return { engine, batch: b, simd: w, items, pauses, end: items[items.length - 1].arrive };
}

/** Values that have reached the tray by scene time v. */
export const doneAt = (run: Run, v: number) => run.items.reduce((s, it) => (it.arrive <= v + 0.5 ? s + it.values : s), 0);

/** The scene time at which the item is at `c` (linear inside each keyframe segment): lights a workstation while an item passes. */
export function timeAtC(item: RunItem, c: number): number {
  for (let i = 0; i + 1 < item.cs.length; i++) {
    const a = item.cs[i];
    const b = item.cs[i + 1];
    if (a !== b && c >= Math.min(a, b) && c <= Math.max(a, b)) return item.at[i] + ((c - a) / (b - a)) * (item.at[i + 1] - item.at[i]);
  }
  return c <= item.cs[0] ? item.at[0] : item.at[item.at.length - 1];
}

/* â”€â”€ The pipeline (step 5) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

export interface StageDef {
  id: string;
  name: string;
  /** Share of the classic query time, illustrative (sums to 100). */
  share: number;
}

export const STAGES: readonly StageDef[] = [
  { id: "scan", name: "Scan", share: 35 },
  { id: "project", name: "Project", share: 10 },
  { id: "join", name: "Join", share: 30 },
  { id: "agg", name: "Aggregate", share: 25 },
];

/** Modelled speed-up on the work Photon runs, and the modelled cost of the columns-to-rows transition (classic time units out of 100). */
export const GAIN = 3;
export const TRANSITION = 3;

export type Expr = "builtin" | "udf" | "unsupported";
export type Where = "early" | "late";

/** The first station that cannot run on Photon: the Project (early) or the Aggregate (late); null when everything is built in. */
export const fallbackStage = (expr: Expr, where: Where): number | null => (expr === "builtin" ? null : where === "early" ? 1 : 3);

export interface Seg {
  stage: number;
  engine: Engine;
  time: number;
}

export interface Breakdown {
  segs: Seg[];
  /** Index of the stage the transition sits in front of, or null. */
  transitionAt: number | null;
  transition: number;
  total: number;
  photonTime: number;
  /** Share of task time spent on Photon (what the query profile's Execution Details reports). */
  photonShare: number;
  /** Speed-up against the classic engine (100 / total). */
  speedup: number;
}

export function breakdown(expr: Expr, where: Where, g = GAIN): Breakdown {
  const fb = fallbackStage(expr, where);
  const segs: Seg[] = STAGES.map((s, i) => (fb === null || i < fb ? { stage: i, engine: "photon", time: s.share / g } : { stage: i, engine: "classic", time: s.share }));
  const transition = fb === null ? 0 : TRANSITION;
  const photonTime = segs.reduce((s, x) => (x.engine === "photon" ? s + x.time : s), 0);
  const total = segs.reduce((s, x) => s + x.time, 0) + transition;
  return { segs, transitionAt: fb, transition, total, photonTime, photonShare: photonTime / total, speedup: 100 / total };
}

/* â”€â”€ The cost (step 7) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

export interface Cost {
  /** Run time against classic (classic = 1). */
  time: number;
  /** Hourly rate against classic (classic = 1). */
  rate: number;
  /** time x rate. */
  cost: number;
  /** The run time at which Photon costs the same as classic. */
  breakEven: number;
}

/** `share`: fraction of the work Photon runs (0-1); `g`: its speed-up on that work; `dbu`: the Photon DBU rate against non-Photon. The node's price is split 50/50 between VM and DBUs. */
export function costOf(share: number, g: number, dbu: number): Cost {
  const time = 1 - share + share / g;
  const rateX = (1 + dbu) / 2;
  return { time, rate: rateX, cost: time * rateX, breakEven: 1 / rateX };
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const fmtX = (x: number) => `${x.toFixed(1)}×`;
