import { GB, KB, MB, SPARK_DEFAULTS, TB, fmtSize, hashDest, makespan, schedule } from "../spark-floor/model";
import { PLANS } from "../query-engine/plans";
import { FILES as REAL_FILES, LAST_VERSION, liveAt } from "../ledger-room/story";

/*
 * Tuning shop: the ONE data truth of Track 11 (11.01 Small files, 11.02 Data skipping, 11.03 Data layout, 11.04 Data skew).
 * Typed constants and PURE functions (no React). Sizes are bytes, durations are ms.
 *
 * LABELS. Anything invented is ILLUSTRATIVE (a scenario or a made-up table) or MODELLED (a cost or latency function): say so on screen.
 * Taken from the docs (learn.microsoft.com/azure/databricks, read for this kit): the 32-column statistics default (`delta.dataSkippingNumIndexedCols`),
 * `OPTIMIZE` history metric names, `spark.databricks.delta.optimize.maxFileSize` (1 GB), the autotuned target (256 MB below 2.56 TB; about 4,096 files
 * per TB), optimized writes / auto compaction / predictive optimization behaviour, liquid clustering rules (up to 4 keys, `CLUSTER BY AUTO`, no partitioning
 * or ZORDER together, keys changed without rewriting), the partitioning guidance (do not partition below 1 TB; at least 1 GB per partition).
 * REAL (captured): `REAL_SKEW` (the Track 04 AQE skew run, Spark 4.3.0 local) and `realStats()` (the Track 02 orders table per-file stats).
 *
 * 11.01 small files
 *   SMALL (the illustrative landing scenario: 250 micro-batches x 200 files = 50,000 files) · smallFileSizes(n?, avg?, seed?) -> sizes · SMALL_SIZES
 *   readLatency(files, bytes, opts?) -> {listMs, openMs, scanMs, totalMs, overheadShare}   MODELLED (READ_MODEL holds the constants)
 *   optimize(sizes, targetBytes?, opts?) -> {added[], removed[], untouched[], metrics (OPTIMIZE result names), history (DESCRIBE HISTORY names), commit (action counts), before, after}
 *   OPTIMIZE_RESULT_METRICS / OPTIMIZE_HISTORY_METRICS (names + descriptions) · commitPreview(result) -> placeholder log lines (label them)
 *   TARGETS {autotune 256 MB, optimizeMaxFile 1 GB, autoCompactTrue 128 MB, optimizeWriteTrue 128 MB} · PREVENTION (what each toggle does and prevents)
 *   landing(mode, batches?) -> {filesWritten, filesLive, compactionCommits, notes}   MODELLED · maintenancePlan(sizes) -> what predictive optimization schedules
 *   mergeRewrite(tableBytes, fileBytes, locations?) / fileSizeTradeoff(tableBytes, fileBytes) -> MERGE rewrite bytes vs read overhead   MODELLED
 * 11.02 data skipping
 *   TABLE_COLUMNS (45 columns; column 40 is `loyalty_tier`) · STATS_DEFAULT_COLS (32) · hasStats(col, numIndexedCols?) · makeSkipTable(layout "date"|"grid"|"random", n?, seed?) -> SkipFile[]
 *   prune(files, preds, opts?) -> {kept, skipped, filesRead, bytesRead, noStats, why(id)} · FILTERS (presets) · statsJson(file, cols?) · profileRows(result)
 *   realStats() -> the REAL per-file stats of contoso.silver.orders
 * 11.03 data layout
 *   BIG (one 1 TB table, illustrative: 4,096 files of 256 MB, 730 days, 1,000,000 customers) · QUERIES · WORKLOADS (the three Predict workloads)
 *   filesScanned(spec {layout, keys?, stale?}, query) -> {files, total, bytes, rooms, note}   MODELLED · autoKeys(mix) -> keys chosen from query patterns (CLUSTER BY AUTO)
 *   workloadFiles(spec, workload) · maintenance(layout, event, newBytes?) -> bytes rewritten for append / changeKeys   MODELLED · ROOMS · LAYOUT_FACTS (docs rules)
 * 11.04 data skew
 *   SKEW (200 partitions, one key with 40% of the rows; 40 GB MODELLED) · skewSizes(opts?) -> {sizes, hot, total, kind} · TASK_MODEL · taskTimes(sizes) · spillOf(size)
 *   skewStats(sizes) -> {median, max, ratio, durationRatio, spilledTasks, spillBytes, stageMs, durations} · progressAt(durations, tMs) -> {done, running, total}
 *   histogram(values, bins?) · summaryTable(sizes) (Spark UI task summary rows) · FIXES · aqePieces(hotBytes) · applyFix(id, base, opts?) -> {ok, sizes, stats, extras, pieces, destinations, reason}
 *   REAL_SKEW (captured: hot 722,652 B vs median 35,080 B, 20 partitions, split 4 ways)
 * Formatting: fmtCount(n) · fmtMs(ms) · fmtBytes(b) (binary units, as Spark confs) · sum(xs) · rng(seed)
 */

export { KB, MB, GB, TB };
export const fmtBytes = fmtSize;
export const fmtCount = (n: number): string => Math.round(n).toLocaleString("en-US");
export const fmtMs = (ms: number): string => {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const s = ms / 1000;
  if (s < 60) return `${Number(s.toFixed(s < 10 ? 1 : 0))} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${Math.round(s - m * 60)} s`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
};

/** Small seeded PRNG (mulberry32): the same seed always gives the same numbers. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);
const maxOf = (xs: readonly number[]): number => xs.reduce((m, v) => Math.max(m, v), 0);
const minOf = (xs: readonly number[]): number => xs.reduce((m, v) => Math.min(m, v), Infinity);

/* ══ 11.01 · Small files and OPTIMIZE ═════════════════════════════════════════════════════════ */

/** ILLUSTRATIVE scenario: label it "illustrative scenario" on screen. Qlik Replicate writes change files; a streaming job lands them. */
export const SMALL = {
  table: "contoso.bronze.orders",
  scenario: "Illustrative scenario: Qlik Replicate writes change files to ADLS and a streaming job lands them in Delta every minute.",
  batches: 250,
  /** A micro-batch that shuffles into 200 partitions writes up to one small file per partition. */
  filesPerBatch: 200,
  files: 50_000,
  avgBytes: 400 * KB,
  cause: "Every micro-batch writes up to 200 tiny files (one per shuffle partition), and a micro-batch runs every minute.",
} as const;

/** Sizes of n small files (mean `avg`, 40% to 160% of it), deterministic. */
export function smallFileSizes(n: number = SMALL.files, avg: number = SMALL.avgBytes, seed = 11): number[] {
  const r = rng(seed);
  return Array.from({ length: n }, () => Math.round(avg * (0.4 + 1.2 * r())));
}
export const SMALL_SIZES: readonly number[] = smallFileSizes();

/** Targets the docs name (file size a layout operation aims at). */
export const TARGETS = {
  /** Autotuned target for tables below 2.56 TB (grows to 1 GB at 10 TB). */
  autotune: 256 * MB,
  /** `spark.databricks.delta.optimize.maxFileSize` default (docs). */
  optimizeMaxFile: GB,
  /** Auto compaction `true`: 128 MB, no dynamic sizing. */
  autoCompactTrue: 128 * MB,
  /** Optimized writes `true`: 128 MB. */
  optimizeWriteTrue: 128 * MB,
} as const;

/** MODELLED read latency constants: label every number "modelled". */
export const READ_MODEL = {
  /** Cores that read in parallel (4 workers x 8 cores, as the Spark floor). */
  slots: 32,
  /** Listing cost per 1,000 files (one metadata call each page). */
  listMsPerKFiles: 40,
  /** Open a file: request round trip plus reading its footer. */
  openMsPerFile: 18,
  /** Throughput of one core scanning data. */
  scanMBps: 160,
} as const;

