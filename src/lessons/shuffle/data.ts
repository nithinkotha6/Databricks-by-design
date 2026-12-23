import { broadcastBytes, fmtSize, GB, hashDest, MB, shuffleStats, SPARK_DEFAULTS, waves, type PalletSize } from "../spark-floor";

/*
 * Lesson 03.04 · The Shuffle: the numbers. Two scales, both ILLUSTRATIVE (nothing here was measured):
 *   - the toy run of steps 1 to 5 and 8: 4 map tasks send chips to 3 reduce tasks. A chip stands for about
 *     1 million rows with two columns kept (customer_id, price: about 16 bytes each), so 16 MB.
 *   - the big run of steps 6 and 7: a 2 TB shuffle. Unit convention: 1 TB is taken as 1,000 GB so the sums stay
 *     round (2,000 GB / 200 = 10 GB); sizes below a TB use binary units (1 GB = 1,024 MB), like Spark's settings.
 * Destinations use `hashDest` from the shared model: an FNV-1a hash, not Spark's Murmur3.
 */

export const M = 4;
export const N = 3;
export const EXECUTORS = 4;
export const CORES = 8;
export const SLOTS = EXECUTORS * CORES;
export const CHIP_BYTES = 16 * MB;

/* ── The toy run ──────────────────────────────────────────────────────────────────────────── */

export interface RowChip {
  key: string;
  dest: number;
  mapper: number;
  /** 0 to 2 when the chip is one of the three featured customers (they appear on every pallet), else null. */
  featured: number | null;
  /** Place on the mapper's pallet, 0 to 5. */
  slot: number;
}

const keyOf = (n: number) => `C-${n}`;
let next = 1001;
/** The next customer id whose hash lands on `dest`. */
const take = (dest: number): string => {
  while (hashDest(keyOf(next), N) !== dest) next++;
  return keyOf(next++);
};

/** One customer per destination, each with a chip on every pallet. */
export const FEATURED = [0, 1, 2].map((dest) => ({ key: take(dest), dest }));
const OTHER_DESTS = [[0, 0, 1], [1, 2, 2], [2, 0, 1], [0, 1, 1]];

/** The chips on each mapper's pallet, in pallet order (3 featured and 3 other customers each). */
export const ROWS: RowChip[][] = Array.from({ length: M }, (_, m) => {
  const feat = FEATURED.map((f, i) => ({ key: f.key, dest: f.dest, mapper: m, featured: i as number | null }));
  const others = OTHER_DESTS[m].map((dest) => ({ key: take(dest), dest, mapper: m, featured: null as number | null }));
  const base = [feat[0], others[0], feat[1], others[1], feat[2], others[2]];
  return base.map((_, i) => ({ ...base[(i + m) % base.length], slot: i }));
});

export const ALL_ROWS: RowChip[] = ROWS.flat();
export const TOTAL_CHIPS = ALL_ROWS.length;

/** Chips in the block that mapper m wrote for reducer d. */
export const blockChips = (m: number, d: number) => ROWS[m].filter((r) => r.dest === d).length;
export const blockBytes = (m: number, d: number) => blockChips(m, d) * CHIP_BYTES;

/** What reducer d fetches, in arrival order (by mapper, then by place on the pallet). */
export const ARRIVALS: RowChip[][] = Array.from({ length: N }, (_, d) => ALL_ROWS.filter((r) => r.dest === d));
/** The same rows sorted by key (equal keys end up next to each other). */
export const SORTED: RowChip[][] = ARRIVALS.map((rows) => [...rows].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.mapper - b.mapper)));
/** One entry per distinct key: how many chips it adds up. */
export interface Group {
  key: string;
  count: number;
  featured: number | null;
}
export const GROUPS: Group[][] = SORTED.map((rows) => {
  const out: Group[] = [];
  rows.forEach((r) => {
    const last = out[out.length - 1];
    if (last && last.key === r.key) last.count++;
    else out.push({ key: r.key, count: 1, featured: r.featured });
  });
  return out;
});

export const WRITE_BYTES = TOTAL_CHIPS * CHIP_BYTES;
export const TOY = shuffleStats(M, N, WRITE_BYTES, EXECUTORS);
/** Share of the bytes that cross the network: each worker keeps its own block (3 of 4 with 4 workers). */
export const REMOTE_SHARE = TOY.remoteBytes / TOY.readBytes;
/** In the toy, a reduce task's memory share holds 7 chips (112 MB): a bigger partition spills the rest. */
export const SHORT_MEMORY_CHIPS = 7;
export const spillChips = (d: number, short: boolean) => (short ? Math.max(0, ARRIVALS[d].length - SHORT_MEMORY_CHIPS) : 0);
export const spillBytesToy = (short: boolean) => [0, 1, 2].reduce((n, d) => n + spillChips(d, short) * CHIP_BYTES, 0);

/** Fetch rounds of step 3: round m fetches every reducer's block from mapper m. */
export const FETCH = { start: 1600, round: 900, stagger: 140, travel: 1500 } as const;
export const fetchTimes = (m: number, d: number) => {
  const t0 = FETCH.start + m * FETCH.round + d * FETCH.stagger;
  return { t0, t1: t0 + FETCH.travel };
};

