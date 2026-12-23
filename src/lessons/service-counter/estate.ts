import { CEILING, DEFAULT_LOAD, HOURS, PEAK_END, PEAK_START, peakWait, simulate, type Load, type Sample } from "../migration/peak";

/*
 * Service Counter estate: the one data truth of Track 12 (12.01 warehouse-anatomy, 12.02 warehouse-scaling, 12.03 caching, 12.04 bi-serving). Typed constants and PURE functions; the parts,
 * bases and lessons read their numbers from here. Where a value comes from the Azure Databricks docs it is marked DOCS (pages read 2026-12-06); everything else is MODELLED or
 * ILLUSTRATIVE and must be labelled "modelled" / "illustrative" wherever it is shown. Never present a modelled number as measured.
 *
 * Docs read for this file: compute/sql-warehouse/{warehouse-behavior, warehouse-types, create}, sql/user/queries/{query-caching, query-profile}, optimizations/disk-cache,
 * admin/system-tables/{query-history, warehouse-events}, sql/language-manual/parameters/statement_timeout, cheat-sheet/power-bi.
 *
 * ── Sizes and types (DOCS)
 *   SIZES: SizeDef[] (the T-shirt table, 2X-Small to 5X-Large; `workers` of Standard_E8ds_v4, `driver` type, `preview` for 5X-Large) · SIZE_IDS · sizeOf(id) · workersOf(id)
 *   clerksDrawn(workers) -> min(workers, 16) bots drawn (Visual Bible 15.12), clerkCountPlate(workers) true above 16 · sizePlate(id) -> {factory, technical} ("SMALL · 4 CLERKS PER WINDOW" / "Small · 4 workers per cluster")
 *   WAREHOUSE_TYPES: Record<WarehouseType, WarehouseTypeDef> (serverless | pro | classic: where compute runs, start-up, Photon / Predictive IO / IWM, auto-stop defaults, scaling model)
 *   CLUSTER_QUERY_SLOTS (10: the DOCS say "one cluster for every 10 concurrent queries", a sizing recommendation, not a hard limit) · MAX_QUEUE (1,000) · DEFAULT_SIZE ("X-Large", the create page default)
 *   DEFAULT_SCALING {min 1, max 1} · RECYCLE_HOURS (24) · AUTOSCALE_STEPS (the classic and pro load-based thresholds) · SCALE_DOWN_QUIET_MIN (15) · QUEUE_SCALE_UP_MIN (5)
 *   STATEMENT_TIMEOUT {defaultSec 172800, scopes, note}: counted from the START OF EXECUTION, so it does not time out queue waiting
 *   autoStopOf(type) -> {defaultMin, minMin, apiMinMin?} · modelDbuPerHour(size) (MODELLED, not the price list)
 *
 * ── The warehouse simulation (MODELLED: label it "modelled" on screen)
 *   simulateWarehouse(cfg: WarehouseConfig) -> WarehouseResult {config, stepMin (0.25), frames: WarehouseFrame[], events: WarehouseEvent[], peakQueued, peakQueuedAtMin, peakClusters, maxWaitMin,
 *     p95WaitMin, finished, timedOut, rejected, totalDbu}
 *     cfg: {type, size, minClusters, maxClusters, arrivals (queries per minute), autoStopMin?, runMin? (one query on one slot, 0.5), weight? (serverless slot share, 1), clientTimeoutMin? (10),
 *     initial? ("running" | "stopped"), tailMin?, startMin?}. Classic and pro: load-based autoscaling with the DOCS thresholds; serverless: IWM (predict, admit, scale fast: only the documented
 *     behaviour, the speeds are modelled: IWM_MODEL). The timeout is the BI CLIENT's (illustrative), not a Databricks setting.
 *   warehouseFrameAt(result, min) -> WarehouseFrame · seriesOf(result, pick, everyMin?) -> number[] · flatArrivals(minutes, perMin) · burstArrivals({...}) · dashboardArrivals(minutes?, dashboards?, at?)
 *   warehouseEventRows(result, startIso?, warehouseId?) -> rows in the shape of system.compute.warehouse_events
 *   MODELLED_NOTE, ILLUSTRATIVE_NOTE, SHAPE_NOTE: the on-screen labels · fmtBytes, fmtMin, fmtSec, clock(hour)
 *
 * ── The Contoso morning (12.02; built ON ../migration/peak: same load, same chart)
 *   simulateMorning(cfg?: MorningConfig) -> MorningRun {load, synapse: Sample[] (00.01's pool at 30,000 DWU), databricks: Sample[] (00.01's split), poolQueued[] (per sample, modelled), poolPeakWait,
 *     poolPeakQueued, warehouse: WarehouseResult (the dashboards, minute 0 = 03:00), peakQueuedWarehouse, jobCompute {startHour, endHour} (the ETL job compute that ends with the job)}
 *   morningFrame(run, hour) -> {hour, sample, poolQueued, poolWait, warehouse: WarehouseFrame, jobRunning} · queuedBySample(run) -> {hour, pool, warehouse}[]
 *   MORNING_START_HOUR (3) · MORNING_MINUTES (360) · POOL_DWU_PER_QUERY · re-exports CEILING, DEFAULT_LOAD, PEAK_START, PEAK_END, HOURS and 00.01's `simulate` as `simulatePool`
 *
 * ── Caching (semantics DOCS, numbers MODELLED)
 *   resultCacheLookup(entry | null, ask) -> {hit, verdict, tier?, ms} · RESULT_CACHE_TTL_MIN (24 h) · RESULT_CACHE_HIT_MS · RESULT_CACHE_NOTES · DASHBOARD_SQL
 *   diskCacheRead(state, reads, {capacityBytes, workers?}) -> {state, bytesFromCache, bytesFromStorage, readIoCachePct, ms} · diskCacheInvalidate(state, ids) · EMPTY_DISK_CACHE · ORDERS_FILES · DISK_CACHE_NOTES
 *   sparkCache(cfg: SparkCacheConfig) -> SparkCacheResult (unified memory, LRU eviction, MEMORY_AND_DISK vs MEMORY_ONLY, pressure) · SPARK_MEMORY · SPARK_CACHE_NOTES
 *
 * ── BI serving (12.04, MODELLED meters)
 *   simulateBi(cfg: BiConfig) -> BiResult {workHappens, queriesPerView, scanGBPerQuery, pageSec, load, cacheHitPct, refreshScanGB, refreshSec, staleMin, verdict} · BI_DEFAULT · BI_MODEL · BI_TABLES (illustrative names)
 *
 * ── Shapes from the docs (values are placeholders: label "shape from the Azure Databricks docs; values are placeholders")
 *   QUERY_HISTORY_COLUMNS · QueryHistoryRow · pageViewRows(cfg?, n?) -> placeholder rows of one Power BI page view · WAREHOUSE_EVENT_COLUMNS · WAREHOUSE_EVENT_TYPES · QUERY_PROFILE_FIELDS
 */

export { CEILING, DEFAULT_LOAD, HOURS, PEAK_END, PEAK_START, simulate as simulatePool };
export type { Load, Sample };

export const MODELLED_NOTE = "modelled";
export const ILLUSTRATIVE_NOTE = "illustrative";
export const SHAPE_NOTE = "shape from the Azure Databricks docs; values are placeholders";

export const KB = 1024;
export const MB = 1024 * KB;
export const GB = 1024 * MB;
export const TB = 1024 * GB;

