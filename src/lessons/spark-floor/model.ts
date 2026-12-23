/*
 * Spark floor model: pure scheduling and sizing math shared by the Track 03 lessons (no React, no
 * deps). Sizes are bytes; durations are ms. Spark facts were checked against
 * spark.apache.org/docs/latest/sql-performance-tuning.html and the Spark sources
 * `FilePartition.maxSplitBytes`, `FilePartition.getFilePartitions`, `PartitionedFileUtil.splitFiles`.
 */

export const KB = 1024;
export const MB = 1024 * KB;
export const GB = 1024 * MB;
export const TB = 1024 * GB;

/** Spark defaults the lessons quote (conf values are binary: 128 MB = 134,217,728 bytes). */
export const SPARK_DEFAULTS = {
  /** spark.sql.files.maxPartitionBytes */
  maxPartitionBytes: 128 * MB,
  /** spark.sql.files.openCostInBytes */
  openCostInBytes: 4 * MB,
  /** spark.sql.shuffle.partitions */
  shufflePartitions: 200,
  /** spark.sql.autoBroadcastJoinThreshold */
  autoBroadcastJoinThreshold: 10 * MB,
} as const;

/** "128 MB", "1.5 GB": binary units (as Spark's confs), trailing zeros trimmed. */
export function fmtSize(bytes: number, digits = 1): string {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = Math.abs(bytes);
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u++;
  }
  return `${bytes < 0 ? "-" : ""}${Number(v.toFixed(digits))} ${units[u]}`;
}

/* ── Waves and the task scheduler ─────────────────────────────────────────────────────────── */

/** Rounds a stage needs: waves = ceil(tasks / slots). 0 when there is nothing to run. */
export function waves(tasks: number, slots: number): number {
  return tasks <= 0 || slots <= 0 ? 0 : Math.ceil(tasks / slots);
}

/** Tasks running at once: parallelism = min(tasks, slots). */
export function parallelism(tasks: number, slots: number): number {
  return Math.max(0, Math.min(tasks, slots));
}

export interface TaskRun {
  /** Which slot (0 .. slots - 1, executor-major: slot = executor * cores + core) ran the task. */
  slot: number;
  startMs: number;
  endMs: number;
}

/**
 * Spark's greedy scheduling of one stage: tasks are queued in partition order and a slot that is
 * (or becomes) free takes the next queued task, so slot = argmin(freeAt) (ties: lowest slot),
 * startMs = freeAt[slot], endMs = startMs + taskMs[i]. Ignores locality waits and launch latency.
 * Returns one entry per task, in task order.
 */
export function schedule(taskMs: readonly number[], slots: number, startMs = 0): TaskRun[] {
  const n = Math.max(1, Math.floor(slots));
  const freeAt = new Array<number>(n).fill(startMs);
  return taskMs.map((d) => {
    let s = 0;
    for (let i = 1; i < n; i++) if (freeAt[i] < freeAt[s]) s = i;
    const start = freeAt[s];
    const end = start + Math.max(0, d);
    freeAt[s] = end;
    return { slot: s, startMs: start, endMs: end };
  });
}

/** Wall time of the stage: makespan = max(endMs) of its schedule (0 with no tasks). */
export function makespan(taskMs: readonly number[], slots: number): number {
  return schedule(taskMs, slots).reduce((m, r) => Math.max(m, r.endMs), 0);
}

/** Share of slot time that does work: utilization = sum(taskMs) / (slots * makespan), 0 to 1. */
export function utilization(taskMs: readonly number[], slots: number): number {
  const span = makespan(taskMs, slots);
  const n = Math.max(1, Math.floor(slots));
  return span <= 0 ? 0 : taskMs.reduce((a, d) => a + Math.max(0, d), 0) / (n * span);
}

/** Tasks running at time tMs: count of runs with startMs <= tMs < endMs. */
export function runningAt(runs: readonly TaskRun[], tMs: number): number {
  return runs.reduce((n, r) => (r.startMs <= tMs && tMs < r.endMs ? n + 1 : n), 0);
}

/* ── Input splits (how files become the first partitions) ─────────────────────────────────── */

export interface InputConf {
  /** spark.sql.files.maxPartitionBytes (default 128 MB). */
  maxPartitionBytes?: number;
  /** spark.sql.files.openCostInBytes (default 4 MB). */
  openCostInBytes?: number;
  /** Default parallelism: the total cores of the cluster (spark.sql.files.minPartitionNum unset). */
  cores: number;
  /** Parquet, ORC and JSON files can be cut at maxSplitBytes (default true). */
  splittable?: boolean;
}

