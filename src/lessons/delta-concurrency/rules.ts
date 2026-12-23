import { FILES, type FileId } from "../ledger-room/story";

/*
 * The conflict rules of lesson 02.03, written once so the scenes, facts, and copy cannot disagree.
 * Sources: the Azure Databricks pages "Isolation levels and write conflicts", "Isolation levels
 * (WriteSerializable and Serializable)", and "Row-level concurrency" (Microsoft Learn, read on 4 Dec 2026),
 * and the open-source Delta Lake ConflictChecker, which fixes the order of the checks. Databricks Runtime
 * is closed source: the order of the checks is the open-source one.
 */

export type Isolation = "WriteSerializable" | "Serializable";

export type CheckId = "protocol" | "metadata" | "added" | "deletedRead" | "deletedDeleted";
export type ExceptionName =
  | "ProtocolChangedException"
  | "MetadataChangedException"
  | "ConcurrentAppendException"
  | "ConcurrentDeleteReadException"
  | "ConcurrentDeleteDeleteException";

export interface Check {
  id: CheckId;
  /** The check as a sentence the answer "yes" to which means it passes. */
  ok: string;
  exception: ExceptionName;
}

/** The loser's checks, in the order open-source Delta runs them (it stops at the first that fails). */
export const CHECKS: readonly Check[] = [
  { id: "protocol", ok: "Protocol unchanged", exception: "ProtocolChangedException" },
  { id: "metadata", ok: "Schema and settings unchanged", exception: "MetadataChangedException" },
  { id: "added", ok: "No new files in what I read", exception: "ConcurrentAppendException" },
  { id: "deletedRead", ok: "Files I read are still there", exception: "ConcurrentDeleteReadException" },
  { id: "deletedDeleted", ok: "Files I delete are still there", exception: "ConcurrentDeleteDeleteException" },
];

export const exceptionOf = (id: CheckId): ExceptionName => CHECKS.find((c) => c.id === id)!.exception;

/** What a transaction read, wrote, and removed: the only things the conflict check looks at. */
export interface Txn {
  /** Only adds files and read nothing from the table (`isBlindAppend` in `commitInfo`). */
  blindAppend: boolean;
  /** Files it adds (data files its page names). */
  adds: number;
  reads: readonly FileId[];
  removes: readonly FileId[];
  /** Changes the schema or a table property. */
  metadata: boolean;
}

export interface Env {
  isolation: Isolation;
  /** The table is partitioned and both jobs name their partitions in their conditions. */
  partitioned: boolean;
  /** The two jobs work in the same partition (only matters when partitioned). */
  samePartition: boolean;
}

export type CheckResult = "pass" | "fail" | "skip";
export interface Verdict {
  results: Record<CheckId, CheckResult>;
  failed: CheckId | null;
}

/**
 * Judge the loser's transaction against the winner's page.
 * - A blind append is ignored by the added-files check at WriteSerializable; at Serializable any added file counts.
 * - Added files conflict when they land where the loser read: anywhere in an unpartitioned table, or in the same partition.
 * - A file the winner removed conflicts when the loser read it, or removes it too.
 */
export function judge(winner: Txn, loser: Txn, env: Env): Verdict {
  const counted = env.isolation === "Serializable" || !winner.blindAppend;
  const fails: Record<CheckId, boolean> = {
    protocol: false,
    metadata: winner.metadata,
    added: !loser.blindAppend && winner.adds > 0 && counted && (!env.partitioned || env.samePartition),
    deletedRead: winner.removes.some((f) => loser.reads.includes(f)),
    deletedDeleted: winner.removes.some((f) => loser.removes.includes(f)),
  };
  const results = {} as Record<CheckId, CheckResult>;
  let failed: CheckId | null = null;
  for (const { id } of CHECKS) {
    if (failed) results[id] = "skip";
    else if (fails[id]) {
      results[id] = "fail";
      failed = id;
    } else results[id] = "pass";
  }
  return { results, failed };
}

/* ── The scenario's transactions (illustrative jobs on the real table) ────────────────────────── */

const orderTs = (id: FileId, bound: "minValues" | "maxValues") => String(FILES.find((f) => f.id === id)!.stats[bound].order_ts);
const live = FILES.filter((f) => f.removedAt === null);