export interface ReadLatency {
  listMs: number;
  openMs: number;
  scanMs: number;
  totalMs: number;
  /** Share of the total that is NOT reading data (listing and opening). */
  overheadShare: number;
}

/** MODELLED: latency of one scan of `files` files holding `bytes`: listing + opening (per file) + scanning (per byte), parallel over the slots. */
export function readLatency(files: number, bytes: number, opts: { slots?: number } = {}): ReadLatency {
  const slots = opts.slots ?? READ_MODEL.slots;
  const listMs = (files / 1000) * READ_MODEL.listMsPerKFiles;
  const openMs = (files * READ_MODEL.openMsPerFile) / slots;
  const scanMs = ((bytes / MB / READ_MODEL.scanMBps) * 1000) / slots;
  const totalMs = listMs + openMs + scanMs;
  return { listMs, openMs, scanMs, totalMs, overheadShare: totalMs > 0 ? (listMs + openMs) / totalMs : 0 };
}

export interface FileSizeStats {
  min: number;
  max: number;
  avg: number;
  totalFiles: number;
  totalSize: number;
}

export const sizeStats = (sizes: readonly number[]): FileSizeStats => ({
  min: sizes.length ? minOf(sizes) : 0,
  max: maxOf(sizes),
  avg: sizes.length ? Math.round(sum(sizes) / sizes.length) : 0,
  totalFiles: sizes.length,
  totalSize: sum(sizes),
});

const pct = (sorted: readonly number[], p: number): number => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] : 0);

/** The names `OPTIMIZE` returns as a row (shape recalled from the OPTIMIZE result; the docs say it returns min/max/total stats for files removed and added). */
export interface OptimizeMetrics {
  numFilesAdded: number;
  numFilesRemoved: number;
  filesAdded: FileSizeStats;
  filesRemoved: FileSizeStats;
  partitionsOptimized: number;
  numBatches: number;
  totalConsideredFiles: number;
  totalFilesSkipped: number;
}

/** The `operationMetrics` of the OPTIMIZE commit in `DESCRIBE HISTORY` (names verified in the docs: "Table history schema and operation metrics"). */
export interface OptimizeHistoryMetrics {
  numAddedFiles: number;
  numRemovedFiles: number;
  numAddedBytes: number;
  numRemovedBytes: number;
  minFileSize: number;
  p25FileSize: number;
  p50FileSize: number;
  p75FileSize: number;
  maxFileSize: number;
}

export interface OptimizeResult {
  targetBytes: number;
  /** Sizes of the files OPTIMIZE wrote (one per bin of at least two files). */
  added: number[];
  /** Sizes of the files it rewrote (each gets a `remove` action). */
  removed: number[];
  /** Files it left alone (at or above the minimum size, or alone in their bin). */
  untouched: number[];
  before: FileSizeStats;
  after: FileSizeStats;
  metrics: OptimizeMetrics;
  history: OptimizeHistoryMetrics;
  /** The commit: one `remove` per rewritten file, one `add` per new file, one `commitInfo`. OPTIMIZE adds and removes carry `dataChange: false`. */
  commit: { operation: "OPTIMIZE"; removes: number; adds: number; commitInfoLines: 1; lines: number; dataChange: false };
}

/**
 * MODELLED bin-packing: files smaller than `minFileBytes` (default: the target) are packed, in order, into bins of at most `targetBytes`; every bin of
 * two or more files becomes one new file. Running it again on its own output changes nothing (OPTIMIZE bin-packing is idempotent).
 */
export function optimize(sizes: readonly number[], targetBytes: number = TARGETS.autotune, opts: { minFileBytes?: number } = {}): OptimizeResult {
  const minFile = opts.minFileBytes ?? targetBytes;
  const added: number[] = [];
  const removed: number[] = [];
  const untouched: number[] = [];
  let bin: number[] = [];
  let binBytes = 0;
  const flush = () => {
    if (bin.length >= 2) {
      added.push(binBytes);
      for (const s of bin) removed.push(s);
    } else for (const s of bin) untouched.push(s);
    bin = [];
    binBytes = 0;
  };
  for (const s of sizes) {
    if (s >= minFile) {
      untouched.push(s);
      continue;
    }
    if (bin.length && binBytes + s > targetBytes) flush();
    bin.push(s);
    binBytes += s;
  }
  flush();
  const sorted = [...added].sort((a, b) => a - b);
  const filesAdded = sizeStats(added);
  const filesRemoved = sizeStats(removed);
  return {
    targetBytes,
    added,
    removed,
    untouched,
    before: sizeStats(sizes),
    after: sizeStats([...untouched, ...added]),
    metrics: {
      numFilesAdded: added.length,
      numFilesRemoved: removed.length,
      filesAdded,
      filesRemoved,
      partitionsOptimized: 1,
      numBatches: 1,
      totalConsideredFiles: sizes.length,
      totalFilesSkipped: untouched.length,
    },
    history: {
      numAddedFiles: added.length,
      numRemovedFiles: removed.length,
      numAddedBytes: filesAdded.totalSize,
      numRemovedBytes: filesRemoved.totalSize,
      minFileSize: sorted[0] ?? 0,
      p25FileSize: pct(sorted, 0.25),
      p50FileSize: pct(sorted, 0.5),
      p75FileSize: pct(sorted, 0.75),
      maxFileSize: sorted[sorted.length - 1] ?? 0,
    },
    commit: { operation: "OPTIMIZE", removes: removed.length, adds: added.length, commitInfoLines: 1, lines: removed.length + added.length + 1, dataChange: false },
  };
}

/** Names and meaning of the OPTIMIZE result columns (the docs say the result carries file statistics for the files removed and added). */
export const OPTIMIZE_RESULT_METRICS: ReadonlyArray<{ name: string; description: string }> = [
  { name: "numFilesAdded", description: "Files the command wrote" },
  { name: "numFilesRemoved", description: "Small files it replaced (each one gets a remove action)" },
  { name: "filesAdded", description: "min, max, avg, totalFiles, totalSize of the files written" },
  { name: "filesRemoved", description: "min, max, avg, totalFiles, totalSize of the files replaced" },
  { name: "partitionsOptimized", description: "Partitions the run worked on" },
  { name: "numBatches", description: "Batches the work was split into" },
  { name: "totalConsideredFiles", description: "Files the command looked at" },
  { name: "totalFilesSkipped", description: "Files it left alone" },
];

/** `operationMetrics` keys of an OPTIMIZE commit in DESCRIBE HISTORY (docs: Table history schema and operation metrics). */
export const OPTIMIZE_HISTORY_METRICS: ReadonlyArray<{ name: keyof OptimizeHistoryMetrics; description: string }> = [
  { name: "numAddedFiles", description: "The number of files added" },
  { name: "numRemovedFiles", description: "The number of files optimized" },
  { name: "numAddedBytes", description: "The number of bytes added after the table was optimized" },
  { name: "numRemovedBytes", description: "The number of bytes removed" },
  { name: "minFileSize", description: "The size of the smallest file after the table was optimized" },
  { name: "p25FileSize", description: "The size of the 25th percentile file after the table was optimized" },
  { name: "p50FileSize", description: "The median file size after the table was optimized" },
  { name: "p75FileSize", description: "The size of the 75th percentile file after the table was optimized" },
  { name: "maxFileSize", description: "The size of the largest file after the table was optimized" },
];

