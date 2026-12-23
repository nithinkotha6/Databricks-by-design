import { file, LAST_VERSION, liveAt } from "../ledger-room/story";
import { fmtSize, inputPartitions, makespan, MB, schedule, splitBytes, TB, utilization, waves, type InputPartition, type TaskRun } from "../spark-floor";

/*
 * Lesson 03.02 · Partitions: the numbers. The input is the real table `contoso.silver.orders`: its 11 live
 * files from ../ledger-room/story.ts, cut by the Spark floor's `inputPartitions` (the real split rule).
 * Sizes are binary (1 MB = 1,048,576 bytes), as Spark's settings count them. The timing model (task
 * overhead, scan speed) is ILLUSTRATIVE: it shapes the curves, it is not a measurement.
 */

export const LIVE_IDS = liveAt(LAST_VERSION);
export const FILE_BYTES: readonly number[] = LIVE_IDS.map((id) => file(id).bytes);
export const N_FILES = FILE_BYTES.length;
export const TOTAL = FILE_BYTES.reduce((a, b) => a + b, 0);

/** The cluster of lesson 01.01: 4 workers of 8 cores. */
export const CORES_PER_WORKER = 8;
export const WORKERS = 4;
export const SLOTS = WORKERS * CORES_PER_WORKER;

/** Illustrative timing model: a fixed cost per task, and a scan speed per slot (20 MB per second). */
export const OVERHEAD_MS = 100;
export const MS_PER_MB = 50;
export const SCAN_MB_PER_S = 1000 / MS_PER_MB;
export const taskMs = (bytes: number) => OVERHEAD_MS + (bytes / MB) * MS_PER_MB;

