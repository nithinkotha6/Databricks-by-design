import { LAST_VERSION } from "../ledger-room/story";
import {
  diskCacheInvalidate,
  diskCacheRead,
  EMPTY_DISK_CACHE,
  fmtBytes,
  GB,
  ORDERS_FILES,
  RESULT_CACHE_HIT_MS,
  resultCacheLookup,
  sparkCache,
  type CachedFrame,
  type DataFile,
  type ResultCacheVerdict,
  type SparkCacheResult,
  type StorageLevel,
} from "../service-counter";

/*
 * Lesson 12.03 · the numbers. Semantics are the Azure Databricks docs' (result cache, disk cache, Spark cache: see panels.ts); EVERY number is MODELLED or ILLUSTRATIVE and is labelled so on screen:
 * the 11 files of `contoso.silver.orders` come from 02.02's real table (42 MB each, rounded); read speeds, the 4-worker warehouse, the 24 GB executor heap, the DataFrame sizes and the fixed
 * compute time are invented. The table version is 02.02's last real version; the UPDATE that follows it is illustrative. The kit's models (`resultCacheLookup`, `diskCacheRead`,
 * `sparkCache`) do the arithmetic.
 */

export const TABLE = "contoso.silver.orders";
export const V0 = LAST_VERSION;
export const V1 = LAST_VERSION + 1;

/** ILLUSTRATIVE query texts (the columns are not taken from the captured table). */
export const Q_A = "SELECT customer_id, order_ts FROM contoso.silver.orders ORDER BY order_ts DESC LIMIT 10";
export const Q_A_CHANGED = "SELECT customer_id, order_ts FROM contoso.silver.orders ORDER BY order_ts DESC LIMIT 20";
export const Q_B = "SELECT COUNT(DISTINCT customer_id) FROM contoso.silver.orders";

/* ── Times (MODELLED) ─────────────────────────────────────────────────────────────────────── */

/** MODELLED: a fixed cost for planning and computing a query, whichever cache feeds it. */
export const COMPUTE_MS = 250;
/** MODELLED: a Small warehouse cluster has 4 workers. */
export const WORKERS = 4;
/** ILLUSTRATIVE: room for the disk cache (more than the whole table). */
const DISK_CAPACITY = 8 * GB;
/** MODELLED: an action on a Spark-cached DataFrame reads memory. */
export const MEMORY_MS = 30;

export const FILES: readonly DataFile[] = ORDERS_FILES;
export const TABLE_BYTES = FILES.reduce((s, f) => s + f.bytes, 0);
/** The file an UPDATE rewrites (copy of a data file under a new name). */
export const REWRITTEN = 3;
export const NEW_FILE: DataFile = { id: "part-00011.snappy.parquet", bytes: FILES[REWRITTEN].bytes };
export const NEW_SLOT = 11;

/* ── Disk cache ───────────────────────────────────────────────────────────────────────────── */

export type DiskCacheStart = "cold" | "warm";

export interface FileRead {
  id: string;
  bytes: number;
  /** Where the file sits in the yard (the new file takes the last slot). */
  slot: number;
  /** Already in the disk cache when the read starts. */
  cached: boolean;
}

export interface DiskRun {
  files: FileRead[];
  bytesFromCache: number;
  bytesFromStorage: number;
  /** `read_io_cache_percent` as the model gives it. */
  pct: number;
  readMs: number;
  totalMs: number;
  /** Files already cached when the read starts. */
  cachedAtStart: number;
}

const WARM_STATE = diskCacheRead(EMPTY_DISK_CACHE, FILES, { capacityBytes: DISK_CAPACITY, workers: WORKERS }).state;

/** One read of the whole table through the disk cache: cold (empty) or warm (every file cached), with or without one file rewritten by an UPDATE in between. */
export function diskRun(start: DiskCacheStart, changed: boolean): DiskRun {
  let state = start === "warm" ? WARM_STATE : EMPTY_DISK_CACHE;
  if (changed && start === "warm") state = diskCacheInvalidate(state, [FILES[REWRITTEN].id]);
  const reads = FILES.map((f, i) => (changed && i === REWRITTEN ? NEW_FILE : f));
  const res = diskCacheRead(state, reads, { capacityBytes: DISK_CAPACITY, workers: WORKERS });
  const files = reads.map((f, i): FileRead => ({ id: f.id, bytes: f.bytes, slot: changed && i === REWRITTEN ? NEW_SLOT : i, cached: state.files[f.id] !== undefined }));
  return { files, bytesFromCache: res.bytesFromCache, bytesFromStorage: res.bytesFromStorage, pct: res.readIoCachePct, readMs: res.ms, totalMs: COMPUTE_MS + res.ms, cachedAtStart: files.filter((f) => f.cached).length };
}