/** A few log lines of the OPTIMIZE commit with PLACEHOLDER paths and times (say "shape from the Delta protocol and docs; values are placeholders"). */
export function commitPreview(res: OptimizeResult, removeShown = 2, addShown = 1): string[] {
  const lines: string[] = [];
  for (let i = 0; i < Math.min(removeShown, res.removed.length); i++) lines.push(JSON.stringify({ remove: { path: `part-${String(i).padStart(5, "0")}-<id>.snappy.parquet`, deletionTimestamp: 1767225600000, dataChange: false, size: res.removed[i] } }));
  for (let i = 0; i < Math.min(addShown, res.added.length); i++) lines.push(JSON.stringify({ add: { path: `part-${String(i).padStart(5, "0")}-<id>.zstd.parquet`, modificationTime: 1767225600000, dataChange: false, size: res.added[i] } }));
  lines.push(JSON.stringify({ commitInfo: { operation: "OPTIMIZE", operationParameters: { auto: false, predicate: "[]", zOrderBy: "[]" }, operationMetrics: res.history } }));
  return lines;
}

/* ── Prevention: optimized writes, auto compaction, predictive optimization (docs: Control data file size, Predictive optimization) ── */

export type PreventionId = "optimizedWrites" | "autoCompaction" | "predictiveOptimization";

export interface PreventionInfo {
  id: PreventionId;
  factory: string;
  real: string;
  /** Table property and Spark setting that control it (as the docs print them). */
  setting: string;
  when: string;
  prevents: string;
  /** What it does not do. */
  limit: string;
}

export const PREVENTION: Record<PreventionId, PreventionInfo> = {
  optimizedWrites: {
    id: "optimizedWrites",
    factory: "Fewer envelopes at the door",
    real: "Optimized writes",
    setting: "table property autoOptimize.optimizeWrite · Spark setting spark.databricks.delta.optimizeWrite.enabled",
    when: "While the write runs: data is shuffled before it is written so each task writes fewer, larger files (target 128 MB when true).",
    prevents: "Writing many tiny files in the first place, most useful on partitioned tables.",
    limit: "The extra shuffle can add write latency. Already on by default for MERGE, and for CTAS and INSERT on SQL warehouses.",
  },
  autoCompaction: {
    id: "autoCompaction",
    factory: "A small press after every write",
    real: "Auto compaction",
    setting: "table property autoOptimize.autoCompact · Spark setting spark.databricks.delta.autoCompact.enabled",
    when: "After a write succeeds, synchronously on the cluster that wrote: it combines small files that have not been compacted before.",
    prevents: "Small files piling up, by cleaning up right after each write (shows in table history as OPTIMIZE with auto = true).",
    limit: "It still writes the small files first, uses the writer's compute, and is not a full replacement for OPTIMIZE on very large tables.",
  },
  predictiveOptimization: {
    id: "predictiveOptimization",
    factory: "A maintenance bot on a schedule",
    real: "Predictive optimization",
    setting: "ALTER TABLE ... ENABLE PREDICTIVE OPTIMIZATION (also catalog, schema or account) · Unity Catalog managed tables only",
    when: "In the background, asynchronously, on serverless compute for jobs: it picks tables that would benefit and queues OPTIMIZE, VACUUM and ANALYZE.",
    prevents: "Having to schedule maintenance yourself, and the stale statistics and old files left behind.",
    limit: "Managed tables only; billed as serverless jobs compute; runs OPTIMIZE without ZORDER and ignores Z-ordered files.",
  },
};

export interface PreventionMode {
  optimizedWrites?: boolean;
  autoCompaction?: boolean;
  predictive?: boolean;
  /** For `predictive`: has its asynchronous run happened yet? (it does not run on every write) */
  maintenanceDone?: boolean;
}

export interface LandingResult {
  filesWritten: number;
  filesLive: number;
  /** OPTIMIZE commits the mode itself makes while landing (auto compaction: one per batch). */
  compactionCommits: number;
  avgLiveBytes: number;
  notes: string[];
}

/** MODELLED: what 250 micro-batches of 200 small files leave behind under each combination of the three toggles. */
export function landing(mode: PreventionMode = {}, batches: number = SMALL.batches): LandingResult {
  const total = batches * SMALL.filesPerBatch * SMALL.avgBytes;
  const batchBytes = total / Math.max(1, batches);
  const written = batches * SMALL.filesPerBatch;
  const notes: string[] = [];
  let filesWritten = written;
  let filesLive = written;
  let commits = 0;
  if (mode.optimizedWrites) {
    filesWritten = batches * Math.max(1, Math.ceil(batchBytes / TARGETS.optimizeWriteTrue));
    filesLive = filesWritten;
    notes.push("Optimized writes shuffled each batch into 1 file instead of 200.");
  } else if (mode.autoCompaction) {
    filesLive = batches * Math.max(1, Math.ceil(batchBytes / TARGETS.autoCompactTrue));
    commits = batches;
    notes.push("Auto compaction wrote the 200 small files, then compacted them after each write.");
  }
  if (mode.predictive) {
    if (mode.maintenanceDone) {
      filesLive = Math.max(1, Math.ceil(total / TARGETS.autotune));
      commits += 1;
      notes.push("Predictive optimization queued OPTIMIZE: the table is now at its target file size.");
    } else notes.push("Predictive optimization has not run yet: it works asynchronously, not on each write.");
  }
  if (!mode.optimizedWrites && !mode.autoCompaction && !mode.predictive) notes.push("Nothing prevents it: every batch adds up to 200 files.");
  return { filesWritten, filesLive, compactionCommits: commits, avgLiveBytes: Math.round(total / Math.max(1, filesLive)), notes };
}

/** MODELLED: the jobs predictive optimization would queue for a table with these file sizes (it decides when each is cost-effective). */
export function maintenancePlan(sizes: readonly number[] = SMALL_SIZES): Array<{ op: "OPTIMIZE" | "VACUUM" | "ANALYZE"; reason: string }> {
  const small = sizes.filter((s) => s < TARGETS.autotune).length;
  return [
    { op: "OPTIMIZE", reason: `${fmtCount(small)} files are below the ${fmtBytes(TARGETS.autotune)} target` },
    { op: "VACUUM", reason: "files OPTIMIZE removed are older than the retention window (delta.deletedFileRetentionDuration, 7 days by default)" },
    { op: "ANALYZE", reason: "collect statistics so queries can skip files" },
  ];
}

/* ── MERGE rewrite cost versus file size (trade-off step) ─────────────────────────────────── */

export interface MergeRewrite {
  files: number;
  touchedFiles: number;
  bytesRewritten: number;
}

/**
 * MODELLED: a MERGE whose changed rows land in `locations` random places of the table rewrites every file that holds one of them:
 * touched = files * (1 - (1 - 1/files)^locations). Smaller files mean fewer bytes rewritten.
 */
export function mergeRewrite(tableBytes: number, fileBytes: number, locations = 40): MergeRewrite {
  const files = Math.max(1, Math.ceil(tableBytes / fileBytes));
  const touched = Math.min(files, files * (1 - Math.pow(1 - 1 / files, locations)));
  const touchedFiles = Math.max(1, Math.round(touched));
  return { files, touchedFiles, bytesRewritten: Math.min(tableBytes, touchedFiles * fileBytes) };
}

export interface FileSizeTradeoff extends MergeRewrite {
  fileBytes: number;
  /** Read latency of one full scan at this file size (MODELLED). */
  scan: ReadLatency;
  /** MERGE rewrite time on the same slots (MODELLED: rewrite throughput is half the scan rate). */
  mergeMs: number;
}