export const fmtBytes = (b: number): string => (b >= TB ? `${(b / TB).toFixed(1)} TB` : b >= GB ? `${(b / GB).toFixed(b >= 10 * GB ? 0 : 1)} GB` : b >= MB ? `${(b / MB).toFixed(b >= 10 * MB ? 0 : 1)} MB` : `${Math.round(b / KB)} KB`);
export const fmtMin = (m: number): string => (m < 1 ? `${Math.round(m * 60)} s` : m < 60 ? `${m.toFixed(m < 10 ? 1 : 0)} min` : `${Math.floor(m / 60)} h ${Math.round(m % 60)} min`);
export const fmtSec = (s: number): string => (s < 1 ? `${Math.round(s * 1000)} ms` : s < 120 ? `${s.toFixed(s < 10 ? 1 : 0)} s` : fmtMin(s / 60));
export const clock = (hour: number): string => {
  const total = Math.round(hour * 60);
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/* ── Sizes (DOCS: warehouse-behavior, "Sizing and cluster provisioning") ──────────────────── */

export type SizeId = "2X-Small" | "X-Small" | "Small" | "Medium" | "Large" | "X-Large" | "2X-Large" | "3X-Large" | "4X-Large" | "5X-Large";

export interface SizeDef {
  id: SizeId;
  /** Short label for tight spaces. */
  short: string;
  /** Workers per cluster (all Standard_E8ds_v4 on classic and pro). */
  workers: number;
  /** The driver's instance type on classic and pro (serverless may use different instance types for the same size: DOCS). */
  driver: string;
  /** Public Preview for pro and serverless (DOCS). */
  preview?: boolean;
}

export const WORKER_INSTANCE = "Standard_E8ds_v4";

export const SIZES: readonly SizeDef[] = [
  { id: "2X-Small", short: "2XS", workers: 1, driver: "Standard_E8ds_v4" },
  { id: "X-Small", short: "XS", workers: 2, driver: "Standard_E8ds_v4" },
  { id: "Small", short: "S", workers: 4, driver: "Standard_E16ds_v4" },
  { id: "Medium", short: "M", workers: 8, driver: "Standard_E32ds_v4" },
  { id: "Large", short: "L", workers: 16, driver: "Standard_E32ds_v4" },
  { id: "X-Large", short: "XL", workers: 32, driver: "Standard_E64ds_v4" },
  { id: "2X-Large", short: "2XL", workers: 64, driver: "Standard_E64ds_v4" },
  { id: "3X-Large", short: "3XL", workers: 128, driver: "Standard_E64ds_v4" },
  { id: "4X-Large", short: "4XL", workers: 256, driver: "Standard_E64ds_v4" },
  { id: "5X-Large", short: "5XL", workers: 512, driver: "Standard_E64ds_v4", preview: true },
];
export const SIZE_IDS: readonly SizeId[] = SIZES.map((s) => s.id);
export const DEFAULT_SIZE: SizeId = "X-Large";

export const sizeOf = (id: SizeId): SizeDef => SIZES.find((s) => s.id === id) ?? SIZES[2];
export const workersOf = (id: SizeId): number => sizeOf(id).workers;
/** Clerk bots drawn behind one window: 1, 2, 4, 8, 16, never more (Visual Bible 15.12). */
export const clerksDrawn = (workers: number): number => Math.min(16, Math.max(1, workers));
/** Sizes above Large draw 16 clerks and add a count plate. */
export const clerkCountPlate = (workers: number): boolean => workers > 16;

/** The size plate's two texts (Factory and Technical differ only in text). */
export function sizePlate(id: SizeId): { factory: string; technical: string } {
  const w = workersOf(id);
  return { factory: `${id.toUpperCase()} · ${w} ${w === 1 ? "CLERK" : "CLERKS"} PER WINDOW`, technical: `${id} · ${w} ${w === 1 ? "worker" : "workers"} per cluster` };
}

/** DOCS: "Databricks recommends one cluster for every 10 concurrent queries". The map's "about 10 at a time" is this recommendation, not a documented hard limit. */
export const CLUSTER_QUERY_SLOTS = 10;
/** DOCS: the maximum number of queries in a queue for all warehouse types. */
export const MAX_QUEUE = 1000;
export const DEFAULT_SCALING = { min: 1, max: 1 } as const;
/** DOCS: clusters running more than 24 hours are recycled; the cluster count can briefly exceed the maximum. */
export const RECYCLE_HOURS = 24;

/** DOCS: classic and pro autoscaling adds clusters from the estimated time to process all running and queued queries. */
export const AUTOSCALE_STEPS: ReadonlyArray<{ fromMin: number; toMin: number; add: number; text: string }> = [
  { fromMin: 2, toMin: 6, add: 1, text: "2 to 6 minutes of query load: add 1 cluster" },
  { fromMin: 6, toMin: 12, add: 2, text: "6 to 12 minutes: add 2 clusters" },
  { fromMin: 12, toMin: 22, add: 3, text: "12 to 22 minutes: add 3 clusters" },
  { fromMin: 22, toMin: Infinity, add: 3, text: "over 22 minutes: add 3 clusters plus 1 more for every additional 15 minutes of load" },
];
/** DOCS: "If a query waits in the queue for 5 minutes, the warehouse scales up." */
export const QUEUE_SCALE_UP_MIN = 5;
/** DOCS: "If load remains low for 15 consecutive minutes, the warehouse scales down to the minimum needed to handle the peak load from that period." */
export const SCALE_DOWN_QUIET_MIN = 15;

/** DOCS (statement_timeout): the count starts at the beginning of the statement's EXECUTION; the default and maximum are 172,800 seconds (2 days); precedence session, warehouse, workspace. */
export const STATEMENT_TIMEOUT = { defaultSec: 172800, maxSec: 172800, scopes: ["session", "warehouse", "workspace"] as const, note: "counted from the start of execution, so it does not cover time spent waiting in the queue" } as const;

/* ── Types (DOCS: warehouse-types, create) ────────────────────────────────────────────────── */

export type WarehouseType = "serverless" | "pro" | "classic";

export interface WarehouseTypeDef {
  id: WarehouseType;
  factory: string;
  /** Where the compute layer runs. */
  computeIn: "databricks" | "subscription";
  computeText: string;
  startupText: string;
  /** Typical start-up in seconds (DOCS: serverless 2 to 6 s; pro and classic about 4 minutes). */
  startupSec: number;
  startupRangeSec?: readonly [number, number];
  photon: boolean;
  predictiveIo: boolean;
  iwm: boolean;
  scaling: string;
  autoStop: { defaultMin: number; minMin: number; apiMinMin?: number };
  useFor: string;
}

export const WAREHOUSE_TYPES: Record<WarehouseType, WarehouseTypeDef> = {
  serverless: {
    id: "serverless",
    factory: "SERVERLESS COUNTER",
    computeIn: "databricks",
    computeText: "Compute runs in the Databricks account (managed capacity)",
    startupText: "typically 2 to 6 seconds",
    startupSec: 4,
    startupRangeSec: [2, 6],
    photon: true,
    predictiveIo: true,
    iwm: true,
    scaling: "Intelligent Workload Management: predict, admit, scale fast",
    autoStop: { defaultMin: 10, minMin: 5, apiMinMin: 1 },
    useFor: "ETL, business intelligence and exploratory analysis; the type Databricks recommends for most workloads",
  },
  pro: {
    id: "pro",
    factory: "PRO COUNTER",
    computeIn: "subscription",
    computeText: "Compute runs in your Azure subscription",
    startupText: "several minutes (typically about 4 minutes)",
    startupSec: 240,
    photon: true,
    predictiveIo: true,
    iwm: false,
    scaling: "Load-based autoscaling between the minimum and maximum clusters",
    autoStop: { defaultMin: 45, minMin: 10 },
    useFor: "when serverless is not available in the region, or you need custom networking to reach databases in your network",
  },
  classic: {
    id: "classic",
    factory: "CLASSIC COUNTER",
    computeIn: "subscription",
    computeText: "Compute runs in your Azure subscription",
    startupText: "several minutes (typically about 4 minutes)",
    startupSec: 240,
    photon: true,
    predictiveIo: false,
    iwm: false,
    scaling: "Load-based autoscaling between the minimum and maximum clusters",
    autoStop: { defaultMin: 45, minMin: 10 },
    useFor: "interactive exploration with entry-level performance",
  },
};

export const autoStopOf = (type: WarehouseType) => WAREHOUSE_TYPES[type].autoStop;

/** MODELLED, not the price list: DBUs per hour for one cluster grow with its node count (driver plus workers). */
export const modelDbuPerHour = (size: SizeId): number => (workersOf(size) + 1) * 2;

/* ── The warehouse simulation (MODELLED) ──────────────────────────────────────────────────── */

/** Serverless IWM speeds are MODELLED; the DOCS describe the behaviour (predict, admit, scale fast, scale down quickly keeping recent peak capacity), not the numbers. */
export const IWM_MODEL = { reactMin: 0.25, targetDrainMin: 1, quietMin: 3, startMin: 4 / 60 } as const;
/** A classic or pro cluster takes about 4 minutes to start (DOCS: warehouse start-up); we apply it to added clusters too (MODELLED). */
export const CLASSIC_START_MIN = 4;

export interface WarehouseConfig {
  type: WarehouseType;
  size: SizeId;
  minClusters: number;
  maxClusters: number;
  /** Queries arriving in each simulated minute (index 0 = the first minute). */
  arrivals: readonly number[];
  /** Idle minutes before the warehouse stops (default: the type's documented default). */
  autoStopMin?: number;
  /** MODELLED run time of one query on one slot, in minutes (default 0.5, with a deterministic spread). */
  runMin?: number;
  /** MODELLED share of a slot a query needs, as IWM predicts it (serverless only; classic and pro count one slot per query). Default 1. */
  weight?: number;
  /** ILLUSTRATIVE: the BI client gives up on a query that waited this long (Databricks' own statement timeout starts at execution). Default 10. */
  clientTimeoutMin?: number;
  /** Start running with the minimum clusters (default) or stopped (the first query pays the start-up). */
  initial?: "running" | "stopped";
  /** Minutes simulated after the last arrival minute (default 0). */
  tailMin?: number;
  /** MODELLED start-up of a cluster (default: the type's). */
  startMin?: number;
}

export interface WarehouseFrame {
  /** Minutes since the start of the simulation. */
  min: number;
  state: "stopped" | "starting" | "running";
  /** Clusters serving queries. */
  clusters: number;
  /** Clusters being started (not yet serving). */
  starting: number;
  /** Query slots serving (clusters x CLUSTER_QUERY_SLOTS). */
  slots: number;
  running: number;
  queued: number;
  arrived: number;
  finished: number;
  timedOut: number;
  rejected: number;
  /** How long the oldest waiting query has waited, in minutes. */
  headWaitMin: number;
  /** MODELLED estimate of the minutes needed to process all running and queued queries on the clusters standing or starting (the figure the docs' thresholds read). */
  loadMin: number;
  /** Slot utilisation 0 to 1. */
  busy: number;
  /** Cumulative MODELLED DBUs. */
  dbu: number;
}

export interface WarehouseEvent {
  min: number;
  type: "STARTING" | "RUNNING" | "SCALED_UP" | "SCALED_DOWN" | "STOPPING" | "STOPPED";
  clusters: number;
}

export interface WarehouseResult {
  config: Required<WarehouseConfig>;
  stepMin: number;
  frames: WarehouseFrame[];
  events: WarehouseEvent[];
  peakQueued: number;
  peakQueuedAtMin: number;
  peakClusters: number;
  maxWaitMin: number;
  p95WaitMin: number;
  finished: number;
  timedOut: number;
  rejected: number;
  totalDbu: number;
}

const STEP_MIN = 0.25;

const hashUnit = (i: number): number => (((Math.imul(i + 1, 1103515245) + 12345) >>> 0) % 1000) / 1000;

interface QueryRec {
  arrivedAt: number;
  left: number;
  work: number;
  weight: number;
}

const addFor = (loadMin: number): number => {
  const step = AUTOSCALE_STEPS.find((s) => loadMin >= s.fromMin && loadMin < s.toMin);
  if (!step) return 0;
  return step.toMin === Infinity ? step.add + Math.floor((loadMin - step.fromMin) / 15) : step.add;
};

/**
 * Run a warehouse over a minute-by-minute arrival series (MODELLED). Every simulated step is 15 seconds. A cluster serves up to CLUSTER_QUERY_SLOTS queries at a time; the rest wait in a FIFO
 * queue (at most MAX_QUEUE). Classic and pro add clusters by the DOCS rule (minutes of load: 2 to 6 add 1, 6 to 12 add 2, 12 to 22 add 3, then 3 plus 1 per further 15 minutes; a query that waited
 * 5 minutes adds one) after the type's start-up, and scale down after 15 quiet minutes to what the peak of that period needed. Serverless admits by the predicted share of a slot (`weight`), asks for
 * clusters as soon as work waits and gets them in seconds, and scales down after a short quiet spell, keeping what the recent peak needed (IWM_MODEL). The warehouse stops after `autoStopMin` idle minutes.
 */
export function simulateWarehouse(cfg: WarehouseConfig): WarehouseResult {
  const type = WAREHOUSE_TYPES[cfg.type];
  const serverless = cfg.type === "serverless";
  const minC = Math.max(1, Math.round(cfg.minClusters));
  const maxC = Math.max(minC, Math.round(cfg.maxClusters));
  const config: Required<WarehouseConfig> = {
    type: cfg.type,
    size: cfg.size,
    minClusters: minC,
    maxClusters: maxC,
    arrivals: cfg.arrivals,
    autoStopMin: cfg.autoStopMin ?? type.autoStop.defaultMin,
    runMin: cfg.runMin ?? 0.5,
    weight: serverless ? clamp(cfg.weight ?? 1, 0.1, 4) : 1,
    clientTimeoutMin: cfg.clientTimeoutMin ?? 10,
    initial: cfg.initial ?? "running",
    tailMin: cfg.tailMin ?? 0,
    startMin: cfg.startMin ?? (serverless ? IWM_MODEL.startMin : CLASSIC_START_MIN),
  };
  const dbuPerMin = modelDbuPerHour(cfg.size) / 60;
  const total = config.arrivals.length + config.tailMin;
  const steps = Math.round(total / STEP_MIN);

  let clusters = config.initial === "running" ? minC : 0;
  let pendingReady: number[] = [];
  let state: WarehouseFrame["state"] = config.initial === "running" ? "running" : "stopped";
  const queue: QueryRec[] = [];
  let running: QueryRec[] = [];
  let carry = 0;
  let arrived = 0;
  let finished = 0;
  let timedOut = 0;
  let rejected = 0;
  let idleSince = 0;
  let quietSince = 0;
  let recentPeak = 0;
  let nextEval = 0;
  let dbu = 0;
  let seq = 0;
  const waits: number[] = [];
  const frames: WarehouseFrame[] = [];
  const events: WarehouseEvent[] = config.initial === "running" ? [{ min: 0, type: "RUNNING", clusters }] : [];
  let peakQueued = 0;
  let peakQueuedAtMin = 0;
  let peakClusters = clusters;
  let maxWait = 0;

  const capacityOf = (n: number) => n * CLUSTER_QUERY_SLOTS;

  for (let k = 0; k < steps; k++) {
    const t = k * STEP_MIN;

    // 1. arrivals
    const minute = Math.min(config.arrivals.length - 1, Math.floor(t));
    carry += (config.arrivals[minute] ?? 0) * STEP_MIN;
    let n = Math.floor(carry);
    carry -= n;
    while (n-- > 0) {
      arrived++;
      if (queue.length >= MAX_QUEUE) {
        rejected++;
        continue;
      }
      const work = config.runMin * (0.6 + 0.8 * hashUnit(seq++));
      queue.push({ arrivedAt: t, left: work, work, weight: config.weight });
    }

    // 2. a stopped warehouse starts for the first query
    if (state === "stopped" && queue.length > 0) {
      state = "starting";
      pendingReady = Array.from({ length: minC }, () => t + config.startMin);
      events.push({ min: t, type: "STARTING", clusters: 0 });
    }

    // 3. started clusters begin to serve
    if (pendingReady.length > 0) {
      const ready = pendingReady.filter((at) => at <= t + 1e-9).length;
      if (ready > 0) {
        pendingReady = pendingReady.filter((at) => at > t + 1e-9);
        const was = clusters;
        clusters += ready;
        if (was === 0) {
          state = "running";
          events.push({ min: t, type: "RUNNING", clusters });
        } else events.push({ min: t, type: "SCALED_UP", clusters });
        idleSince = t;
        quietSince = t;
      }
    }

    // 4. work progresses; finished queries leave
    if (running.length > 0) {
      for (const q of running) q.left -= STEP_MIN;
      const done = running.filter((q) => q.left <= 0);
      if (done.length > 0) {
        finished += done.length;
        running = running.filter((q) => q.left > 0);
      }
    }

    // 5. clients give up on queries that waited too long
    if (queue.length > 0) {
      const keep: QueryRec[] = [];
      for (const q of queue) {
        if (t - q.arrivedAt > config.clientTimeoutMin) {
          timedOut++;
          waits.push(t - q.arrivedAt);
        } else keep.push(q);
      }
      queue.length = 0;
      queue.push(...keep);
    }

    // 6. admit from the queue (first in, first out) while there is room
    let used = running.reduce((s, q) => s + q.weight, 0);
    const cap = capacityOf(clusters);
    while (queue.length > 0 && clusters > 0 && used + queue[0].weight <= cap + 1e-9) {
      const q = queue.shift() as QueryRec;
      waits.push(t - q.arrivedAt);
      maxWait = Math.max(maxWait, t - q.arrivedAt);
      running.push(q);
      used += q.weight;
    }
    recentPeak = Math.max(recentPeak * 0.995, used);

    // 7. the load estimate the autoscaler reads
    const have = clusters + pendingReady.length;
    const workLeft = running.reduce((s, q) => s + q.left * q.weight, 0) + queue.reduce((s, q) => s + q.work * q.weight, 0);
    const loadMin = have > 0 ? workLeft / capacityOf(have) : 0;
    const headWait = queue.length > 0 ? t - queue[0].arrivedAt : 0;
    const idle = running.length === 0 && queue.length === 0;
    if (!idle) idleSince = t;

    // 8. scale up
    if (state !== "stopped" && have > 0 && have < maxC && (serverless || t >= nextEval)) {
      let add = 0;
      if (serverless) {
        if (queue.length > 0 && headWait >= IWM_MODEL.reactMin - 1e-9) {
          const needClusters = Math.ceil(workLeft / (IWM_MODEL.targetDrainMin * CLUSTER_QUERY_SLOTS));
          add = Math.max(1, needClusters - have);
        }
      } else {
        add = addFor(loadMin);
        if (add === 0 && headWait >= QUEUE_SCALE_UP_MIN) add = 1;
        nextEval = t + 1;
      }
      add = Math.min(add, maxC - have);
      for (let i = 0; i < add; i++) pendingReady.push(t + config.startMin);
    }

    // 9. scale down after a quiet spell
    const quietNeeded = serverless ? IWM_MODEL.quietMin : SCALE_DOWN_QUIET_MIN;
    const calm = serverless ? queue.length === 0 : loadMin < AUTOSCALE_STEPS[0].fromMin && queue.length === 0;
    if (!calm) quietSince = t;
    else if (clusters > minC && t - quietSince >= quietNeeded - 1e-9) {
      const needed = Math.max(minC, Math.ceil(recentPeak / CLUSTER_QUERY_SLOTS));
      if (needed < clusters) {
        clusters = needed;
        events.push({ min: t, type: "SCALED_DOWN", clusters });
      }
      quietSince = t;
      recentPeak = used;
    }

    // 10. auto-stop
    if (state === "running" && idle && t - idleSince >= config.autoStopMin - 1e-9) {
      events.push({ min: t, type: "STOPPING", clusters });
      clusters = 0;
      pendingReady = [];
      state = "stopped";
      events.push({ min: t, type: "STOPPED", clusters: 0 });
    }

    dbu += (clusters + pendingReady.length) * dbuPerMin * STEP_MIN;
    if (queue.length > peakQueued) {
      peakQueued = queue.length;
      peakQueuedAtMin = t;
    }
    peakClusters = Math.max(peakClusters, clusters);
    const slots = capacityOf(clusters);
    frames.push({
      min: t,
      state,
      clusters,
      starting: pendingReady.length,
      slots,
      running: running.length,
      queued: queue.length,
      arrived,
      finished,
      timedOut,
      rejected,
      headWaitMin: headWait,
      loadMin,
      busy: slots > 0 ? clamp(used / slots, 0, 1) : 0,
      dbu,
    });
  }

  const sorted = [...waits].sort((a, b) => a - b);
  const p95 = sorted.length > 0 ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : 0;
  const worstHead = frames.reduce((m, f) => Math.max(m, f.headWaitMin), 0);
  return { config, stepMin: STEP_MIN, frames, events, peakQueued, peakQueuedAtMin, peakClusters, maxWaitMin: Math.max(maxWait, worstHead), p95WaitMin: p95, finished, timedOut, rejected, totalDbu: dbu };
}

/** The frame at a minute (clamped to the simulated range). */
export function warehouseFrameAt(result: WarehouseResult, min: number): WarehouseFrame {
  const i = clamp(Math.round(min / result.stepMin), 0, result.frames.length - 1);
  return result.frames[i];
}

/** A series sampled every `everyMin` minutes (default 1). */
export function seriesOf(result: WarehouseResult, pick: (f: WarehouseFrame) => number, everyMin = 1): number[] {
  const out: number[] = [];
  const last = (result.frames.length - 1) * result.stepMin;
  for (let m = 0; m * everyMin <= last + 1e-9; m++) out.push(pick(warehouseFrameAt(result, m * everyMin)));
  return out;
}

export const flatArrivals = (minutes: number, perMin: number): number[] => Array.from({ length: minutes }, () => perMin);

/** `dashboards` refreshing at once at minute `at`, each sending `queriesPerDashboard` queries, spread over `spreadMin` minutes, on top of a quiet `base` per minute. */
export function burstArrivals({ minutes, at, dashboards, queriesPerDashboard, spreadMin = 1, base = 0 }: { minutes: number; at: number; dashboards: number; queriesPerDashboard: number; spreadMin?: number; base?: number }): number[] {
  const total = dashboards * queriesPerDashboard;
  return Array.from({ length: minutes }, (_, m) => base + (m >= at && m < at + spreadMin ? total / spreadMin : 0));
}

/** The 12.02 setup "Monday 9 a.m.: 200 dashboards refresh" (ILLUSTRATIVE: 10 queries per dashboard, spread over 2 minutes). */
export const dashboardArrivals = (minutes = 60, dashboards = 200, at = 5): number[] => burstArrivals({ minutes, at, dashboards, queriesPerDashboard: 10, spreadMin: 2, base: 2 });

const eventTime = (startIso: string, min: number) => new Date(Date.parse(startIso) + Math.round(min * 60_000)).toISOString();

/** Rows in the shape of `system.compute.warehouse_events` (columns: warehouse_id, event_type, cluster_count, event_time; the values here are MODELLED placeholders). */
export function warehouseEventRows(result: WarehouseResult, startIso = "2026-12-07T04:00:00.000Z", warehouseId = "bi-warehouse"): Array<{ warehouse_id: string; event_type: WarehouseEvent["type"]; cluster_count: number; event_time: string }> {
  return result.events.map((e) => ({ warehouse_id: warehouseId, event_type: e.type, cluster_count: e.clusters, event_time: eventTime(startIso, e.min) }));
}

/* ── The Contoso morning (12.02), built on the 00.01 peak model ───────────────────────────── */

export const MORNING_START_HOUR = HOURS[0];
export const MORNING_MINUTES = (HOURS[HOURS.length - 1] - HOURS[0]) * 60;
/** MODELLED: illustrative DWU-equivalents of backlog one queued dashboard query stands for, to draw the pool's queue as queries. */
export const POOL_DWU_PER_QUERY = 110;

export interface MorningConfig {
  /** 00.01's load (default DEFAULT_LOAD: 24 ETL jobs, 60 Power BI users, 30,000 DWU). */
  load?: Load;
  /** Dashboards refreshing in the window (ILLUSTRATIVE, default 200) each `refreshEveryMin` minutes at the peak, `queriesPerDashboard` queries per refresh. */
  dashboards?: number;
  queriesPerDashboard?: number;
  refreshEveryMin?: number;
  /** The dashboards' warehouse (default classic, Medium, 2 to 8 clusters). */
  warehouse?: Partial<Pick<WarehouseConfig, "type" | "size" | "minClusters" | "maxClusters" | "autoStopMin" | "runMin" | "weight" | "clientTimeoutMin" | "initial">>;
}

export interface MorningRun {
  load: Load;
  /** 00.01's morning on the dedicated pool at its size (the SAME numbers as the 00.01 chart). */
  synapse: Sample[];
  /** 00.01's morning with the workloads split (nothing shares a ceiling). */
  databricks: Sample[];
  /** Queued queries on the pool per sample (backlog / POOL_DWU_PER_QUERY, MODELLED). */
  poolQueued: number[];
  poolPeakWait: number;
  poolPeakQueued: number;
  /** The dashboards on a warehouse: minute 0 = 03:00. */
  warehouse: WarehouseResult;
  peakQueuedWarehouse: number;
  /** ETL on job compute: starts with the job and ends with it (ILLUSTRATIVE duration). */
  jobCompute: { startHour: number; endHour: number };
}

/** Arrivals per minute that follow 00.01's Power BI demand shape: the peak refresh rate inside 4 to 8 a.m., a share of it outside. */
function morningArrivals(load: Load, dashboards: number, qpd: number, refreshEveryMin: number): number[] {
  const samples = simulate(load, "databricks");
  const top = Math.max(...samples.map((s) => s.reports), 0);
  const peakRate = (dashboards * qpd) / refreshEveryMin;
  return Array.from({ length: MORNING_MINUTES }, (_, m) => {
    const idx = Math.min(samples.length - 1, Math.floor(m / 30));
    return top > 0 ? peakRate * (samples[idx].reports / top) : 0;
  });
}

export function simulateMorning(cfg: MorningConfig = {}): MorningRun {
  const load = cfg.load ?? DEFAULT_LOAD;
  const synapse = simulate(load, "synapse");
  const databricks = simulate(load, "databricks");
  const poolQueued = synapse.map((s) => Math.round(s.backlog / POOL_DWU_PER_QUERY));
  const warehouse = simulateWarehouse({
    type: "classic",
    size: "Medium",
    minClusters: 2,
    maxClusters: 8,
    ...cfg.warehouse,
    arrivals: morningArrivals(load, cfg.dashboards ?? 200, cfg.queriesPerDashboard ?? 10, cfg.refreshEveryMin ?? 30),
  });
  const etlHours = clamp(load.jobs / 8, 1, PEAK_END - PEAK_START);
  return {
    load,
    synapse,
    databricks,
    poolQueued,
    poolPeakWait: peakWait(synapse),
    poolPeakQueued: Math.max(...poolQueued),
    warehouse,
    peakQueuedWarehouse: warehouse.peakQueued,
    jobCompute: { startHour: PEAK_START, endHour: PEAK_START + etlHours },
  };
}

/** Everything the morning shows at `hour` (3 to 9): the pool's sample and queue, the warehouse frame, and whether the ETL job compute exists. */
export function morningFrame(run: MorningRun, hour: number) {
  const idx = clamp(Math.round((hour - HOURS[0]) * 2), 0, run.synapse.length - 1);
  const sample = run.synapse[idx];
  return {
    hour,
    sample,
    poolQueued: run.poolQueued[idx],
    poolWait: sample.wait,
    warehouse: warehouseFrameAt(run.warehouse, (hour - MORNING_START_HOUR) * 60),
    jobRunning: hour >= run.jobCompute.startHour && hour < run.jobCompute.endHour,
  };
}

/** Peak queued queries per half hour for the two sides (the "peak queued queries" chart). */
export function queuedBySample(run: MorningRun): Array<{ hour: number; pool: number; warehouse: number }> {
  return run.synapse.map((s, i) => {
    const from = (s.hour - MORNING_START_HOUR) * 60;
    let top = 0;
    for (const f of run.warehouse.frames) if (f.min >= from && f.min < from + 30) top = Math.max(top, f.queued);
    return { hour: s.hour, pool: run.poolQueued[i], warehouse: top };
  });
}

/* ── Caching (semantics from the DOCS, numbers MODELLED) ──────────────────────────────────── */

export const DASHBOARD_SQL = "SELECT region, SUM(revenue) AS revenue FROM contoso.gold.v_revenue_daily WHERE order_date >= '2026-11-01' GROUP BY region";

/** DOCS: both the local and the remote result caches have a 24-hour life cycle that starts at cache entry. */
export const RESULT_CACHE_TTL_MIN = 24 * 60;
/** MODELLED: how long a cached answer takes to hand over, in milliseconds. */
export const RESULT_CACHE_HIT_MS = 40;

export const RESULT_CACHE_NOTES = {
  scope: "Per cluster, for all queries through SQL warehouses: a local in-memory cache plus, on serverless only, a remote cache kept as workspace system data",
  local: "The local cache lives for the cluster's lifetime or until it is full; stopping or restarting the warehouse empties it",
  remote: "The remote result cache is serverless only and survives a warehouse stop or restart; it needs a running warehouse to be read",
  lifetime: "Both caches live 24 hours from cache entry and are invalidated when the underlying tables are updated",
  off: "SET use_cached_result = false turns it off: for testing or benchmarking only",
  profile: "A query served from the result cache has no query profile; in system.query.history, from_result_cache is TRUE and cache_origin_statement_id names the statement that filled it",
} as const;

export interface ResultCacheEntry {
  sql: string;
  /** Delta version of each table the query read, when the answer was cached. */
  versions: Readonly<Record<string, number>>;
  storedAtMin: number;
}

export type ResultCacheVerdict = "hit-local" | "hit-remote" | "miss-cold" | "miss-version" | "miss-expired" | "miss-restart" | "miss-disabled";

export interface ResultCacheAsk {
  sql: string;
  versions: Readonly<Record<string, number>>;
  nowMin: number;
  type: WarehouseType;
  /** The last minute the warehouse (re)started, if it did after the entry was stored. */
  restartedAtMin?: number;
  /** `use_cached_result` (default true). */
  useCachedResult?: boolean;
}

/** Would this query be answered from the result cache? The same query, the same table versions, within 24 hours; a restart empties the local cache (serverless keeps the remote one). */
export function resultCacheLookup(entry: ResultCacheEntry | null, ask: ResultCacheAsk): { hit: boolean; verdict: ResultCacheVerdict; tier?: "local" | "remote"; ms: number } {
  const miss = (verdict: ResultCacheVerdict) => ({ hit: false, verdict, ms: 0 });
  if (ask.useCachedResult === false) return miss("miss-disabled");
  if (!entry || entry.sql !== ask.sql) return miss("miss-cold");
  const tables = new Set([...Object.keys(entry.versions), ...Object.keys(ask.versions)]);
  for (const t of tables) if (entry.versions[t] !== ask.versions[t]) return miss("miss-version");
  if (ask.nowMin - entry.storedAtMin > RESULT_CACHE_TTL_MIN) return miss("miss-expired");
  const restarted = ask.restartedAtMin !== undefined && ask.restartedAtMin > entry.storedAtMin;
  if (restarted) return ask.type === "serverless" ? { hit: true, verdict: "hit-remote", tier: "remote", ms: RESULT_CACHE_HIT_MS * 2 } : miss("miss-restart");
  return { hit: true, verdict: "hit-local", tier: "local", ms: RESULT_CACHE_HIT_MS };
}

export const DISK_CACHE_NOTES = {
  what: "Copies of remote Parquet (and Delta) data files on each worker's local SSD, in a fast intermediate format; formerly the Delta cache or DBIO cache",
  trigger: "Automatic on the first read of a file; no code change",
  size: "At most half of the space on the local SSDs by default (spark.databricks.io.cache.maxDiskUsage configures it)",
  evict: "Least recently used, or any file change; the cache is emptied when the cluster stops or restarts",
  consistency: "Created, deleted, modified or overwritten files are detected: stale entries are invalidated automatically",
  profile: "Query history reports read_io_cache_percent: the percentage of persistent data bytes read from the IO cache",
  cacheSelect: "In SQL warehouses the CACHE SELECT command is ignored: an enhanced disk caching algorithm is used instead",
} as const;

export interface DiskCacheState {
  /** file id -> bytes cached, oldest first. */
  files: Readonly<Record<string, number>>;
  usedBytes: number;
}
export const EMPTY_DISK_CACHE: DiskCacheState = { files: {}, usedBytes: 0 };

export interface DataFile {
  id: string;
  bytes: number;
}

/** The files of `contoso.silver.orders` as 02.02 shows them: 11 live files of about 42 MB (rounded here). */
export const ORDERS_FILES: readonly DataFile[] = Array.from({ length: 11 }, (_, i) => ({ id: `part-${String(i).padStart(5, "0")}.snappy.parquet`, bytes: 42 * MB }));

/** MODELLED throughput: reading from local SSD vs from the storage account (MB per second per worker). */
const DISK_MBPS = { cache: 1500, storage: 250 } as const;

/** Read files through the disk cache. Cached files are served locally; the others come from storage and are cached while there is room (least recently used go first). */
export function diskCacheRead(state: DiskCacheState, reads: readonly DataFile[], opts: { capacityBytes: number; workers?: number }): { state: DiskCacheState; bytesFromCache: number; bytesFromStorage: number; readIoCachePct: number; ms: number } {
  const files: Record<string, number> = { ...state.files };
  let used = state.usedBytes;
  let fromCache = 0;
  let fromStorage = 0;
  for (const f of reads) {
    if (files[f.id] !== undefined) {
      fromCache += f.bytes;
      const b = files[f.id];
      delete files[f.id];
      files[f.id] = b;
      continue;
    }
    fromStorage += f.bytes;
    while (used + f.bytes > opts.capacityBytes && Object.keys(files).length > 0) {
      const oldest = Object.keys(files)[0];
      used -= files[oldest];
      delete files[oldest];
    }
    if (f.bytes <= opts.capacityBytes) {
      files[f.id] = f.bytes;
      used += f.bytes;
    }
  }
  const total = fromCache + fromStorage;
  const workers = Math.max(1, opts.workers ?? 1);
  const ms = (((fromCache / MB) / DISK_MBPS.cache + (fromStorage / MB) / DISK_MBPS.storage) / workers) * 1000;
  return { state: { files, usedBytes: used }, bytesFromCache: fromCache, bytesFromStorage: fromStorage, readIoCachePct: total > 0 ? Math.round((fromCache / total) * 100) : 0, ms };
}

/** A commit rewrote some files: their cached copies are invalid (the new files are read from storage on first use). */
export function diskCacheInvalidate(state: DiskCacheState, removedIds: readonly string[]): DiskCacheState {
  const files: Record<string, number> = { ...state.files };
  let used = state.usedBytes;
  for (const id of removedIds) {
    if (files[id] !== undefined) {
      used -= files[id];
      delete files[id];
    }
  }
  return { files, usedBytes: used };
}

/** Apache Spark's documented memory defaults (spark.memory.fraction, spark.memory.storageFraction, the reserved 300 MB). */
export const SPARK_MEMORY = { reservedMB: 300, fraction: 0.6, storageFraction: 0.5 } as const;

export const SPARK_CACHE_NOTES = {
  what: "df.cache() / persist keep a DataFrame's partitions in executor memory (cache() defaults to MEMORY_AND_DISK); you must call it, and you must unpersist it",
  lazy: "Evaluated lazily: the first action fills it",
  evict: "Least recently used; storage memory can be evicted by execution memory down to the protected storage region (spark.memory.storageFraction)",
  levels: "MEMORY_ONLY partitions that do not fit are recomputed when needed; MEMORY_AND_DISK partitions that do not fit are written to disk",
  autoscale: "When a worker is decommissioned (autoscaling), the Spark cache on it is lost and partitions are read again from source",
  serverless: "On serverless compute, df.cache() works differently from the Apache Spark cache: do not assume this model there",
  vsDisk: "For repeated reads of Parquet and Delta data Databricks recommends the automatic disk cache instead of the Spark cache",
} as const;

export type StorageLevel = "MEMORY_AND_DISK" | "MEMORY_ONLY";

export interface CachedFrame {
  name: string;
  sizeGB: number;
  /** Default MEMORY_AND_DISK, as DataFrame.cache() uses. */
  level?: StorageLevel;
}

export interface SparkCacheConfig {
  /** Executor JVM heap in GB (MODELLED; the default, 24, is illustrative). */
  heapGB?: number;
  /** DataFrames cached, oldest first. */
  cached: readonly CachedFrame[];
  /** Memory the running query needs for execution (joins, aggregates), in GB: it squeezes storage. */
  executionGB?: number;
}

export interface SparkCacheResult {
  unifiedGB: number;
  protectedGB: number;
  /** Storage memory available right now. */
  storageGB: number;
  frames: Array<{ name: string; sizeGB: number; residentGB: number; state: "pinned" | "partial" | "on-disk" | "evicted" }>;
  usedGB: number;
  evictions: number;
  /** 0 to 1: how full the unified region is (storage plus execution). */
  pressure: number;
  /** MODELLED: a heavy squeeze brings long garbage collection pauses. */
  gcRisk: boolean;
}

/** Spark's unified memory model with an LRU storage pool (MODELLED sizes). */
export function sparkCache(cfg: SparkCacheConfig): SparkCacheResult {
  const heap = cfg.heapGB ?? 24;
  const unified = Math.max(0, (heap - SPARK_MEMORY.reservedMB / 1024) * SPARK_MEMORY.fraction);
  const protectedGB = unified * SPARK_MEMORY.storageFraction;
  const exec = Math.max(0, cfg.executionGB ?? 0);
  const storage = Math.max(protectedGB, unified - exec);
  const frames: SparkCacheResult["frames"] = [];
  let free = storage;
  let evictions = 0;
  const live: Array<{ i: number; resident: number }> = [];
  cfg.cached.forEach((f, i) => {
    const level = f.level ?? "MEMORY_AND_DISK";
    frames.push({ name: f.name, sizeGB: f.sizeGB, residentGB: 0, state: level === "MEMORY_AND_DISK" ? "on-disk" : "evicted" });
    // make room by evicting the least recently cached frames
    while (f.sizeGB > free && live.length > 0) {
      const old = live.shift() as { i: number; resident: number };
      free += old.resident;
      frames[old.i].residentGB = 0;
      frames[old.i].state = (cfg.cached[old.i].level ?? "MEMORY_AND_DISK") === "MEMORY_AND_DISK" ? "on-disk" : "evicted";
      evictions++;
    }
    const fit = Math.min(f.sizeGB, free);
    if (fit > 0) {
      free -= fit;
      live.push({ i, resident: fit });
      frames[i].residentGB = fit;
      frames[i].state = fit >= f.sizeGB - 1e-9 ? "pinned" : "partial";
    }
  });
  const used = storage - free;
  const pressure = unified > 0 ? clamp((used + exec) / unified, 0, 1) : 1;
  return { unifiedGB: unified, protectedGB, storageGB: storage, frames, usedGB: used, evictions, pressure, gcRisk: pressure > 0.9 };
}

/* ── BI serving (12.04, MODELLED meters) ──────────────────────────────────────────────────── */

export const BI_TABLES = {
  /** ILLUSTRATIVE: a 2 TB fact table (the estate's gold fact table name; its real size is not 2 TB). */
  fact: "contoso.gold.fact_shipments",
  /** ILLUSTRATIVE name for the pre-aggregated gold materialized view. */
  mv: "contoso.gold.mv_shipments_daily",
  view: "contoso.gold.v_revenue_daily",
  filterColumns: ["ship_date", "region"] as const,
} as const;

export type BiMode = "directquery" | "import";
export type BiSource = "raw-fact" | "gold-mv";

export interface BiConfig {
  mode: BiMode;
  source: BiSource;
  /** Liquid clustering on the filter columns (data skipping). */
  clustered: boolean;
  /** The result cache is on (it is by default) and repeated page views repeat their queries. */
  resultCache: boolean;
  /** A warehouse of its own for BI instead of one shared with ETL and ad hoc work. */
  dedicated: boolean;
  size: SizeId;
  clusters: number;
  /** Visual queries per page load (the map: about 30). */
  visuals: number;
  /** Page views per minute across all users. */
  pageViewsPerMin: number;
  factTB: number;
  /** Import mode: minutes between scheduled refreshes. */
  refreshEveryMin: number;
}

export const BI_DEFAULT: BiConfig = {
  mode: "directquery",
  source: "raw-fact",
  clustered: false,
  resultCache: false,
  dedicated: false,
  size: "Medium",
  clusters: 1,
  visuals: 30,
  pageViewsPerMin: 6,
  factTB: 2,
  refreshEveryMin: 180,
};

/** ILLUSTRATIVE constants behind the meters. */
export const BI_MODEL = {
  /** Scan rate per worker, warm and Photon, in GB per second. */
  scanGBPerSecPerWorker: 2,
  /** Share of the fact table's bytes the visuals' columns cover. */
  columnShare: 0.05,
  /** Share left after data skipping on the filter columns (liquid clustering). */
  clusteredShare: 0.03,
  /** Size of the pre-aggregated materialized view, in GB. */
  mvGB: 4,
  mvClusteredShare: 0.25,
  /** Share of visual queries the result cache answers when it is on. */
  cacheHit: 0.6,
  /** Load other work puts on a shared warehouse (0 to 1). */
  sharedLoad: 0.35,
  /** Seconds of fixed overhead per page (planning, fetch, render). */
  overheadSec: 0.4,
  /** A page view served from Power BI's own imported model, in seconds. */
  importPageSec: 0.8,
  /** Minutes the gold materialized view lags its source after a pipeline run. */
  mvLagMin: 15,
} as const;

export interface BiResult {
  workHappens: "warehouse" | "power-bi";
  /** Queries sent to the warehouse for one page view. */
  queriesPerView: number;
  scanGBPerQuery: number;
  /** Time to draw the page, in seconds. */
  pageSec: number;
  /** Warehouse load 0 to 1.5 (above 1 the queue grows); in Import mode the average load of the scheduled refresh. */
  load: number;
  cacheHitPct: number;
  /** Import: the refresh scans this much and takes this long. */
  refreshScanGB: number;
  refreshSec: number;
  /** How old the data on the page can be, in minutes. */
  staleMin: number;
  verdict: "fast" | "slow" | "overloaded";
}

/** MODELLED meters for one Power BI page: where the work happens and what it costs the warehouse. */
export function simulateBi(cfg: BiConfig = BI_DEFAULT): BiResult {
  const raw = cfg.source === "raw-fact";
  const baseGB = raw ? cfg.factTB * 1024 * BI_MODEL.columnShare : BI_MODEL.mvGB;
  const scanGB = baseGB * (cfg.clustered ? (raw ? BI_MODEL.clusteredShare : BI_MODEL.mvClusteredShare) : 1);
  const throughput = workersOf(cfg.size) * Math.max(1, cfg.clusters) * BI_MODEL.scanGBPerSecPerWorker;
  if (cfg.mode === "import") {
    const refreshSec = baseGB / throughput;
    return {
      workHappens: "power-bi",
      queriesPerView: 0,
      scanGBPerQuery: 0,
      pageSec: BI_MODEL.importPageSec,
      load: clamp(refreshSec / (Math.max(1, cfg.refreshEveryMin) * 60), 0, 1.5),
      cacheHitPct: 0,
      refreshScanGB: baseGB,
      refreshSec,
      staleMin: cfg.refreshEveryMin / 2 + (raw ? 0 : BI_MODEL.mvLagMin),
      verdict: "fast",
    };
  }
  const hit = cfg.resultCache ? BI_MODEL.cacheHit : 0;
  const viewScan = cfg.visuals * scanGB * (1 - hit);
  const alone = viewScan / throughput + BI_MODEL.overheadSec;
  const other = cfg.dedicated ? 0 : BI_MODEL.sharedLoad;
  const own = (cfg.pageViewsPerMin * viewScan) / (throughput * 60);
  const load = clamp(own + other, 0, 1.5);
  const pageSec = alone / (1 - Math.min(load, 0.75));
  return {
    workHappens: "warehouse",
    queriesPerView: cfg.visuals,
    scanGBPerQuery: scanGB,
    pageSec,
    load,
    cacheHitPct: Math.round(hit * 100),
    refreshScanGB: 0,
    refreshSec: 0,
    staleMin: raw ? 0 : BI_MODEL.mvLagMin,
    verdict: load > 1 || pageSec > 60 ? "overloaded" : pageSec > 5 ? "slow" : "fast",
  };
}

/* ── Shapes from the docs ─────────────────────────────────────────────────────────────────── */

export interface DocColumn {
  name: string;
  type: string;
  description: string;
}

/** `system.query.history` (DOCS: admin/system-tables/query-history; records typically available within one hour; by default only admins can read it). The columns lessons show. */
export const QUERY_HISTORY_COLUMNS: readonly DocColumn[] = [
  { name: "statement_id", type: "string", description: "The ID that uniquely identifies the execution of the statement" },
  { name: "workspace_id", type: "string", description: "The ID of the workspace where the query was run" },
  { name: "execution_status", type: "string", description: "FINISHED, FAILED or CANCELED" },
  { name: "compute", type: "struct", description: "The type of compute (WAREHOUSE, SERVERLESS_COMPUTE, CLASSIC_COMPUTE) and the warehouse_id when it is a warehouse" },
  { name: "executed_by", type: "string", description: "The email address or username of the user who ran the statement" },
  { name: "statement_text", type: "string", description: "Text of the SQL statement; <REDACTED> unless you are an account admin or in databricks_pii_access" },
  { name: "statement_type", type: "string", description: "The statement type, for example SELECT, INSERT, COPY" },
  { name: "client_application", type: "string", description: "The client that ran the statement, for example Databricks SQL Editor, Tableau or Power BI" },
  { name: "client_driver", type: "string", description: "The connector used, for example the Databricks ODBC Driver" },
  { name: "cache_origin_statement_id", type: "string", description: "For results fetched from cache, the statement that first put the result there; otherwise the statement's own ID" },
  { name: "total_duration_ms", type: "bigint", description: "Total execution time in milliseconds (excluding result fetch time)" },
  { name: "waiting_for_compute_duration_ms", type: "bigint", description: "Time spent waiting for compute resources to be provisioned" },
  { name: "waiting_at_capacity_duration_ms", type: "bigint", description: "Time spent waiting in the queue for available compute capacity" },
  { name: "execution_duration_ms", type: "bigint", description: "Time spent executing the statement" },
  { name: "compilation_duration_ms", type: "bigint", description: "Time spent loading metadata and optimizing the statement" },
  { name: "result_fetch_duration_ms", type: "bigint", description: "Time spent fetching the results after execution finished" },
  { name: "start_time", type: "timestamp", description: "The time Databricks received the request" },
  { name: "end_time", type: "timestamp", description: "The time the execution ended, excluding result fetch" },
  { name: "read_files", type: "bigint", description: "The number of files read after pruning" },
  { name: "pruned_files", type: "bigint", description: "The number of pruned files" },
  { name: "read_bytes", type: "bigint", description: "Total size of data read by the statement in bytes" },
  { name: "read_io_cache_percent", type: "int", description: "The percentage of bytes of persistent data read from the IO cache" },
  { name: "from_result_cache", type: "boolean", description: "TRUE means the statement result was fetched from the cache" },
  { name: "spilled_local_bytes", type: "bigint", description: "Size of data temporarily written to disk while executing the statement" },
  { name: "produced_rows", type: "bigint", description: "Total number of rows returned by the statement" },
  { name: "query_source", type: "struct", description: "The Databricks entities involved, such as jobs, notebooks, dashboards or alerts" },
];

export interface QueryHistoryRow {
  statement_id: string;
  execution_status: "FINISHED" | "FAILED" | "CANCELED";
  compute: { type: "WAREHOUSE"; warehouse_id: string };
  executed_by: string;
  statement_type: "SELECT";
  client_application: string;
  client_driver: string;
  total_duration_ms: number;
  waiting_for_compute_duration_ms: number;
  waiting_at_capacity_duration_ms: number;
  execution_duration_ms: number;
  compilation_duration_ms: number;
  read_bytes: number;
  read_io_cache_percent: number;
  from_result_cache: boolean;
  spilled_local_bytes: number;
  start_time: string;
}

/** Placeholder rows of ONE Power BI page view (one SELECT per visual) as `system.query.history` would list them; the durations come from the BI model (MODELLED). */
export function pageViewRows(cfg: BiConfig = BI_DEFAULT, n: number = cfg.visuals): QueryHistoryRow[] {
  const res = simulateBi(cfg);
  const per = res.scanGBPerQuery * GB;
  return Array.from({ length: n }, (_, i): QueryHistoryRow => {
    const cached = cfg.resultCache && cfg.mode === "directquery" && hashUnit(i + 7) < BI_MODEL.cacheHit;
    const exec = cached ? RESULT_CACHE_HIT_MS : Math.round(res.pageSec * 1000 * (0.7 + 0.6 * hashUnit(i)));
    return {
      statement_id: `01f0a1b2-0000-0000-0000-${String(i + 1).padStart(12, "0")}`,
      execution_status: "FINISHED",
      compute: { type: "WAREHOUSE", warehouse_id: cfg.dedicated ? "bi-warehouse" : "shared-warehouse" },
      executed_by: "powerbi-service@contoso.com",
      statement_type: "SELECT",
      client_application: "Power BI",
      client_driver: "Databricks ODBC Driver",
      total_duration_ms: exec + 120,
      waiting_for_compute_duration_ms: 0,
      waiting_at_capacity_duration_ms: res.load > 1 ? Math.round(res.pageSec * 300) : 0,
      execution_duration_ms: exec,
      compilation_duration_ms: 120,
      read_bytes: cached ? 0 : Math.round(per),
      read_io_cache_percent: cached ? 0 : cfg.clustered ? 70 : 20,
      from_result_cache: cached,
      spilled_local_bytes: 0,
      start_time: `2026-12-07T08:00:${String(Math.floor(i / 2)).padStart(2, "0")}.000+00:00`,
    };
  });
}

/** `system.compute.warehouse_events` (DOCS: admin/system-tables/warehouse-events): one row each time a warehouse starts, stops, runs, scales up or down. */
export const WAREHOUSE_EVENT_COLUMNS: readonly DocColumn[] = [
  { name: "warehouse_id", type: "string", description: "The ID of the SQL warehouse the event is related to" },
  { name: "event_type", type: "string", description: "SCALED_UP, SCALED_DOWN, STOPPING, RUNNING, STARTING or STOPPED" },
  { name: "cluster_count", type: "integer", description: "The number of clusters that are actively running" },
  { name: "event_time", type: "timestamp", description: "When the event took place, in UTC" },
];
export const WAREHOUSE_EVENT_TYPES: readonly WarehouseEvent["type"][] = ["STARTING", "RUNNING", "SCALED_UP", "SCALED_DOWN", "STOPPING", "STOPPED"];

/** The query profile (DOCS: sql/user/queries/query-profile), as sections and the fields in them. Opened from Query History; needs ownership of the query or CAN MONITOR on the warehouse. */
export const QUERY_PROFILE_FIELDS: ReadonlyArray<{ section: string; fields: readonly string[]; note?: string }> = [
  { section: "Query summary", fields: ["Query status: Queued, Running, Finished, Failed or Cancelled", "ID (UUID)", "Query statement", "Query source", "Query wall-clock duration"], note: "wall-clock = scheduling, query optimization and file pruning, then execution" },
  { section: "Metrics", fields: ["Aggregated task time (across all cores of all nodes)", "Input / Output (IO): data read and written", "Bytes spilled to disk (a sign the warehouse size may be too small)", "Percent of data pruned while scanning"] },
  { section: "Operator graph (DAG)", fields: ["Time spent", "Memory peak", "Rows", "Scan, Join, Union, Shuffle, Hash / Sort, Filter"], note: "Top operators panel lists the longest-running operators; verbose mode shows hidden operations" },
  { section: "Not available", fields: ["Queries answered from the query cache have no query profile"], note: "change the query trivially (for example the LIMIT) to bypass the cache" },
];