export const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`);
export const pct = (v: number) => `${Math.round(v * 100)}%`;
export const fmtInt = (n: number) => n.toLocaleString("en-US");

/** Pallet size class from the bytes in it. */
export const palletSize = (bytes: number) => (bytes >= 96 * MB ? "huge" : bytes >= 32 * MB ? "large" : bytes >= 8 * MB ? "medium" : "small") as "small" | "medium" | "large" | "huge";

/* ── A stage: the tasks of one set of partitions on a set of slots ─────────────────────────── */

export interface StageStats {
  tasks: number;
  waves: number;
  /** Slots idle in the last wave (the ones with no task). */
  idleLast: number;
  /** Wall time, ms (illustrative model). */
  spanMs: number;
  /** Share of slot time doing work, 0 to 1. */
  util: number;
  /** Share of the busy slot time spent on per-task overhead, 0 to 1. */
  overhead: number;
}

export function stageStats(ms: readonly number[], slots: number): StageStats {
  const tasks = ms.length;
  const w = waves(tasks, slots);
  const busy = ms.reduce((a, b) => a + b, 0);
  return {
    tasks,
    waves: w,
    idleLast: tasks === 0 ? slots : w * slots - tasks,
    spanMs: makespan(ms, slots),
    util: utilization(ms, slots),
    overhead: busy > 0 ? (tasks * OVERHEAD_MS) / busy : 0,
  };
}

/** The tasks' schedule, shifted and stretched onto the step's playhead: slot, start and end in step ms. */
export const runsOn = (ms: readonly number[], slots: number, t0: number, scale: number): TaskRun[] => schedule(ms.map((d) => d * scale), slots, t0);

/* ── Step 2: reading the table ─────────────────────────────────────────────────────────────── */

export const CAPS_MB = [2, 4, 8, 16, 32, 64, 128] as const;
export const CORE_CHOICES = [16, 32, 64] as const;

export interface InputPlan extends StageStats {
  capMB: number;
  cores: number;
  /** maxSplitBytes: the size Spark actually cuts at. */
  split: number;
  parts: InputPartition[];
  ms: number[];
}

const planCache = new Map<string, InputPlan>();

/** The real input partitions of the 11 live files for a maxPartitionBytes (MB) on `cores` cores. */
export function inputPlan(capMB: number, cores: number): InputPlan {
  const key = `${capMB}/${cores}`;
  const hit = planCache.get(key);
  if (hit) return hit;
  const conf = { maxPartitionBytes: capMB * MB, cores };
  const parts = inputPartitions(FILE_BYTES, conf);
  const ms = parts.map((p) => taskMs(p.bytes));
  const plan: InputPlan = { capMB, cores, split: splitBytes(FILE_BYTES, conf), parts, ms, ...stageStats(ms, cores) };
  planCache.set(key, plan);
  return plan;
}

/** The plan the lesson starts from: the default 128 MB cap on the 32-slot cluster. */
export const DEFAULT_PLAN = inputPlan(128, SLOTS);

/** Where each file is cut in a plan, as fractions of its length (one list per live file). */
export function cutsOf(plan: InputPlan): number[][] {
  return FILE_BYTES.map((len, fi) => {
    const offsets = new Set<number>();
    plan.parts.forEach((p) => p.pieces.forEach((pc) => pc.file === fi && pc.offset > 0 && offsets.add(pc.offset)));
    return [...offsets].sort((a, b) => a - b).map((o) => o / len);
  });
}

/* ── Step 3: a second stage ────────────────────────────────────────────────────────────────── */

/** `spark.sql.shuffle.partitions`: the default number of partitions after a shuffle. */
export const SHUFFLE_PARTITIONS = 200;
/** Stage 2: the shuffle's partitions, evenly sized (illustrative: the same bytes as stage 1). */
export const STAGE2_MS = Array.from({ length: SHUFFLE_PARTITIONS }, () => taskMs(TOTAL / SHUFFLE_PARTITIONS));

/* ── Step 4: 1 TB on 64 cores ─────────────────────────────────────────────────────────────── */

export const SIZE_CHOICES_MB = [64, 128, 256] as const;
export const WORKER_CHOICES = [4, 8] as const;

export interface BigPlan {
  sizeMB: number;
  workers: number;
  cores: number;
  /** The cut size Spark uses (the cap decides here: 1 TB over 64 cores is 16 GB per core). */
  split: number;
  tasks: number;
  waves: number;
}

/** A 1 TB scan of large splittable files: tasks = ceil(1 TB / split), waves = ceil(tasks / cores). */
export function bigPlan(sizeMB: number, workers: number): BigPlan {
  const cores = workers * CORES_PER_WORKER;
  const split = splitBytes([TB], { maxPartitionBytes: sizeMB * MB, cores });
  const tasks = Math.ceil(TB / split);
  return { sizeMB, workers, cores, split, tasks, waves: waves(tasks, cores) };
}

/* ── Step 5: too few, too many ────────────────────────────────────────────────────────────── */

export const PART_STOPS = [4, 8, 16, 32, 64, 128, 256, 512, 1024] as const;

/** The 447 MB scan cut into n equal partitions on the 32-slot cluster. */
const evenCache = new Map<number, StageStats & { ms: number[]; bytes: number }>();
export function evenPlan(n: number): StageStats & { ms: number[]; bytes: number } {
  const hit = evenCache.get(n);
  if (hit) return hit;
  const bytes = TOTAL / n;
  const ms = Array.from({ length: n }, () => taskMs(bytes));
  const plan = { ...stageStats(ms, SLOTS), ms, bytes };
  evenCache.set(n, plan);
  return plan;
}

/* ── Step 6: repartition and coalesce ─────────────────────────────────────────────────────── */

/** Eight partitions after a selective filter (illustrative sizes, MB): uneven, as they often are. */
export const REPART_IN_MB = [48, 40, 6, 4, 32, 44, 10, 12] as const;
export const TARGETS = [4, 8, 16] as const;
export type Method = "repartition" | "coalesce";

/** Which input partitions end up in each coalesced partition (neighbours, by count; never more groups than inputs). */
export function coalesceGroups(target: number): number[][] {
  const n = Math.min(target, REPART_IN_MB.length);
  return Array.from({ length: n }, (_, g) => {
    const from = Math.floor((g * REPART_IN_MB.length) / n);
    const to = Math.floor(((g + 1) * REPART_IN_MB.length) / n);
    return Array.from({ length: to - from }, (_, i) => from + i);
  });
}

/** Sizes (MB) of the partitions after `repartition(target)` (even) or `coalesce(target)` (neighbours merged). */
export function repartResult(method: Method, target: number): number[] {
  const total = REPART_IN_MB.reduce((a, b) => a + b, 0);
  if (method === "repartition") return Array.from({ length: target }, () => total / target);
  return coalesceGroups(target).map((g) => g.reduce((a, i) => a + REPART_IN_MB[i], 0));
}

/* ── Step 7: table partitions ─────────────────────────────────────────────────────────────── */

export const REGIONS = ["East", "North", "South", "West"] as const;
export type Layout = "flat" | "region";
export type Query = "all" | "west";
/** Illustrative rewrite: the same bytes as 4 region folders of 3 files each. */
export const ROOM_FILES = 3;
const REGION_FILE_BYTES = TOTAL / (REGIONS.length * ROOM_FILES);

export interface TableRead {
  /** Files in the table, and files the query opens. */
  files: number;
  read: number;
  bytes: number;
  /** Spark partitions cut from what is read (32 cores). */
  parts: InputPartition[];
  split: number;
}

export function tableRead(layout: Layout, query: Query): TableRead {
  const all = layout === "flat" ? [...FILE_BYTES] : Array.from({ length: REGIONS.length * ROOM_FILES }, () => REGION_FILE_BYTES);
  const read = layout === "region" && query === "west" ? all.slice(0, ROOM_FILES) : all;
  const conf = { cores: SLOTS };
  return { files: all.length, read: read.length, bytes: read.reduce((a, b) => a + b, 0), parts: inputPartitions(read, conf), split: splitBytes(read, conf) };
}

export { fmtSize };