/** MODELLED: both sides of the trade-off for one file size: MERGE rewrites fewer bytes with small files; reads open more files. */
export function fileSizeTradeoff(tableBytes: number, fileBytes: number, locations = 40): FileSizeTradeoff {
  const m = mergeRewrite(tableBytes, fileBytes, locations);
  const slots = READ_MODEL.slots;
  const mergeMs = ((m.bytesRewritten / MB / (READ_MODEL.scanMBps / 2)) * 1000) / slots + (m.touchedFiles * READ_MODEL.openMsPerFile) / slots;
  return { fileBytes, ...m, scan: readLatency(m.files, tableBytes), mergeMs };
}

/** File sizes the trade-off control offers. */
export const FILE_SIZE_CHOICES: readonly number[] = [4 * MB, 32 * MB, 128 * MB, 256 * MB, GB];

/* ══ 11.02 · Data skipping ════════════════════════════════════════════════════════════════════ */

const NAMED = ["order_id", "customer_id", "order_date", "order_ts", "status", "ship_region", "amount", "currency"];
/** ILLUSTRATIVE 45-column orders table: column 40 (index 39) is `loyalty_tier`, past the first 32. */
export const TABLE_COLUMNS: readonly string[] = [
  ...NAMED,
  ...Array.from({ length: 31 }, (_, i) => `attr_${String(i + 9).padStart(2, "0")}`),
  "loyalty_tier",
  ...Array.from({ length: 5 }, (_, i) => `attr_${41 + i}`),
];
/** `delta.dataSkippingNumIndexedCols` default (docs: statistics on the first 32 columns). */
export const STATS_DEFAULT_COLS = 32;
export const columnPosition = (col: string): number => TABLE_COLUMNS.indexOf(col) + 1;
/** Does the column have file statistics? (first `numIndexedCols` columns; Unity Catalog managed tables with predictive optimization may add more.) */
export const hasStats = (col: string, numIndexedCols: number = STATS_DEFAULT_COLS): boolean => {
  const p = columnPosition(col);
  return p > 0 && p <= numIndexedCols;
};

export type StatValue = string | number;
export interface SkipFile {
  id: number;
  name: string;
  rows: number;
  bytes: number;
  order_date: { min: string; max: string };
  customer_id: { min: number; max: number };
  loyalty_tier: { min: string; max: string };
  nulls: { order_date: number; customer_id: number; loyalty_tier: number };
}

export type SkipLayout = "date" | "grid" | "random";
export const SKIP_LAYOUTS: Record<SkipLayout, { label: string; note: string }> = {
  date: { label: "Clustered by order_date", note: "Files hold consecutive dates; customers are everywhere." },
  grid: { label: "Clustered by order_date and customer_id", note: "Each file holds one band of dates and one band of customers." },
  random: { label: "Random layout", note: "Every file spans every date and every customer." },
};

export const SKIP_DAYS = 365;
const DAY0 = Date.UTC(2025, 3, 1);
/** ISO date of day d after 2025-04-01. */
export const isoDay = (d: number): string => new Date(DAY0 + d * 86_400_000).toISOString().slice(0, 10);
export const dayOfIso = (iso: string): number => Math.round((Date.parse(`${iso}T00:00:00Z`) - DAY0) / 86_400_000);
export const CUSTOMER_MIN = 100_000;
export const CUSTOMER_MAX = 999_999;
const TIERS = ["bronze", "silver", "gold", "platinum"];

/** ILLUSTRATIVE: n files (default 100, about 250 MB each) of one year of orders (2025-04-01 to 2026-03-31), laid out three ways. */
export function makeSkipTable(layout: SkipLayout, n = 100, seed = 7): SkipFile[] {
  const r = rng(seed + (layout === "random" ? 100 : 0));
  return Array.from({ length: n }, (_, i) => {
    let d0: number;
    let d1: number;
    let c0: number;
    let c1: number;
    if (layout === "date") {
      d0 = Math.floor((i * SKIP_DAYS) / n);
      d1 = Math.floor(((i + 1) * SKIP_DAYS) / n);
      c0 = CUSTOMER_MIN + Math.floor(r() * 2000);
      c1 = CUSTOMER_MAX - Math.floor(r() * 2000);
    } else if (layout === "grid") {
      const side = Math.round(Math.sqrt(n));
      const di = Math.floor(i / side);
      const ci = i % side;
      d0 = Math.floor((di * SKIP_DAYS) / side);
      d1 = Math.floor(((di + 1) * SKIP_DAYS) / side) - 1;
      const w = (CUSTOMER_MAX - CUSTOMER_MIN + 1) / side;
      c0 = Math.round(CUSTOMER_MIN + ci * w);
      c1 = Math.round(CUSTOMER_MIN + (ci + 1) * w) - 1;
    } else {
      d0 = Math.floor(r() * 3);
      d1 = SKIP_DAYS - 1 - Math.floor(r() * 3);
      c0 = CUSTOMER_MIN + Math.floor(r() * 500);
      c1 = CUSTOMER_MAX - Math.floor(r() * 500);
    }
    return {
      id: i,
      name: `part-${String(i).padStart(5, "0")}.parquet`,
      rows: 1_000_000 + Math.round(r() * 80_000),
      bytes: Math.round(250 * MB * (0.95 + r() * 0.1)),
      order_date: { min: isoDay(d0), max: isoDay(Math.min(d1, SKIP_DAYS - 1)) },
      customer_id: { min: c0, max: c1 },
      loyalty_tier: { min: TIERS[0], max: TIERS[3] },
      nulls: { order_date: 0, customer_id: i % 13 === 5 ? 1200 + (i % 7) * 100 : 0, loyalty_tier: i % 3 === 0 ? 42_000 : 0 },
    };
  });
}

export type StatColumn = "order_date" | "customer_id" | "loyalty_tier";
/** One predicate on one column; `eq`, or `gte` / `lte`, or `isNull`. */
export interface Predicate {
  col: StatColumn;
  eq?: StatValue;
  gte?: StatValue;
  lte?: StatValue;
  isNull?: boolean;
}

export interface PruneResult {
  kept: SkipFile[];
  skipped: SkipFile[];
  keptIds: number[];
  filesRead: number;
  filesTotal: number;
  bytesRead: number;
  bytesTotal: number;
  /** Columns the filter used that have no statistics (those predicates cannot skip anything). */
  noStats: StatColumn[];
  /** Why a file was kept or skipped, in words. */
  why: (id: number) => string;
}

const cmp = (a: StatValue, b: StatValue): number => ((a as number) < (b as number) ? -1 : (a as number) > (b as number) ? 1 : 0);
const fmtV = (v: StatValue): string => (typeof v === "number" ? fmtCount(v) : v);