/**
 * Spark's maxSplitBytes = min(maxPartitionBytes, max(openCostInBytes, bytesPerCore)), where
 * bytesPerCore = floor((sum of file sizes + openCost * number of files) / cores).
 * (`FilePartition.maxSplitBytes`; `spark.sql.files.minPartitionNum` replaces `cores` when set.)
 */
export function splitBytes(fileBytes: readonly number[], conf: InputConf): number {
  const { maxPartitionBytes = SPARK_DEFAULTS.maxPartitionBytes, openCostInBytes = SPARK_DEFAULTS.openCostInBytes, cores } = conf;
  const total = fileBytes.reduce((a, b) => a + b + openCostInBytes, 0);
  const bytesPerCore = Math.floor(total / Math.max(1, cores));
  return Math.min(maxPartitionBytes, Math.max(openCostInBytes, bytesPerCore));
}

/** A slice of one input file (its index, byte offset, and length). */
export interface FilePiece {
  file: number;
  offset: number;
  length: number;
}

/** One planned input partition (one task): the pieces packed into it. */
export interface InputPartition {
  index: number;
  /** Sum of the piece lengths (the open cost is not included). */
  bytes: number;
  pieces: FilePiece[];
  /** Distinct files touched. */
  files: number;
}

/**
 * The input partitions Spark plans for a file scan:
 * 1. cut each splittable file into pieces of at most maxSplitBytes (an unsplittable file is one piece);
 * 2. sort the pieces by length, largest first;
 * 3. pack them in that order: close the current partition when currentSize + piece.length > maxSplitBytes,
 *    then add the piece and currentSize += piece.length + openCostInBytes.
 * Ignores `spark.sql.files.maxPartitionNum`.
 */
export function inputPartitions(fileBytes: readonly number[], conf: InputConf): InputPartition[] {
  const { openCostInBytes = SPARK_DEFAULTS.openCostInBytes, splittable = true } = conf;
  const max = Math.max(1, splitBytes(fileBytes, conf));
  const pieces: FilePiece[] = [];
  fileBytes.forEach((len, file) => {
    if (!splittable) pieces.push({ file, offset: 0, length: len });
    else for (let offset = 0; offset < len; offset += max) pieces.push({ file, offset, length: Math.min(max, len - offset) });
  });
  pieces.sort((a, b) => b.length - a.length);
  const out: InputPartition[] = [];
  let cur: FilePiece[] = [];
  let size = 0;
  const close = () => {
    if (cur.length > 0) out.push({ index: out.length, bytes: cur.reduce((a, p) => a + p.length, 0), pieces: cur, files: new Set(cur.map((p) => p.file)).size });
    cur = [];
    size = 0;
  };
  for (const p of pieces) {
    if (size + p.length > max) close();
    size += p.length + openCostInBytes;
    cur.push(p);
  }
  close();
  return out;
}

/* ── Shuffle ──────────────────────────────────────────────────────────────────────────────── */

/**
 * Which of n reducers a key goes to: 32-bit FNV-1a hash of String(key), mod n. Stable and evenly
 * spread, but only ILLUSTRATIVE of hash partitioning (Spark uses pmod(Murmur3(key), n)).
 */
export function hashDest(key: string | number, n: number): number {
  if (n < 1) return 0;
  let h = 0x811c9dc5;
  const s = String(key);
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0) % Math.floor(n);
}

export interface ShuffleStats {
  /** Blocks = mapTasks x reduceTasks: every map task cuts its output into one block per reducer. */
  blocks: number;
  /** Shuffle write: every byte is written once by the map side. */
  writeBytes: number;
  /** Shuffle read: every byte is fetched once by the reduce side (equal to the write). */
  readBytes: number;
  /** readBytes / reduceTasks (even keys). */
  bytesPerReducer: number;
  /** readBytes / blocks (even keys). */
  bytesPerBlock: number;
  /** Bytes that cross the network: bytes * (executors - 1) / executors (outputs spread evenly; local blocks skip the network). */
  remoteBytes: number;
}

/** Totals of one shuffle of `bytes` from mapTasks to reduceTasks (even keys; executors default 1). */
export function shuffleStats(mapTasks: number, reduceTasks: number, bytes: number, executors = 1): ShuffleStats {
  const m = Math.max(0, mapTasks);
  const n = Math.max(0, reduceTasks);
  const e = Math.max(1, executors);
  return {
    blocks: m * n,
    writeBytes: bytes,
    readBytes: bytes,
    bytesPerReducer: n > 0 ? bytes / n : 0,
    bytesPerBlock: m * n > 0 ? bytes / (m * n) : 0,
    remoteBytes: (bytes * (e - 1)) / e,
  };
}

/** Bytes sent to executors to broadcast a table: tableBytes x executors (the driver also collects one copy first). */
export function broadcastBytes(tableBytes: number, executors: number): number {
  return tableBytes * Math.max(0, executors);
}
