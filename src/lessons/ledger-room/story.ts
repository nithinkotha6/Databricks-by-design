import { ARTIFACT_DATA } from "./artifacts.generated";

/*
 * The history of the Contoso orders table as the log recorded it: 13 commits (v0 to v12), 12 data
 * files, one checkpoint at v10. Everything is parsed from the real commit files; the letters A to L
 * are only a name for each file in order of arrival (a crate carries no text in the scene).
 */

export type FileId = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J" | "K" | "L";
const LETTERS = "ABCDEFGHIJKL";

export interface FileStats {
  numRecords: number;
  minValues: Record<string, string | number>;
  maxValues: Record<string, string | number>;
  nullCount: Record<string, number>;
}

export interface DataFile {
  id: FileId;
  /** The full file name, as written in the log. */
  path: string;
  /** `part-00000-5979368c…`: the name a plate has room for. */
  short: string;
  bytes: number;
  rows: number;
  /** The version whose page added it. */
  addedAt: number;
  /** The version whose page removed it, if any. */
  removedAt: number | null;
  stats: FileStats;
  /** Position in the yard's slot grid: order of arrival. */
  slot: number;
}

export interface Commit {
  version: number;
  /** `00000000000000000012.json`. */
  name: string;
  /** The operation as the writer recorded it (`WRITE`, `ADD COLUMN`, `DELETE`). */
  operation: string;
  /** The writer's own operation metrics from `commitInfo` (delta-rs names them in snake_case), as numbers. */
  metrics: Record<string, number>;
  bytes: number;
  /** Each line of the file, exactly as written. */
  lines: string[];
  /** The action on each line, in file order. */
  kinds: string[];
  adds: FileId[];
  removes: FileId[];
  /** The line holding each file's `add` or `remove`. */
  lineOf: Partial<Record<FileId, number>>;
  /** Columns in the schema once this commit applies. */
  columns: number;
}

interface RawCommit {
  version: number;
  file: string;
  lines: string[];
  actions: string[];
  bytes: number;
}

const letterOf = new Map<string, FileId>();
const files: DataFile[] = [];
let columns = 0;

export const COMMITS: Commit[] = (ARTIFACT_DATA.delta.commits as unknown as RawCommit[]).map((raw) => {
  const adds: FileId[] = [];
  const removes: FileId[] = [];
  const lineOf: Partial<Record<FileId, number>> = {};
  let operation = "";
  let metrics: Record<string, number> = {};
  raw.lines.forEach((line, i) => {
    const action = JSON.parse(line) as Record<string, Record<string, unknown>>;
    if (action.commitInfo) {
      operation = String(action.commitInfo.operation);
      metrics = Object.fromEntries(Object.entries((action.commitInfo.operationMetrics ?? {}) as Record<string, unknown>).map(([k, v]) => [k, Number(v)]));
    }
    if (action.metaData) columns = (JSON.parse(String(action.metaData.schemaString)) as { fields: unknown[] }).fields.length;
    if (action.add) {
      const path = String(action.add.path);
      const id = LETTERS[files.length] as FileId;
      letterOf.set(path, id);
      files.push({
        id,
        path,
        short: `${path.match(/^part-\d{5}-[0-9a-f]{8}/)?.[0] ?? path}…`,
        bytes: Number(action.add.size),
        rows: (JSON.parse(String(action.add.stats)) as FileStats).numRecords,
        addedAt: raw.version,
        removedAt: null,
        stats: JSON.parse(String(action.add.stats)) as FileStats,
        slot: files.length,
      });
      adds.push(id);
      lineOf[id] = i;
    }
    if (action.remove) {
      const id = letterOf.get(String(action.remove.path))!;
      files.find((f) => f.id === id)!.removedAt = raw.version;
      removes.push(id);
      lineOf[id] = i;
    }
  });
  return { version: raw.version, name: raw.file, operation, metrics, bytes: raw.bytes, lines: raw.lines, kinds: raw.actions, adds, removes, lineOf, columns };
});