/** Data skipping: a file is skipped when its min/max (or null count) prove no row can match; a column without statistics can never skip a file. */
export function prune(files: readonly SkipFile[], preds: readonly Predicate[], opts: { numIndexedCols?: number } = {}): PruneResult {
  const idx = opts.numIndexedCols ?? STATS_DEFAULT_COLS;
  const noStats = preds.filter((p) => !hasStats(p.col, idx)).map((p) => p.col);
  const reasons = new Map<number, string>();
  const verdict = (f: SkipFile): string | null => {
    for (const p of preds) {
      if (!hasStats(p.col, idx)) continue;
      const s = f[p.col] as { min: StatValue; max: StatValue };
      if (p.isNull && f.nulls[p.col] === 0) return `null count of ${p.col} is 0`;
      if (p.eq !== undefined && (cmp(p.eq, s.min) < 0 || cmp(p.eq, s.max) > 0)) return `${p.col} = ${fmtV(p.eq)} is outside ${fmtV(s.min)} to ${fmtV(s.max)}`;
      if (p.gte !== undefined && cmp(s.max, p.gte) < 0) return `max ${p.col} ${fmtV(s.max)} is below ${fmtV(p.gte)}`;
      if (p.lte !== undefined && cmp(s.min, p.lte) > 0) return `min ${p.col} ${fmtV(s.min)} is above ${fmtV(p.lte)}`;
    }
    return null;
  };
  const kept: SkipFile[] = [];
  const skipped: SkipFile[] = [];
  for (const f of files) {
    const v = verdict(f);
    if (v) {
      skipped.push(f);
      reasons.set(f.id, `skipped: ${v}`);
    } else {
      kept.push(f);
      reasons.set(f.id, noStats.length ? `read: ${noStats.join(", ")} has no statistics` : "read: its ranges can hold a match");
    }
  }
  return {
    kept,
    skipped,
    keptIds: kept.map((f) => f.id),
    filesRead: kept.length,
    filesTotal: files.length,
    bytesRead: sum(kept.map((f) => f.bytes)),
    bytesTotal: sum(files.map((f) => f.bytes)),
    noStats,
    why: (id) => reasons.get(id) ?? "",
  };
}

export interface FilterPreset {
  id: string;
  label: string;
  sql: string;
  preds: Predicate[];
}
/** Filters the lesson offers (the Predict is `dateEq`). */
export const FILTERS: Record<string, FilterPreset> = {
  dateEq: { id: "dateEq", label: "order_date = '2026-03-01'", sql: "WHERE order_date = '2026-03-01'", preds: [{ col: "order_date", eq: "2026-03-01" }] },
  dateRange: { id: "dateRange", label: "March 2026", sql: "WHERE order_date BETWEEN '2026-03-01' AND '2026-03-31'", preds: [{ col: "order_date", gte: "2026-03-01", lte: "2026-03-31" }] },
  customerEq: { id: "customerEq", label: "customer_id = 424,242", sql: "WHERE customer_id = 424242", preds: [{ col: "customer_id", eq: 424_242 }] },
  both: { id: "both", label: "date and customer", sql: "WHERE order_date = '2026-03-01' AND customer_id = 424242", preds: [{ col: "order_date", eq: "2026-03-01" }, { col: "customer_id", eq: 424_242 }] },
  tierEq: { id: "tierEq", label: "loyalty_tier = 'gold' (column 40)", sql: "WHERE loyalty_tier = 'gold'", preds: [{ col: "loyalty_tier", eq: "gold" }] },
  nullCustomer: { id: "nullCustomer", label: "customer_id IS NULL", sql: "WHERE customer_id IS NULL", preds: [{ col: "customer_id", isNull: true }] },
};

/** The `stats` string of one file's `add` action (only columns that have statistics appear). */
export function statsJson(f: SkipFile, numIndexedCols: number = STATS_DEFAULT_COLS): string {
  const cols = (["customer_id", "order_date", "loyalty_tier"] as const).filter((c) => hasStats(c, numIndexedCols));
  return JSON.stringify({
    numRecords: f.rows,
    minValues: Object.fromEntries(cols.map((c) => [c, f[c].min])),
    maxValues: Object.fromEntries(cols.map((c) => [c, f[c].max])),
    nullCount: Object.fromEntries(cols.map((c) => [c, f.nulls[c]])),
  });
}

/** Rows of a query-profile scan card for a prune result. Metric names are recalled from the profile's scan details, not verified in the docs. */
export function profileRows(r: PruneResult): Array<{ label: string; value: string }> {
  return [
    { label: "Files read", value: `${fmtCount(r.filesRead)} of ${fmtCount(r.filesTotal)}` },
    { label: "Files pruned", value: fmtCount(r.filesTotal - r.filesRead) },
    { label: "Size of files read", value: fmtBytes(r.bytesRead) },
    { label: "Size of files pruned", value: fmtBytes(r.bytesTotal - r.bytesRead) },
  ];
}

/** REAL (captured): the per-file statistics of the live files of the Track 02 orders table (delta-rs): rows, size, min and max `order_ts`, null counts. */
export function realStats(): Array<{ id: string; rows: number; bytes: number; minTs: string; maxTs: string; nullCount: Record<string, number> }> {
  const live = new Set<string>(liveAt(LAST_VERSION));
  return REAL_FILES.filter((f) => live.has(f.id)).map((f) => ({
    id: f.id,
    rows: f.rows,
    bytes: f.bytes,
    minTs: String(f.stats.minValues.order_ts),
    maxTs: String(f.stats.maxValues.order_ts),
    nullCount: f.stats.nullCount,
  }));
}

/* ══ 11.03 · Data layout ══════════════════════════════════════════════════════════════════════ */

/** ILLUSTRATIVE: one 1 TB orders table. 256 MB is the autotuned target below 2.56 TB (docs: about 4,096 files per TB). */
export const BIG = {
  name: "contoso.silver.orders (illustrative 1 TB)",
  bytes: TB,
  files: 4096,
  fileBytes: 256 * MB,
  days: 730,
  customers: 1_000_000,
} as const;

export type LayoutId = "ingest" | "partitionDate" | "partitionCustomer" | "zorder" | "liquid" | "liquidAuto";
export type LayoutKey = "order_date" | "customer_id";
export interface LayoutSpec {
  layout: LayoutId;
  /** Z-ORDER BY / CLUSTER BY columns (liquid: up to 4; AUTO picks them from `autoKeys`). Default for zorder and liquid: both. */
  keys?: readonly LayoutKey[];
  /** Share of files that arrived since the last OPTIMIZE ZORDER (default 0.2 for zorder, 0 otherwise). */
  stale?: number;
}
export const LAYOUT_LABEL: Record<LayoutId, { factory: string; real: string }> = {
  ingest: { factory: "Unsorted shelving", real: "No layout (ingestion order)" },
  partitionDate: { factory: "Rooms by date", real: "PARTITIONED BY (order_date)" },
  partitionCustomer: { factory: "Rooms by customer", real: "PARTITIONED BY (customer_id)" },
  zorder: { factory: "Z-path", real: "OPTIMIZE ... ZORDER BY" },
  liquid: { factory: "Shelving rack", real: "CLUSTER BY (...)" },
  liquidAuto: { factory: "Shelving rack with a maintenance bot", real: "CLUSTER BY AUTO" },
};

/** Docs rules the layout lessons quote (Delta partitioning and liquid clustering pages). */
export const LAYOUT_FACTS = {
  partitionMinTableBytes: TB,
  partitionMinPartitionBytes: GB,
  /** Partitioning "might improve performance" only from 100 TB, and even then liquid clustering first. */
  partitionPossiblyHelpsFromBytes: 100 * TB,
  liquidMaxKeys: 4,
  liquidNeedsStats: "Clustering keys must be columns that have statistics (first 32 columns by default).",
  incompatible: "Liquid clustering cannot be combined with partitioning or ZORDER.",
  changeKeys: "ALTER TABLE ... CLUSTER BY (...) changes the keys without rewriting existing data; OPTIMIZE ... FULL reclusters it.",
  auto: "CLUSTER BY AUTO needs predictive optimization; keys change only when the predicted saving beats the clustering cost.",
} as const;

export const ROOMS = {
  date: { rooms: BIG.days, avgBytes: BIG.bytes / BIG.days, filesPerRoom: BIG.files / BIG.days },
  customer: { rooms: BIG.customers, avgBytes: BIG.bytes / BIG.customers, filesPerRoom: 1 },
} as const;