/** Live files whose orders are all before a cutoff (what `DELETE … WHERE order_ts < cutoff` can match; the statistics rule out the rest). */
export const filesBefore = (cutoff: string): FileId[] => live.filter((f) => orderTs(f.id, "maxValues") < cutoff).map((f) => f.id);
/** Live files that hold only orders of the given days. */
export const filesOnDays = (days: readonly string[]): FileId[] =>
  live.filter((f) => days.includes(orderTs(f.id, "minValues").slice(0, 10)) && days.includes(orderTs(f.id, "maxValues").slice(0, 10))).map((f) => f.id);

/** The retention DELETE (orders before 4 December): reads, and removes, the files it can match. */
export const RETENTION_CUTOFF = "2026-12-04T00:00:00Z";
export const RETENTION: readonly FileId[] = filesBefore(RETENTION_CUTOFF);
export const LATE_DAYS = ["2026-12-11", "2026-12-12"] as const;
export const EARLY_DAYS = ["2026-12-05", "2026-12-06"] as const;
export const LATE: readonly FileId[] = filesOnDays(LATE_DAYS);
export const EARLY: readonly FileId[] = filesOnDays(EARLY_DAYS);

export const TXN = {
  /** A late batch of orders: one new file, nothing read. */
  insert: { blindAppend: true, adds: 1, reads: [], removes: [], metadata: false },
  /** The retention DELETE: every row of each file it reads matches, so each is removed and none rewritten. */
  delete: { blindAppend: false, adds: 0, reads: RETENTION, removes: RETENTION, metadata: false },
  /** ALTER TABLE ADD COLUMNS: a new `metaData`, no files. */
  alter: { blindAppend: false, adds: 0, reads: [], removes: [], metadata: true },
  /** A MERGE that updates orders of 11 and 12 December: rewrites each file it reads. */
  mergeLate: { blindAppend: false, adds: LATE.length, reads: LATE, removes: LATE, metadata: false },
  /** A MERGE that updates orders of 5 and 6 December. */
  mergeEarly: { blindAppend: false, adds: EARLY.length, reads: EARLY, removes: EARLY, metadata: false },
} as const satisfies Record<string, Txn>;

/* ── The documented conflict matrix (Azure Databricks, "Row-level concurrency") ───────────────── */

export type MatrixRow = readonly [pair: string, writeSerializable: string, serializable: string];

const DV_OPTIMIZE = "Cannot conflict in tables with deletion vectors enabled, unless ZORDER BY is used. Can conflict otherwise.";
const ZORDER_ONLY = "Can conflict when ZORDER BY is used. Cannot conflict otherwise.";

export const MATRIX_WITHOUT: readonly MatrixRow[] = [
  ["INSERT + INSERT", "Cannot conflict", "Cannot conflict"],
  ["INSERT + UPDATE, DELETE, MERGE", "Cannot conflict", "Can conflict. The UPDATE, DELETE, or MERGE fails, not the INSERT."],
  ["INSERT + OPTIMIZE", "Cannot conflict", "Cannot conflict"],
  ["UPDATE, DELETE, MERGE + UPDATE, DELETE, MERGE", "Can conflict", "Can conflict"],
  ["UPDATE, DELETE, MERGE + OPTIMIZE", DV_OPTIMIZE, DV_OPTIMIZE],
  ["OPTIMIZE + OPTIMIZE", DV_OPTIMIZE, DV_OPTIMIZE],
];

export const MATRIX_WITH: readonly MatrixRow[] = [
  ["INSERT + INSERT", "Cannot conflict", "Cannot conflict"],
  ["INSERT + UPDATE, DELETE, MERGE", "Cannot conflict", "Can conflict when modifying the same row. The UPDATE, DELETE, or MERGE fails, not the INSERT."],
  ["INSERT + OPTIMIZE", "Cannot conflict", "Cannot conflict"],
  ["UPDATE, DELETE, MERGE + UPDATE, DELETE, MERGE", "Can conflict when modifying the same row", "Can conflict when modifying the same row"],
  ["UPDATE, DELETE, MERGE + OPTIMIZE", ZORDER_ONLY, ZORDER_ONLY],
  ["OPTIMIZE + OPTIMIZE", ZORDER_ONLY, ZORDER_ONLY],
];

/** The row of the matrix a scenario falls on (0-based), for highlighting. */
export const MATRIX_ROW = { insertDelete: 1, dml: 3 } as const;
