import {
  AUTOSCALE_STEPS,
  DEFAULT_LOAD,
  STATIONS,
  burstArrivals,
  inspectOf,
  simulateMorning,
  simulateWarehouse,
  viewOf,
  type MorningRun,
  type SizeId,
  type WarehouseResult,
  type WarehouseType,
} from "../service-counter";

/*
 * Lesson 12.02 · model and constants. Everything here wraps the kit's MODELLED `simulateWarehouse` / `simulateMorning` (../service-counter/estate): the numbers are modelled or
 * illustrative and the scenes say so. Documented: ~10 concurrent queries per cluster (a recommendation), the load-based autoscaling thresholds, the 5-minute and 15-minute rules, the
 * 1,000-query queue limit, serverless IWM behaviour, the 30,000 DWU maximum and the 128 concurrent queries at that size. Not documented, so illustrative: the 10-minute client timeout,
 * the burst sizes, run times per query and the speeds.
 */

export const SIZE: SizeId = "Medium";
export const SLOTS = 10;

/* ── Stations ─────────────────────────────────────────────────────────────────────────────── */

/** The dedicated pool and its door, close up (steps 1). */
export const POOL_ST = viewOf({ c0: 0, c1: 12, r0: 1, r1: 12, h: 0 }, 140);
/** The pool, the counter and the job compute side by side (steps 2 and 8). */
export const PAYOFF_ST = viewOf({ c0: 0, c1: 31, r0: 1, r1: 26, h: 0 }, 150);
export const FRONT_ST = STATIONS.front;
export const FRONT_INSPECT = inspectOf(STATIONS.front);

/* ── Timing ───────────────────────────────────────────────────────────────────────────────── */

/** Milliseconds of playhead per simulated minute, per step family. */
export const BURST_PACE = 340;
export const BURST_MIN = 45;
export const BURST_AT = 4;
export const BURST_END = Math.round(BURST_MIN * BURST_PACE) + 600;
export const ONE_PACE = 1300;
export const ONE_MIN = 6;
export const ONE_END = Math.round(ONE_MIN * ONE_PACE) + 600;
export const TRADE_PACE = 150;
export const TRADE_MIN = 110;
export const TRADE_END = Math.round(TRADE_MIN * TRADE_PACE) + 600;
export const TRADE_BURST_AT = 75;

/* ── Runs (memoised: pure functions of their inputs) ──────────────────────────────────────── */

const cache = new Map<string, unknown>();
function memo<T>(key: string, make: () => T): T {
  const hit = cache.get(key) as T | undefined;
  if (hit !== undefined) return hit;
  const made = make();
  cache.set(key, made);
  return made;
}

/** Steps 3 to 5: `dashboards` dashboards refresh together (ILLUSTRATIVE: 10 queries each, spread over 3 minutes) on one warehouse that starts at 1 cluster. */
export function burstRun(dashboards: number, type: WarehouseType, maxC: number, minC = 1): WarehouseResult {
  return memo(`burst-${dashboards}-${type}-${maxC}-${minC}`, () =>
    simulateWarehouse({
      type,
      size: SIZE,
      minClusters: minC,
      maxClusters: maxC,
      arrivals: burstArrivals({ minutes: BURST_MIN, at: BURST_AT, dashboards, queriesPerDashboard: 10, spreadMin: 3, base: 2 }),
    }),
  );
}

/** Step 2: `queries` arrive in one minute on a warehouse of exactly one cluster (nothing can be added). */
export function oneClusterRun(queries: number): WarehouseResult {
  return memo(`one-${queries}`, () =>
    simulateWarehouse({ type: "classic", size: SIZE, minClusters: 1, maxClusters: 1, arrivals: Array.from({ length: ONE_MIN }, (_, m) => (m === 1 ? queries : 0)) }),
  );
}

/** Step 7: a quiet spell, then 400 queries in two minutes (ILLUSTRATIVE): does the warehouse still stand, and what did standing cost? */
export function tradeRun(type: WarehouseType, minC: number, stopMin: number): WarehouseResult {
  return memo(`trade-${type}-${minC}-${stopMin}`, () =>
    simulateWarehouse({
      type,
      size: SIZE,
      minClusters: minC,
      maxClusters: 4,
      autoStopMin: stopMin,
      initial: "running",
      arrivals: Array.from({ length: TRADE_MIN }, (_, m) => (m < 6 ? 3 : 0) + (m >= TRADE_BURST_AT && m < TRADE_BURST_AT + 2 ? 200 : 0)),
    }),
  );
}

/** The Contoso morning (00.01's load, the dashboards on a classic Medium warehouse of 2 to `maxC` clusters). */
export function morningRun(jobs: number, users: number, maxC = 8): MorningRun {
  return memo(`morning-${jobs}-${users}-${maxC}`, () => simulateMorning({ load: { ...DEFAULT_LOAD, jobs, users }, warehouse: { maxClusters: maxC } }));
}

/* ── Readings ─────────────────────────────────────────────────────────────────────────────── */

/** Minutes with at least one query waiting. */
export const minutesQueued = (r: WarehouseResult): number => r.frames.filter((f) => f.queued > 0).length * r.stepMin;

/** Modelled DBUs burnt while nothing ran and nothing waited (the idle bill). */
export function idleDbu(r: WarehouseResult): number {
  let prev = 0;
  let idle = 0;
  for (const f of r.frames) {
    if (f.running === 0 && f.queued === 0) idle += f.dbu - prev;
    prev = f.dbu;
  }
  return idle;
}

/** Minutes spent starting from a stopped warehouse (the cold start). */
export const coldStartMin = (r: WarehouseResult): number => r.frames.filter((f) => f.state === "starting").length * r.stepMin;

/** The row of the docs' autoscaling table that a load estimate (minutes of query load) falls in: -1 below the first row. */
export const bandOf = (loadMin: number): number => AUTOSCALE_STEPS.findIndex((s) => loadMin >= s.fromMin && loadMin < s.toMin);

/** The longest the oldest waiting query had waited by minute `min`. */
export const waitSoFar = (r: WarehouseResult, min: number): number => r.frames.reduce((m, f) => (f.min <= min ? Math.max(m, f.headWaitMin) : m), 0);

/** The docs' row a backlog estimate falls in, and what it adds. */
export function addFor(loadMin: number): { band: number; add: number; text: string } {
  const band = bandOf(loadMin);
  if (band < 0) return { band, add: 0, text: "no scale-up yet" };
  const step = AUTOSCALE_STEPS[band];
  const add = step.toMin === Infinity ? step.add + Math.floor((loadMin - step.fromMin) / 15) : step.add;
  return { band, add, text: `add ${add} ${add === 1 ? "cluster" : "clusters"}` };
}

/** Hours the pool's backlog stayed above zero in the morning, from its half-hour samples. */
export const poolHoursQueued = (run: MorningRun): number => run.synapse.filter((s) => s.backlog > 0).length * 0.5;

/** The longest a dashboard query waited on the warehouse over the morning, in minutes. */
export const warehouseWait = (run: MorningRun): number => run.warehouse.maxWaitMin;

export const fmtInt = (n: number): string => Math.round(n).toLocaleString("en-US");
export const plural = (n: number, one: string, many = `${one}s`): string => `${fmtInt(n)} ${n === 1 ? one : many}`;