export interface LayoutQuery {
  id: string;
  label: string;
  sql: string;
  /** Days of `order_date` the filter covers (null: no date filter). */
  days: number | null;
  customer: boolean;
}
export const QUERIES: Record<string, LayoutQuery> = {
  dayOne: { id: "dayOne", label: "One day", sql: "WHERE order_date = '2026-03-01'", days: 1, customer: false },
  week: { id: "week", label: "One week", sql: "WHERE order_date >= '2026-03-01' AND order_date < '2026-03-08'", days: 7, customer: false },
  customerOne: { id: "customerOne", label: "One customer", sql: "WHERE customer_id = 424242", days: null, customer: true },
  both: { id: "both", label: "Month of one customer", sql: "WHERE customer_id = 424242 AND order_date >= '2026-03-01'", days: 30, customer: true },
};

export interface ScanResult {
  files: number;
  total: number;
  bytes: number;
  /** Partition directories listed (partitioned layouts). */
  rooms: number;
  note: string;
}

/**
 * MODELLED: files a query reads under a layout of the 1 TB table. Liquid and Z-ORDER lay `keys` out in a k-dimensional grid of tiles
 * (g = files^(1/k) slices per key): a filter on a key reads ceil(selection * g) slices of it, any other filter skips nothing. Un-optimized
 * ("stale") files are read as ingestion order: dates skip, customers do not.
 */
export function filesScanned(spec: LayoutSpec, q: LayoutQuery): ScanResult {
  const F = BIG.files;
  const done = (files: number, rooms: number, note: string): ScanResult => {
    const n = Math.max(1, Math.min(F, Math.round(files)));
    return { files: n, total: F, bytes: n * BIG.fileBytes, rooms, note };
  };
  const dateIngest = q.days === null ? F : Math.min(F, Math.ceil((q.days / BIG.days) * F) + 1);
  switch (spec.layout) {
    case "ingest":
      return done(dateIngest, 0, q.days === null ? "No key in the filter: every file is read." : "Ingestion order keeps dates together; customers are spread over every file.");
    case "partitionDate":
      return done(q.days === null ? F : Math.ceil(q.days * ROOMS.date.filesPerRoom), q.days === null ? BIG.days : q.days, q.days === null ? "A customer filter lists and reads every date room." : "Only the matching date rooms are listed and read.");
    case "partitionCustomer": {
      const total = BIG.customers;
      return { files: q.customer ? 1 : total, total, bytes: q.customer ? ROOMS.customer.avgBytes : BIG.bytes, rooms: q.customer ? 1 : total, note: q.customer ? "One tiny room per customer: a lookup is cheap, but the table is a million tiny files." : "A date filter must open a million rooms." };
    }
    default: {
      const keys: readonly LayoutKey[] = spec.layout === "liquidAuto" ? (spec.keys ?? []) : (spec.keys ?? ["order_date", "customer_id"]);
      const stale = spec.stale ?? (spec.layout === "zorder" ? 0.2 : 0);
      const g = Math.pow(F, 1 / Math.max(1, keys.length));
      let grid: number = F;
      if (keys.length) {
        grid = 1;
        for (const key of keys) {
          const sel = key === "order_date" ? (q.days === null ? null : q.days / BIG.days) : q.customer ? 1 / BIG.customers : null;
          grid *= sel === null ? g : Math.min(g, Math.ceil(sel * g));
        }
      }
      const fresh = (1 - stale) * Math.min(F, grid);
      const old = stale * (q.customer && q.days === null ? F : dateIngest);
      const onKey = keys.some((key) => (key === "order_date" ? q.days !== null : q.customer));
      const note = !keys.length ? "No keys chosen yet: the layout is ingestion order." : onKey ? "The filter matches a key: only the matching tiles are read." : "The filter is not on a key: every file is read.";
      return done(fresh + old, 0, stale > 0 ? `${note} ${Math.round(stale * 100)}% of the files arrived after the last OPTIMIZE and are read unsorted.` : note);
    }
  }
}

export interface Workload {
  id: string;
  title: string;
  description: string;
  mix: ReadonlyArray<{ query: string; weight: number }>;
  /** The layout the lesson calls right, and others that are acceptable. */
  best: LayoutId;
  acceptable: readonly LayoutId[];
  why: string;
}
/** The three Predict workloads (ILLUSTRATIVE). */
export const WORKLOADS: readonly Workload[] = [
  {
    id: "dashboards",
    title: "Daily dashboards",
    description: "Every query filters one day or one week of order_date. Data is appended all day.",
    mix: [{ query: "dayOne", weight: 70 }, { query: "week", weight: 30 }],
    best: "liquid",
    acceptable: ["partitionDate"],
    why: "One key, low cardinality: liquid clustering by order_date does the job of date rooms without fixed folders. Date partitions are acceptable only because each day is over 1 GB.",
  },
  {
    id: "lookups",
    title: "Customer lookups",
    description: "Service agents look up one customer (1,000,000 ids), sometimes within a month.",
    mix: [{ query: "customerOne", weight: 60 }, { query: "both", weight: 40 }],
    best: "liquid",
    acceptable: ["zorder"],
    why: "A high-cardinality key: partitioning would make a million tiny rooms. Liquid clustering by customer_id (and order_date) skips by file stats instead.",
  },
  {
    id: "drifting",
    title: "Queries that keep changing",
    description: "Different teams filter on different columns, and the mix changes every quarter. Nobody owns tuning.",
    mix: [{ query: "dayOne", weight: 35 }, { query: "customerOne", weight: 35 }, { query: "both", weight: 30 }],
    best: "liquidAuto",
    acceptable: ["liquid"],
    why: "CLUSTER BY AUTO lets Databricks pick and change keys from the real query history (it needs predictive optimization).",
  },
];

/** MODELLED CLUSTER BY AUTO: keys the history filters on, most used first (at most 4); none when nothing filters. */
export function autoKeys(mix: ReadonlyArray<{ query: string; weight: number }>): LayoutKey[] {
  const use: Record<LayoutKey, number> = { order_date: 0, customer_id: 0 };
  const total = sum(mix.map((m) => m.weight)) || 1;
  for (const m of mix) {
    const q = QUERIES[m.query];
    if (q.days !== null) use.order_date += m.weight;
    if (q.customer) use.customer_id += m.weight;
  }
  return (Object.keys(use) as LayoutKey[])
    .filter((c) => use[c] / total >= 0.15)
    .sort((a, b) => use[b] - use[a])
    .slice(0, LAYOUT_FACTS.liquidMaxKeys);
}

/** Weighted files read by a workload under a layout (MODELLED). */
export function workloadFiles(spec: LayoutSpec, w: Workload): number {
  const tot = sum(w.mix.map((m) => m.weight)) || 1;
  return sum(w.mix.map((m) => filesScanned(spec, QUERIES[m.query]).files * m.weight)) / tot;
}

export type LayoutEvent = "append" | "changeKeys";
/** MODELLED bytes rewritten by a layout event: an append of `newBytes`, or changing the keys. Liquid clustering changes keys without a rewrite (OPTIMIZE FULL would). */
export function maintenance(layout: LayoutId, event: LayoutEvent, newBytes = 50 * GB): { rewrittenNow: number; ifFullRecluster: number; note: string } {
  switch (layout) {
    case "partitionDate":
    case "partitionCustomer":
      return event === "append"
        ? { rewrittenNow: 0, ifFullRecluster: 0, note: "New data lands in its room; small files can pile up inside it." }
        : { rewrittenNow: BIG.bytes, ifFullRecluster: BIG.bytes, note: "A different partition column means rewriting the whole table." };
    case "zorder":
      return event === "append"
        ? { rewrittenNow: 0, ifFullRecluster: newBytes, note: "New files stay off the path until the next OPTIMIZE ... ZORDER BY reorders them." }
        : { rewrittenNow: BIG.bytes, ifFullRecluster: BIG.bytes, note: "Z-ordering by other columns rewrites the files." };
    case "liquid":
    case "liquidAuto":
      return event === "append"
        ? { rewrittenNow: 0, ifFullRecluster: newBytes, note: "OPTIMIZE clusters only the files that are not clustered yet." }
        : { rewrittenNow: 0, ifFullRecluster: BIG.bytes, note: "The new keys apply to new writes and later OPTIMIZE runs; old data moves only with OPTIMIZE ... FULL." };
    default:
      return { rewrittenNow: 0, ifFullRecluster: 0, note: "" };
  }
}

