import { broadcastBytes, fmtSize, GB, inputPartitions, KB, MB, shuffleStats, SPARK_DEFAULTS, TB } from "../spark-floor";
import { file, LAST_VERSION, liveAt, sumBytes, sumRows } from "../ledger-room/story";

/*
 * Lesson 03.05 · Join Strategies: pure model. Sizes are bytes. The rules are Spark's own (JoinSelection in
 * SparkStrategies.scala and the Databricks AQE page): with no hint, a side whose size is at most
 * spark.sql.autoBroadcastJoinThreshold (10 MB) is broadcast; otherwise both sides are shuffled and, because
 * spark.sql.join.preferSortMergeJoin is true by default, joined by sort-merge. Shuffle hash is planned only
 * for a hint (or a different configuration). Network bytes are MODELLED from the sizes, never measured.
 */

export const WORKERS = 4;
export const CORES = 8;
export const SLOTS = WORKERS * CORES;

/* ── The real fact table: contoso.silver.orders ───────────────────────────────────────────── */

const LIVE = liveAt(LAST_VERSION);
export const ORDERS_FILES = LIVE.length;
export const ORDERS_BYTES = sumBytes(LIVE);
export const ORDERS_ROWS = sumRows(LIVE);
/** Input partitions Spark plans for the real table on the 32-slot cluster (lesson 03.02's rule). */
export const ORDERS_PARTITIONS = inputPartitions(
  LIVE.map((id) => file(id).bytes),
  { cores: SLOTS },
).length;

/* ── Spark and Databricks limits the lesson quotes ────────────────────────────────────────── */

/** spark.sql.autoBroadcastJoinThreshold: 10 MB. */
export const THRESHOLD = SPARK_DEFAULTS.autoBroadcastJoinThreshold;
/** spark.databricks.adaptive.autoBroadcastJoinThreshold: the limit AQE uses to switch a sort-merge join at run time (Databricks docs: 30 MB). */
export const AQE_THRESHOLD = 30 * MB;
/** spark.sql.broadcastTimeout: 300 seconds. */
export const TIMEOUT_S = 300;
/** spark.sql.maxBroadcastTableSize: 8 GB (a fixed limit in Spark before 4.1). */
export const SIZE_CAP = 8 * GB;
/** spark.sql.shuffle.partitions: 200. */
export const SHUFFLE_PARTS = SPARK_DEFAULTS.shufflePartitions;

/* ── Strategies ───────────────────────────────────────────────────────────────────────────── */

export type Strategy = "broadcast" | "sort-merge" | "shuffle-hash";
export const STRATEGIES: readonly Strategy[] = ["broadcast", "sort-merge", "shuffle-hash"];

/** The node name in an EXPLAIN plan. */
export const NODE: Record<Strategy, string> = { broadcast: "BroadcastHashJoin", "sort-merge": "SortMergeJoin", "shuffle-hash": "ShuffledHashJoin" };
/** The plain name. */
export const NAME: Record<Strategy, string> = { broadcast: "Broadcast hash join", "sort-merge": "Sort-merge join", "shuffle-hash": "Shuffle hash join" };

/** What Spark plans with default settings and no hint, from the size of the smaller side. */
export function pick(small: number): { strategy: Strategy; rule: string } {
  return small <= THRESHOLD
    ? { strategy: "broadcast", rule: `${fmtSize(small)} is at most ${fmtSize(THRESHOLD)}` }
    : { strategy: "sort-merge", rule: `${fmtSize(small)} is over ${fmtSize(THRESHOLD)}` };
}

/**
 * Network bytes of a strategy (modelled). Broadcast: the driver collects the small side once, then every worker
 * receives a copy (`broadcastBytes`). Shuffle joins: every byte of both sides is shuffled, and with W workers
 * (W - 1) / W of it crosses the network (`shuffleStats(...).remoteBytes`). The big side never moves in a broadcast.
 */
export function network(strategy: Strategy, big: number, small: number, workers = WORKERS): number {
  if (strategy === "broadcast") return small + broadcastBytes(small, workers);
  const maps = (bytes: number) => Math.max(1, Math.ceil(bytes / SPARK_DEFAULTS.maxPartitionBytes));
  return shuffleStats(maps(big), SHUFFLE_PARTS, big, workers).remoteBytes + shuffleStats(maps(small), SHUFFLE_PARTS, small, workers).remoteBytes;
}

/** The hash table one reduce task builds from the smaller side in a shuffle hash join (even keys). */
export const hashPerPartition = (small: number) => small / SHUFFLE_PARTS;

/* ── Size stops for the sliders ───────────────────────────────────────────────────────────── */

/** The small side (the products table: illustrative). Stop 3 (8 MB) is the default. */
export const SMALL_STOPS: readonly number[] = [256 * KB, 1 * MB, 4 * MB, 8 * MB, 10 * MB, 16 * MB, 30 * MB, 64 * MB, 1 * GB, 5 * GB];
export const DEFAULT_SMALL = 3;
/** The big side: stop 0 is the real table; the rest are illustrative growth. */
export const BIG_STOPS: readonly number[] = [ORDERS_BYTES, 10 * GB, 100 * GB, 2 * TB];
export const DEFAULT_BIG = 0;

export const bigLabel = (i: number) => (i === 0 ? "contoso.silver.orders" : "orders (illustrative)");

/** Pallet size for a table size: small to huge. */
export const palletSize = (bytes: number): "small" | "medium" | "large" | "huge" =>
  bytes <= 10 * MB ? "small" : bytes <= 100 * MB ? "medium" : bytes <= 2 * GB ? "large" : "huge";

export { fmtSize };
