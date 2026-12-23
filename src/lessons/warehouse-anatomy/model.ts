import { burstArrivals, fmtMin, modelDbuPerHour, simulateWarehouse, warehouseFrameAt, workersOf, type SizeId, type WarehouseFrame, type WarehouseResult, type WarehouseType } from "../service-counter";

/*
 * Lesson 12.01 · Anatomy of a SQL Warehouse: the scenarios of the scenes. Sizes, types, auto-stop defaults and the 10-queries-per-cluster recommendation come from the Azure Databricks docs through the
 * Service Counter kit (`SIZES`, `WAREHOUSE_TYPES`, `simulateWarehouse`). Everything timed here is MODELLED and labelled so on screen: the heavy query's run time (an Amdahl-style curve from an illustrative
 * 24 worker-minutes with 10% serial work), the start-up bars, the crowd of 40 or 50 queries, the DBU figures. Pure functions, cached per input.
 */

/** Sizes the size control offers (the kit's table has ten; these six show 1, 4, 8, 16, 32 and 256 workers). */
export const PICK_SIZES: readonly SizeId[] = ["2X-Small", "Small", "Medium", "Large", "X-Large", "4X-Large"];
export const SIZE_LABEL: Record<string, string> = { "2X-Small": "2XS", Small: "S", Medium: "M", Large: "L", "X-Large": "XL", "4X-Large": "4XL" };

/* ── The heavy query (steps 2 and 6): MODELLED ────────────────────────────────────────────── */

/** ILLUSTRATIVE: one heavy report query needs 24 minutes of one worker's time. */
export const HEAVY_WORKER_MIN = 24;
/** MODELLED: a tenth of the query cannot be split across workers. */
export const HEAVY_SERIAL = 0.1;
export const heavyMin = (size: SizeId): number => HEAVY_WORKER_MIN * (HEAVY_SERIAL + (1 - HEAVY_SERIAL) / workersOf(size));
/** MODELLED DBUs the one query burns while it runs on one cluster. */
export const heavyDbu = (size: SizeId): number => (modelDbuPerHour(size) * heavyMin(size)) / 60;

/** The kit's deterministic spread gives the first query 0.6 + 0.8 x 0.59 = 1.072 times its nominal run time. */
const FIRST_QUERY_SPREAD = 1.072;

const cache = new Map<string, WarehouseResult>();
const memo = (key: string, make: () => WarehouseResult): WarehouseResult => {
  const hit = cache.get(key);
  if (hit) return hit;
  const made = make();
  cache.set(key, made);
  return made;
};

/** One heavy query on `clusters` clusters of `size`: the simulation of the single query. */
export function slowRun(size: SizeId, clusters = 1): WarehouseResult {
  return memo(`slow-${size}-${clusters}`, () => {
    const minutes = Math.ceil(heavyMin(size)) + 2;
    return simulateWarehouse({ type: "classic", size, minClusters: clusters, maxClusters: clusters, arrivals: [1, ...Array.from({ length: minutes - 1 }, () => 0)], runMin: heavyMin(size) / FIRST_QUERY_SPREAD });
  });
}

/** The minute the one query finished (from the simulation's frames). */
export function doneMin(result: WarehouseResult): number {
  const f = result.frames.find((fr) => fr.finished >= 1);
  return f ? f.min : result.frames.length * result.stepMin;
}

/* ── A crowd of queries at once (steps 3 and 6): MODELLED ─────────────────────────────────── */

/** `queries` short queries arrive together on `clusters` fixed clusters of `size` (no autoscaling: min = max). Short queries use a few workers, so size does not change their run time (modelled). */
export function crowdRun(queries: number, clusters: number, size: SizeId = "Small", runMin = 0.5, minutes = 8): WarehouseResult {
  return memo(`crowd-${queries}-${clusters}-${size}-${runMin}-${minutes}`, () =>
    simulateWarehouse({ type: "classic", size, minClusters: clusters, maxClusters: clusters, arrivals: burstArrivals({ minutes, at: 0, dashboards: queries, queriesPerDashboard: 1, spreadMin: 1 }), runMin }),
  );
}

/* ── Auto-stop (step 5): MODELLED ─────────────────────────────────────────────────────────── */

export interface IdleRun {
  result: WarehouseResult;
  /** The last minute a query was running or waiting. */
  lastBusyMin: number;
  /** The minute the warehouse stopped (undefined if it did not within the run). */
  stoppedAtMin: number | undefined;
  /** MODELLED DBUs billed between the last query and the stop. */
  idleDbu: number;
}

export const IDLE_MINUTES = 55;

/** Six queries a minute for five minutes on a Small warehouse (one cluster), then silence; the warehouse stops after `stopMin` idle minutes. The quiet minutes are explicit zeros: the kit repeats the last arrival minute through `tailMin`. */
export function idleRun(type: WarehouseType, stopMin: number): IdleRun {
  const result = memo(`idle-${type}-${stopMin}`, () =>
    simulateWarehouse({ type, size: "Small", minClusters: 1, maxClusters: 1, arrivals: Array.from({ length: IDLE_MINUTES }, (_, m) => (m < 5 ? 6 : 0)), autoStopMin: stopMin, runMin: 0.5 }),
  );
  let last = 0;
  result.frames.forEach((f) => {
    if (f.running > 0 || f.queued > 0) last = f.min;
  });
  const stop = result.events.find((e) => e.type === "STOPPED")?.min;
  const end = warehouseFrameAt(result, stop ?? result.frames.length * result.stepMin);
  const idleDbu = Math.max(0, end.dbu - warehouseFrameAt(result, last).dbu);
  return { result, lastBusyMin: last, stoppedAtMin: stop, idleDbu };
}

/** Minutes the warehouse has been idle at a frame (0 while busy or stopped). */
export function idleSince(run: IdleRun, frame: WarehouseFrame): number {
  if (frame.state !== "running") return 0;
  return Math.max(0, frame.min - run.lastBusyMin);
}

export const fmtDbu = (v: number): string => (v < 10 ? v.toFixed(1) : String(Math.round(v)));
export { fmtMin };