const COLD = diskRun("cold", false);
const WARM = diskRun("warm", false);
const WARM_CHANGED = diskRun("warm", true);

/** The three ways to answer, in the model's milliseconds. */
export const MS = { result: RESULT_CACHE_HIT_MS, disk: WARM.totalMs, storage: COLD.totalMs, diskOneChanged: WARM_CHANGED.totalMs } as const;

/* ── Result cache ─────────────────────────────────────────────────────────────────────────── */

export type QueryChoice = "same" | "changed";
export type WarehouseChoice = "pro" | "serverless";
export type Since = "nothing" | "restart" | "day";

/** The answer cached when the query first ran at table version V0 (minute 0). */
export function resultRun(query: QueryChoice, type: WarehouseChoice, since: Since, tableVersion = V0) {
  const r = resultCacheLookup(
    { sql: Q_A, versions: { [TABLE]: V0 }, storedAtMin: 0 },
    { sql: query === "same" ? Q_A : Q_A_CHANGED, versions: { [TABLE]: tableVersion }, nowMin: since === "day" ? 25 * 60 : 30, type, restartedAtMin: since === "restart" ? 20 : undefined },
  );
  return { ...r, ms: r.hit ? r.ms : MS.storage };
}

export type Verdict = ResultCacheVerdict;

/* ── Spark cache ──────────────────────────────────────────────────────────────────────────── */

/** ILLUSTRATIVE executor heap in GB. */
export const HEAP_GB = 24;
export const BASE_FRAMES: readonly CachedFrame[] = [
  { name: "orders_df", sizeGB: 3 },
  { name: "customers_df", sizeGB: 2 },
  { name: "revenue_df", sizeGB: 4 },
];
export type Huge = 0 | 10 | 20;
export type Exec = "little" | "lot";
export const EXEC_GB: Record<Exec, number> = { little: 2, lot: 8 };

export function sparkRun(huge: Huge, level: StorageLevel, exec: Exec): SparkCacheResult {
  const cached: CachedFrame[] = [...BASE_FRAMES, ...(huge ? [{ name: "huge_df", sizeGB: huge }] : [])].map((f) => ({ ...f, level }));
  return sparkCache({ heapGB: HEAP_GB, cached, executionGB: EXEC_GB[exec] });
}

/* ── Placeholder rows of system.query.history for step 7 (shape from the docs; values are placeholders) ──────────────── */

export type LineRole = "cold" | "result" | "disk" | "update";

const id = (n: number) => `01f0a1b2-0000-0000-0000-${String(n).padStart(12, "0")}`;

export function historyLines(): { lines: string[]; roles: LineRole[] } {
  const rows: Array<[LineRole, Record<string, unknown>]> = [
    [
      "cold",
      { statement_id: id(1), statement_text: Q_A, execution_status: "FINISHED", total_duration_ms: MS.storage, read_bytes: COLD.bytesFromCache + COLD.bytesFromStorage, read_io_cache_percent: COLD.pct, from_result_cache: false, cache_origin_statement_id: id(1) },
    ],
    ["result", { statement_id: id(2), statement_text: Q_A, execution_status: "FINISHED", total_duration_ms: MS.result, from_result_cache: true, cache_origin_statement_id: id(1) }],
    [
      "disk",
      { statement_id: id(3), statement_text: Q_B, execution_status: "FINISHED", total_duration_ms: MS.disk, read_bytes: WARM.bytesFromCache + WARM.bytesFromStorage, read_io_cache_percent: WARM.pct, from_result_cache: false, cache_origin_statement_id: id(3) },
    ],
    [
      "update",
      {
        statement_id: id(4),
        statement_text: Q_A,
        execution_status: "FINISHED",
        total_duration_ms: MS.diskOneChanged,
        read_bytes: WARM_CHANGED.bytesFromCache + WARM_CHANGED.bytesFromStorage,
        read_io_cache_percent: WARM_CHANGED.pct,
        from_result_cache: false,
        cache_origin_statement_id: id(4),
      },
    ],
  ];
  return { lines: rows.map(([, r]) => JSON.stringify(r)), roles: rows.map(([role]) => role) };
}

export const TABLE_SIZE = fmtBytes(TABLE_BYTES);