export const FILES: readonly DataFile[] = files;
export const file = (id: FileId) => FILES.find((f) => f.id === id)!;
export const commit = (version: number) => COMMITS[version];
export const LAST_VERSION = COMMITS.length - 1;

/** The table's live files at a version: added at or before it and not removed at or before it. */
export const liveAt = (version: number): FileId[] => FILES.filter((f) => f.addedAt <= version && (f.removedAt === null || f.removedAt > version)).map((f) => f.id);
/** Files whose page removed them by a version (they stay in the yard until VACUUM). */
export const removedBy = (version: number): FileId[] => FILES.filter((f) => f.removedAt !== null && f.removedAt <= version).map((f) => f.id);
/** The file a log path names. */
export const idOfPath = (path: string): FileId | undefined => FILES.find((f) => f.path === path)?.id;
/** The file an `add` or `remove` line of a commit names, if that line is one. */
export const fileOfLine = (version: number, line: number | null): FileId | undefined =>
  line === null ? undefined : (Object.entries(COMMITS[version].lineOf).find(([, i]) => i === line)?.[0] as FileId | undefined);

export const LOG_BYTES = COMMITS.reduce((n, c) => n + c.bytes, 0);
export const DATA_BYTES = FILES.reduce((n, f) => n + f.bytes, 0);
export const sumBytes = (ids: readonly FileId[]) => ids.reduce((n, id) => n + file(id).bytes, 0);
export const sumRows = (ids: readonly FileId[]) => ids.reduce((n, id) => n + file(id).rows, 0);

/** The first and last order time in a file, as `D Mon HH:MM` for plates and viewers. */
export function span(id: FileId): string {
  const f = file(id);
  const fmt = (iso: string) => `${Number(iso.slice(8, 10))} Dec ${iso.slice(11, 16)}`;
  return `${fmt(String(f.stats.minValues.order_ts))} to ${fmt(String(f.stats.maxValues.order_ts))}`;
}

/* ── The checkpoint ───────────────────────────────────────────────────────────────────────── */

export interface CheckpointRow {
  kind: string;
  body: Record<string, unknown>;
}

const cp = ARTIFACT_DATA.delta.checkpoint as unknown as { file: string; bytes: number; rows: Array<Record<string, Record<string, unknown>>>; columns: string[] };

export const CHECKPOINT = {
  /** The version the checkpoint summarizes (`delta.checkpointInterval`, 10 by default). */
  version: ARTIFACT_DATA.delta.checkpointInterval as number,
  name: cp.file,
  bytes: cp.bytes,
  rows: cp.rows.map((r): CheckpointRow => ({ kind: Object.keys(r)[0], body: r[Object.keys(r)[0]] })),
  /** `_last_checkpoint`, exactly as written. */
  lastText: ARTIFACT_DATA.delta.lastCheckpoint.trim(),
  /** Its size on disk: the text plus the newline the writer ends it with. */
  lastBytes: ARTIFACT_DATA.delta.lastCheckpoint.length,
  last: JSON.parse(ARTIFACT_DATA.delta.lastCheckpoint) as { version: number; size: number; sizeInBytes: number; numOfAddFiles: number },
};
export const CHECKPOINT_LINES = CHECKPOINT.rows.map((r) => JSON.stringify({ [r.kind]: r.body }));
/** The file a checkpoint row (an `add` or a `remove` tombstone) names. */
export const fileOfCheckpointLine = (line: number | null): FileId | undefined => {
  const row = line === null ? undefined : CHECKPOINT.rows[line];
  return row && (row.kind === "add" || row.kind === "remove") ? idOfPath(String(row.body.path)) : undefined;
};

/** The `_delta_log` folder listing, as written. */
export const LISTING: readonly string[] = ARTIFACT_DATA.delta.listing;

/** Pages a reader opens to read a version: the checkpoint (one file) plus the commits after it, or every commit from v0. */
export const pagesOpened = (version: number, checkpoints: boolean) => (checkpoints && version >= CHECKPOINT.version ? 1 + (version - CHECKPOINT.version) : version + 1);