/* ══ 11.04 · Data skew ════════════════════════════════════════════════════════════════════════ */

/** MODELLED scenario: a shuffle on customer_id into 200 partitions (the default `spark.sql.shuffle.partitions`) where one key holds 40% of the data. */
export const SKEW = {
  partitions: SPARK_DEFAULTS.shufflePartitions,
  hotShare: 0.4,
  totalBytes: 40 * GB,
  rows: 400_000_000,
  executors: 4,
  slots: 32,
  hotKeys: { null: "customer_id IS NULL", mega: "customer_id = 1000001" },
  /** The small side of the join (customers), MODELLED. */
  smallBytes: 6 * MB,
} as const;
export type HotKind = "null" | "mega";
export interface ShuffleSizes {
  /** Bytes per shuffle partition, partition order. */
  sizes: number[];
  hot: number;
  total: number;
  kind: HotKind;
}

/** MODELLED shuffle partition sizes: the hot key's partition holds `hotShare` of the bytes, the rest share the remainder with +-15% jitter. */
export function skewSizes(opts: { kind?: HotKind; partitions?: number; hotShare?: number; totalBytes?: number; seed?: number } = {}): ShuffleSizes {
  const p = opts.partitions ?? SKEW.partitions;
  const share = opts.hotShare ?? SKEW.hotShare;
  const total = opts.totalBytes ?? SKEW.totalBytes;
  const kind = opts.kind ?? "null";
  const hot = hashDest(SKEW.hotKeys[kind], p);
  const r = rng(opts.seed ?? 3);
  const raw = Array.from({ length: p }, () => 0.85 + 0.3 * r());
  const rest = sum(raw.filter((_, i) => i !== hot));
  const sizes = raw.map((v, i) => (i === hot ? share * total : (v / rest) * (1 - share) * total));
  return { sizes, hot, total, kind };
}

/** MODELLED task cost: a fixed start plus time per MB, plus extra time per MB that does not fit in the task's execution memory and spills. */
export const TASK_MODEL = { baseMs: 400, msPerMB: 6, spillMsPerMB: 25, taskMemoryBytes: 4 * GB, slots: SKEW.slots } as const;
export const spillOf = (size: number): number => Math.max(0, size - TASK_MODEL.taskMemoryBytes);
export const taskTime = (size: number): number => TASK_MODEL.baseMs + (size / MB) * TASK_MODEL.msPerMB + (spillOf(size) / MB) * TASK_MODEL.spillMsPerMB;
export const taskTimes = (sizes: readonly number[]): number[] => sizes.map(taskTime);

const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};

export interface SkewStats {
  tasks: number;
  median: number;
  max: number;
  /** max / median of the partition sizes (the diagnosis number). */
  ratio: number;
  durations: number[];
  durationRatio: number;
  spilledTasks: number;
  spillBytes: number;
  /** Wall time of the stage on the floor's slots. */
  stageMs: number;
}

export function skewStats(sizes: readonly number[], slots: number = TASK_MODEL.slots): SkewStats {
  const durations = taskTimes(sizes);
  const m = median(sizes);
  const mx = maxOf(sizes);
  const md = median(durations);
  return {
    tasks: sizes.length,
    median: m,
    max: mx,
    ratio: m > 0 ? mx / m : 0,
    durations,
    durationRatio: md > 0 ? maxOf(durations) / md : 0,
    spilledTasks: sizes.filter((s) => spillOf(s) > 0).length,
    spillBytes: sum(sizes.map(spillOf)),
    stageMs: makespan(durations, slots),
  };
}

/** Tasks done / running at time tMs of the stage's schedule (the stage bar: `199/200` while the hot task runs). */
export function progressAt(durations: readonly number[], tMs: number, slots: number = TASK_MODEL.slots): { done: number; running: number; total: number } {
  const runs = schedule(durations, slots);
  return { done: runs.filter((r) => r.endMs <= tMs).length, running: runs.filter((r) => r.startMs <= tMs && tMs < r.endMs).length, total: runs.length };
}

export interface HistBin {
  from: number;
  to: number;
  count: number;
}
/** Equal-width histogram of values (default 12 bins from 0 to the maximum): the task-duration histogram. */
export function histogram(values: readonly number[], bins = 12, opts: { lo?: number; hi?: number } = {}): HistBin[] {
  const lo = opts.lo ?? 0;
  const hi = opts.hi ?? Math.max(1, maxOf(values));
  const w = (hi - lo) / bins;
  const out: HistBin[] = Array.from({ length: bins }, (_, i) => ({ from: lo + i * w, to: lo + (i + 1) * w, count: 0 }));
  for (const v of values) out[Math.max(0, Math.min(bins - 1, Math.floor((v - lo) / w)))].count++;
  return out;
}

export interface SummaryRow {
  metric: string;
  min: string;
  p25: string;
  median: string;
  p75: string;
  max: string;
}
/** The Spark UI "Summary Metrics for completed tasks" rows (Min, 25th percentile, Median, 75th percentile, Max) for a stage of these partitions. Spill (disk) is MODELLED as a third of spill (memory). */
export function summaryTable(sizes: readonly number[]): SummaryRow[] {
  const q = (xs: number[], p: number) => {
    const s = [...xs].sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))] ?? 0;
  };
  const row = (metric: string, xs: number[], f: (v: number) => string): SummaryRow => ({ metric, min: f(q(xs, 0)), p25: f(q(xs, 0.25)), median: f(q(xs, 0.5)), p75: f(q(xs, 0.75)), max: f(q(xs, 1)) });
  return [
    row("Duration", taskTimes(sizes), fmtMs),
    row("Shuffle Read Size", [...sizes], fmtBytes),
    row("Spill (Memory)", sizes.map(spillOf), (v) => (v ? fmtBytes(v) : "0 B")),
    row("Spill (Disk)", sizes.map((s) => spillOf(s) / 3), (v) => (v ? fmtBytes(v) : "0 B")),
  ];
}

