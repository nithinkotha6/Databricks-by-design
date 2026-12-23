import { COMMITS, DATA_BYTES, FILES, LAST_VERSION, LOG_BYTES, liveAt, sumBytes, type FileId } from "../ledger-room/story";

/*
 * Lesson 02.05 · Time Travel, RESTORE & VACUUM: the arithmetic behind the scenes. Everything that is a fact
 * about the table (versions, file sizes, which file was removed when) is read from ../ledger-room. What the
 * real history cannot show is labelled "illustrative" where it appears: the real v0 to v12 commits all landed
 * within 36 seconds and the real log has no RESTORE and no VACUUM, so the lesson pretends days pass
 * (an illustrative clock) and constructs one RESTORE page (v13) from the real files.
 */

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

/** The defaults Databricks documents (not measured here): `delta.deletedFileRetentionDuration` and `delta.logRetentionDuration`. */
export const DEFAULT_FILE_DAYS = 7;
export const DEFAULT_LOG_DAYS = 30;

/** The `commitInfo` line of a commit, as the writer (delta-rs) recorded it. */
export interface CommitInfo {
  timestamp: number;
  operation: string;
  operationParameters?: Record<string, unknown>;
  operationMetrics?: Record<string, number>;
  readVersion?: number;
  engineInfo?: string;
  clientVersion?: string;
  txnId?: string;
}
export const infoOf = (version: number): CommitInfo => (JSON.parse(COMMITS[version].lines[0]) as { commitInfo: CommitInfo }).commitInfo;
export const COMMIT_MS: readonly number[] = COMMITS.map((c) => infoOf(c.version).timestamp);

const pad = (n: number, w = 2) => String(n).padStart(w, "0");
/** `2026-12-04 18:01:04` (UTC), with milliseconds on request. */
export function fmtUtc(ms: number, millis = false) {
  const d = new Date(ms);
  const base = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  return millis ? `${base}.${pad(d.getUTCMilliseconds(), 3)}` : base;
}
/** `18:01:04` (UTC). */
export const fmtClock = (ms: number) => fmtUtc(ms).slice(11);

/* ── Time travel by timestamp ─────────────────────────────────────────────────────────────── */

/** The timestamp slider counts whole seconds, starting in the second before the first commit. */
export const T0 = Math.floor(COMMIT_MS[0] / 1000) * 1000;
export const MAX_SEC = Math.ceil((COMMIT_MS[LAST_VERSION] - T0) / 1000);
export const msAt = (sec: number) => T0 + sec * 1000;

/**
 * The version `TIMESTAMP AS OF ts` reads: the latest commit at or before it, or null before the first commit.
 * A commit's time is its `commitInfo.timestamp` here; without in-commit timestamps Delta uses the commit file's modification time,
 * which the writer sets at about the same moment.
 */
export function versionAtTime(ms: number): number | null {
  for (let v = LAST_VERSION; v >= 0; v--) if (COMMIT_MS[v] <= ms) return v;
  return null;
}

/** The span from the first to the last real commit, in seconds. */
export const REAL_SPAN_S = (COMMIT_MS[LAST_VERSION] - COMMIT_MS[0]) / 1000;

/** The first commit that changed the schema (the ADD COLUMN), and the columns the table has after it. */
export const SCHEMA_CHANGE = COMMITS.find((c) => c.operation === "ADD COLUMN")!;

/* ── The story's removed file ─────────────────────────────────────────────────────────────── */

/** Files a page removed, in order: in the real history only the DELETE at v4 removed one (file A). */
export const REMOVED_FILES: readonly FileId[] = FILES.filter((f) => f.removedAt !== null).map((f) => f.id);
export const REMOVED = FILES.find((f) => f.removedAt !== null)!;
/** The last version that still names the removed file. */
export const BEFORE_DELETE = REMOVED.removedAt! - 1;

/* ── RESTORE ──────────────────────────────────────────────────────────────────────────────── */

export interface RestorePlan {
  target: number;
  /** The new version the RESTORE commit would take. */
  version: number;
  /** Files the new page removes (live now, not live at the target). */
  remove: FileId[];
  /** Files the new page re-adds (live at the target, not live now). */
  add: FileId[];
  after: FileId[];
  removedBytes: number;
  restoredBytes: number;
  sizeAfter: number;
}

/** What `RESTORE … TO VERSION AS OF target` writes, computed from the real files. The real history has no RESTORE: the page is constructed. */
export function restorePlan(target: number, from = LAST_VERSION): RestorePlan {
  const now = liveAt(from);
  const then = liveAt(target);
  const remove = now.filter((id) => !then.includes(id));
  const add = then.filter((id) => !now.includes(id));
  return { target, version: from + 1, remove, add, after: then, removedBytes: sumBytes(remove), restoredBytes: sumBytes(add), sizeAfter: sumBytes(then) };
}

/* ── VACUUM ───────────────────────────────────────────────────────────────────────────────── */

/**
 * Removed files VACUUM may delete: out of the table for longer than the retention (`age > retention`, not equal).
 * The age is illustrative: the clock runs from the DELETE at v4, and every removal in the real log happened within a minute of it.
 */
export const eligibleFiles = (ageHours: number, retentionHours: number): FileId[] => (ageHours > retentionHours ? [...REMOVED_FILES] : []);

/** The files a version needs that are gone from the yard: a reader of that version hits a missing file. */
export const brokenAt = (version: number, gone: readonly FileId[]): FileId[] => liveAt(version).filter((id) => gone.includes(id));

/** Versions whose live files include a deleted file. */
export const brokenVersions = (gone: readonly FileId[]): number[] => Array.from({ length: LAST_VERSION + 1 }, (_, v) => v).filter((v) => brokenAt(v, gone).length > 0);

/** The safety check refuses a retention shorter than the table's default unless it is switched off. */
export const retentionRefused = (retentionHours: number, checkOn: boolean) => checkOn && retentionHours < DEFAULT_FILE_DAYS * 24;

/* ── The retention trade-off (illustrative model on the real sizes) ───────────────────────── */

export const AVG_FILE_BYTES = DATA_BYTES / FILES.length;
export const AVG_COMMIT_BYTES = LOG_BYTES / COMMITS.length;
export const LIVE_BYTES = sumBytes(liveAt(LAST_VERSION));

export interface Tradeoff {
  /** Days of history time travel can reach: the shorter of the two clocks. */
  reach: number;
  keptFiles: number;
  keptBytes: number;
  keptPages: number;
  logBytes: number;
  stored: number;
  /** Days of history whose pages survive but whose files are gone. */
  pagesWithoutFiles: number;
  /** Days of removed files kept longer than the log lets anyone reach. */
  filesBeyondReach: number;
}

/**
 * Model: a daily job adds one file and one commit, and one old file leaves the table (as the real v4 DELETE did),
 * so a file retention of N days keeps N removed files and a log retention of N days keeps N pages.
 */
export function tradeoff(logDays: number, fileDays: number): Tradeoff {
  const keptBytes = fileDays * AVG_FILE_BYTES;
  const logBytes = logDays * AVG_COMMIT_BYTES;
  return {
    reach: Math.min(logDays, fileDays),
    keptFiles: fileDays,
    keptBytes,
    keptPages: logDays,
    logBytes,
    stored: LIVE_BYTES + keptBytes + logBytes,
    pagesWithoutFiles: Math.max(0, logDays - fileDays),
    filesBeyondReach: Math.max(0, fileDays - logDays),
  };
}

/** Storage in the unit a person would quote. */
export const fmtStored = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(2)} GB` : `${(bytes / 1e6).toFixed(1)} MB`);