/** Map-side timing of step 2: when chip `slot` of mapper m is hashed, leaves, and lands in its bin. */
export const MAP = { start: 1400, step: 800, leave: 600, travel: 800 } as const;
export const rowTimes = (m: number, slot: number) => {
  const hash = MAP.start + slot * MAP.step + m * 90;
  const leave = hash + MAP.leave;
  return { hash, leave, land: leave + MAP.travel };
};

/* ── The big run (steps 6 and 7) ──────────────────────────────────────────────────────────── */

export const BIG = 2000 * GB;
/** Working memory of one task slot (a node's execution memory shared by its 8 cores): illustrative. */
export const TASK_MEMORY = 4 * GB;
/** spark.sql.adaptive.advisoryPartitionSizeInBytes (Databricks docs: 64 MB). */
export const ADVISORY = 64 * MB;
/** spark.sql.adaptive.coalescePartitions.minPartitionNum default (Databricks docs): two times the cores. */
export const MIN_COALESCED = 2 * SLOTS;

export const INPUT_STOPS = [100 * GB, 500 * GB, 1000 * GB, 2000 * GB, 5000 * GB];
export const PARTITION_STOPS = [200, 1000, 2000, 5000, 10000, 20000, 50000, 100000];

const trim = (v: number, digits = 1) => String(Number(v.toFixed(digits)));

/** "2 TB" for 2,000 GB (1 TB = 1,000 GB here), else Spark's binary units. */
export function fmtBig(bytes: number): string {
  const gb = bytes / GB;
  return gb >= 1000 ? `${trim(gb / 1000, 2)} TB` : fmtSize(bytes, bytes >= GB ? 1 : 0);
}

export const fmtCount = (n: number) => n.toLocaleString("en-US");

/** A toy-run volume in whole MB ("0 MB" for nothing, never "0 B"). */
export const fmtVol = (bytes: number) => (bytes <= 0 ? "0 MB" : fmtSize(bytes, 0));

export function fmtBlocks(n: number): string {
  if (n >= 1e9) return `${trim(n / 1e9)} billion`;
  if (n >= 1e6) return `${trim(n / 1e6)} million`;
  return fmtCount(n);
}

export interface Run {
  bytes: number;
  partitions: number;
  /** Reduce tasks that actually run (fewer than `partitions` after AQE coalescing). */
  tasks: number;
  perTask: number;
  waves: number;
  spills: boolean;
  spillBytes: number;
  coalesced: boolean;
  mapTasks: number;
  /** Shuffle blocks written: map tasks x configured partitions. */
  blocks: number;
}

/** One shuffle of `bytes` through `partitions` reduce partitions, with AQE coalescing on or off. */
export function runShuffle(bytes: number, partitions: number, aqe: boolean): Run {
  const mapTasks = Math.max(1, Math.round(bytes / SPARK_DEFAULTS.maxPartitionBytes));
  const stats = shuffleStats(mapTasks, partitions, bytes, EXECUTORS);
  const coalesced = aqe && stats.bytesPerReducer < ADVISORY;
  const tasks = coalesced ? Math.min(partitions, Math.max(MIN_COALESCED, Math.ceil(bytes / ADVISORY))) : partitions;
  const perTask = bytes / tasks;
  const spills = perTask > TASK_MEMORY;
  return { bytes, partitions, tasks, perTask, waves: waves(tasks, SLOTS), spills, spillBytes: spills ? tasks * (perTask - TASK_MEMORY) : 0, coalesced, mapTasks, blocks: stats.blocks };
}

/** The pallet that stands for a task's partition. */
export const sizeOfTask = (bytes: number): PalletSize => (bytes <= 256 * MB ? "small" : bytes <= 1 * GB ? "medium" : bytes <= TASK_MEMORY ? "large" : "huge");

/* ── Avoiding it (step 8) ─────────────────────────────────────────────────────────────────── */

export const CUSTOMERS_BYTES = 8 * MB;
export interface Avoid {
  filter: boolean;
  pre: boolean;
  broadcast: boolean;
}

/** A date filter drops the first 2 of the 3 other customers' chips on every pallet (a third of all chips). */
export const isFiltered = (row: RowChip) => row.featured === null && ROWS[row.mapper].filter((r) => r.featured === null && r.slot < row.slot).length < 2;

export function avoidStats({ filter, pre, broadcast }: Avoid) {
  const kept = filter ? ALL_ROWS.filter((r) => !isFiltered(r)).length : TOTAL_CHIPS;
  // Without pre-aggregation every chip is two chips' worth of rows (they are added up per pallet first when it is on).
  const chipBytes = kept * CHIP_BYTES * (pre ? 1 : 2);
  const write = chipBytes + (broadcast ? 0 : CUSTOMERS_BYTES);
  const network = write * REMOTE_SHARE + (broadcast ? broadcastBytes(CUSTOMERS_BYTES, EXECUTORS) : 0);
  return { kept, write, network, exchanges: broadcast ? 1 : 2 };
}