export type FixId = "aqe" | "salt" | "broadcast" | "splitNull";
export type JobKind = "join" | "aggregate";
export interface FixInfo {
  id: FixId;
  factory: string;
  real: string;
  applies: readonly JobKind[];
  how: string;
  costs: string;
  setting?: string;
}
export const FIXES: Record<FixId, FixInfo> = {
  aqe: {
    id: "aqe",
    factory: "Split the mountain",
    real: "AQE skew join",
    applies: ["join"],
    how: "At run time AQE sees a partition much larger than the median and splits it into slices; each slice joins with a copy of the other side's matching partition.",
    costs: "The other side's matching partition is read once per slice. It only helps joins (a sort-merge join), not a plain aggregation.",
    setting: "spark.sql.adaptive.skewJoin.enabled · skewedPartitionFactor 5.0 · skewedPartitionThresholdInBytes 256 MB (a partition is skewed above both)",
  },
  salt: {
    id: "salt",
    factory: "Salt splitter",
    real: "Salting",
    applies: ["join", "aggregate"],
    how: "Add a random salt 0 to N-1 to the key, so the hot key becomes N sub-keys that hash to N tasks. For a join the small side is copied N times; for an aggregation aggregate by (key, salt) first, then by key.",
    costs: "More rows (the small side times N) and a second aggregation stage, and you write the extra code yourself.",
  },
  broadcast: {
    id: "broadcast",
    factory: "Photocopy the small side",
    real: "Broadcast join",
    applies: ["join"],
    how: "Send a copy of the small side to every executor and join where the big side already is: the big side is not shuffled at all, so there is no hot partition.",
    costs: "The small side must fit in memory on the driver and every executor (the default threshold is 10 MB).",
    setting: "broadcast(df) hint · spark.sql.autoBroadcastJoinThreshold",
  },
  splitNull: {
    id: "splitNull",
    factory: "Divert the hot key",
    real: "Filter or split NULL and placeholder keys",
    applies: ["join", "aggregate"],
    how: "Take the hot key's rows out before the shuffle and handle them on their own cheap path. NULL never equals NULL in a join, so for an inner join those rows can simply be filtered out; for an outer join union them back afterwards.",
    costs: "Two code paths to maintain, and it only applies when the hot key is NULL, a placeholder, or one key you can name.",
  },
};

export interface FixResult {
  id: FixId;
  ok: boolean;
  /** Why it did not apply. */
  reason?: string;
  sizes: number[];
  stats: SkewStats;
  /** Sizes of the pieces the hot partition became (AQE slices, salted sub-keys). */
  pieces: number[];
  /** Reduce partitions each piece or sub-key lands in (salting: hash of key#i; collisions possible). */
  destinations: number[];
  extras: Array<{ label: string; value: string }>;
}

export interface FixOptions {
  /** Job shape (default "join"). */
  job?: JobKind;
  /** AQE slices (default `aqePieces`: about 256 for the modelled 16 GB hot partition) or salt sub-keys (default 8). */
  n?: number;
  /** The small side's bytes for the broadcast fix (default SKEW.smallBytes). */
  smallBytes?: number;
}

/** AQE skew split: slices a skewed partition of `hotBytes` becomes, aimed at the advisory partition size (64 MB by default) and bounded by the map tasks (a slice is a range of map outputs). MODELLED. */
export const aqePieces = (hotBytes: number, advisoryBytes: number = 64 * MB, mapTasks = 320): number => Math.max(2, Math.min(mapTasks, Math.ceil(hotBytes / advisoryBytes)));

/** MODELLED effect of one fix on the shuffle partition sizes (the real AQE run is `REAL_SKEW`). */
export function applyFix(id: FixId, base: ShuffleSizes, opts: FixOptions = {}): FixResult {
  const job = opts.job ?? "join";
  const n = Math.max(2, Math.round(opts.n ?? 8));
  const small = opts.smallBytes ?? SKEW.smallBytes;
  const make = (sizes: number[], extra: Partial<FixResult> = {}): FixResult => ({ id, ok: true, sizes, stats: skewStats(sizes), pieces: [], destinations: [], extras: [], ...extra });
  const refuse = (reason: string): FixResult => make([...base.sizes], { ok: false, reason });
  if (!FIXES[id].applies.includes(job)) return refuse(`${FIXES[id].real} does not apply to a plain ${job === "aggregate" ? "aggregation" : "join"}.`);
  const hotBytes = base.sizes[base.hot];
  switch (id) {
    case "aqe": {
      const threshold = Math.max(256 * MB, 5 * median(base.sizes));
      if (hotBytes <= threshold) return refuse("No partition is above both the factor and the threshold: nothing to split.");
      const n = Math.max(2, Math.round(opts.n ?? aqePieces(hotBytes)));
      const pieces = Array.from({ length: n }, () => hotBytes / n);
      const sizes = base.sizes.filter((_, i) => i !== base.hot).concat(pieces);
      return make(sizes, { pieces, extras: [{ label: "Tasks", value: `${base.sizes.length} -> ${sizes.length}` }, { label: "Other side re-read", value: `${n}x its matching partition` }] });
    }
    case "salt": {
      const destinations = Array.from({ length: n }, (_, i) => hashDest(`${SKEW.hotKeys[base.kind]}#${i}`, base.sizes.length));
      const pieces = Array.from({ length: n }, () => hotBytes / n);
      const sizes = base.sizes.map((s, i) => (i === base.hot ? 0 : s));
      destinations.forEach((d, i) => (sizes[d] += pieces[i]));
      return make(sizes, {
        pieces,
        destinations,
        extras: [{ label: job === "join" ? "Small side rows" : "Second aggregation input", value: job === "join" ? `x ${n}` : `${n} partial rows per key` }, { label: "Extra stage", value: "second aggregation by key" }],
      });
    }
    case "broadcast": {
      if (small > SPARK_DEFAULTS.autoBroadcastJoinThreshold) return refuse(`The small side (${fmtBytes(small)}) is above the ${fmtBytes(SPARK_DEFAULTS.autoBroadcastJoinThreshold)} threshold: too big to broadcast.`);
      const parts = Math.ceil(base.total / SPARK_DEFAULTS.maxPartitionBytes);
      const r = rng(5);
      const raw = Array.from({ length: parts }, () => 0.9 + 0.2 * r());
      const s = sum(raw);
      const sizes = raw.map((v) => (v / s) * base.total);
      return make(sizes, { extras: [{ label: "Shuffle of the big side", value: "none" }, { label: "Broadcast copies", value: `${SKEW.executors} (one per executor)` }, { label: "Input partitions", value: fmtCount(parts) }] });
    }
    default: {
      const sizes = base.sizes.filter((_, i) => i !== base.hot);
      return make(sizes, {
        extras: [
          { label: base.kind === "null" ? "NULL rows" : "Hot key rows", value: `${fmtBytes(hotBytes)}, handled without the shuffle` },
          { label: "Reduce tasks", value: `${base.sizes.length} -> ${sizes.length}` },
        ],
      });
    }
  }
}

/* ── REAL: the captured AQE skew run (Track 04, open-source Apache Spark local mode) ───────── */

const realRun = PLANS["aqe-skew"].extra.run;
const realStage0 = realRun?.stages.find((s) => s.stage === 0);
const realReader = realRun?.operators.find((o) => o.operator === "AQEShuffleRead" && (o.metrics.numSkewedSplits ?? 0) > 0);
if (!realStage0?.partitionBytes || !realReader) throw new Error("tuning-shop: the aqe-skew run is missing from query-engine/plans");
const realSizes = realStage0.partitionBytes;
const realHot = realSizes.indexOf(maxOf(realSizes));

/** REAL numbers from the captured `aqe-skew` run: say "captured from a real run of open-source Apache Spark on a laptop; thresholds were lowered so a small dataset behaves like a big one". */
export const REAL_SKEW = {
  plan: "aqe-skew" as const,
  partitions: realSizes.length,
  sizes: realSizes as readonly number[],
  hot: realHot,
  hotBytes: realSizes[realHot],
  medianBytes: realStage0.medianBytes as number,
  totalBytes: realStage0.totalBytes as number,
  /** max / median: 722,652 B vs 35,080 B. */
  ratio: realSizes[realHot] / (realStage0.medianBytes as number),
  /** Slices the hot partition was split into. */
  splits: realReader.metrics.numSkewedSplits as number,
  tasksAfter: (realReader.partitions ?? []).length,
  largestAfter: maxOf((realReader.partitions ?? []).map((s) => s.dataSize ?? 0)),
  factor: Number(PLANS["aqe-skew"].extra.effective?.["spark.sql.adaptive.skewJoin.skewedPartitionFactor"] ?? 5),
};
