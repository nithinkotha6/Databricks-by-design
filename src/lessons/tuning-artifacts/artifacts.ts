import { TUNING_DATA } from "./artifacts.generated";

/*
 * Typed access to the artifacts behind Track 11 (The Tuning Shop): small files and OPTIMIZE (11.01), data skipping (11.02),
 * data layout and liquid clustering (11.03) and data skew (11.04). `artifacts.generated.ts` is written by
 * tools/track11-artifacts/build_ts.py from the output of make_small_files.py, make_skipping.py, make_layout.py and make_skew.py
 * (Delta Lake 4.0.0 on Apache Spark 4.0.1, local mode on a laptop); nothing in it is typed by hand except the DOCUMENTED shapes.
 *
 * Every artifact carries `source`:
 *   "captured"   the engine printed or wrote it in a real run;
 *   "documented" NOT captured: a Databricks-only feature written from vendor docs with placeholder values.
 * and a `provenance` note. Show `provenance` next to the artifact. Wall-clock seconds are from one laptop: use them for ratios
 * between runs of the same script, never as typical durations. Counts (files, tasks, records, bytes) are the engine's own.
 */

export type ArtifactSource = "captured" | "documented";
export type TuningLesson = "11.01" | "11.02" | "11.03" | "11.04";

export interface ArtifactBase {
  readonly id: string;
  readonly title: string;
  readonly lesson: TuningLesson;
  readonly source: ArtifactSource;
  readonly provenance: string;
}

export interface EngineInfo {
  readonly engine: string;
  readonly sparkVersion: string;
  readonly deltaVersion: string;
  readonly note: string;
  /** Intermediate files that were absent when the module was built (nothing captured for them). */
  readonly missing: readonly string[];
}

export type Row = Readonly<Record<string, string | number | boolean | null>>;

/* ── shared Delta log shapes ──────────────────────────────────────────────────────────────────────────────── */

export interface SizeDistribution {
  readonly files: number;
  readonly totalBytes?: number;
  readonly minBytes?: number;
  readonly maxBytes?: number;
  readonly avgBytes?: number;
  readonly medianBytes?: number;
  readonly p10Bytes?: number;
  readonly p90Bytes?: number;
}

export interface LogAdd {
  readonly path: string;
  readonly size: number;
  readonly dataChange: boolean;
  readonly numRecords: number | null;
  readonly clusteringProvider?: string;
  readonly tags?: Readonly<Record<string, string>>;
}

export interface LogRemove {
  readonly path: string;
  readonly size: number | null;
  readonly dataChange: boolean;
}

export interface CommitInfo {
  readonly operation: string;
  readonly operationParameters: Readonly<Record<string, unknown>>;
  /** Strings, as Delta writes them: numRemovedFiles, numAddedFiles, numRemovedBytes, numAddedBytes, filesAdded (a JSON string) ... */
  readonly operationMetrics?: Readonly<Record<string, string>>;
  readonly readVersion?: number;
  readonly isBlindAppend?: boolean;
  readonly engineInfo?: string;
  readonly [other: string]: unknown;
}

/** One commit file of `_delta_log`: commitInfo as written, add/remove counts and the first few of each. */
export interface CommitSummary {
  readonly version: number;
  readonly commitInfo: CommitInfo;
  readonly timestampUtc: string | null;
  readonly addCount: number;
  readonly removeCount: number;
  /** Counts of other actions in the commit (metaData, protocol, domainMetadata ...). */
  readonly otherActions: Readonly<Record<string, number>>;
  readonly sampleAdds: readonly LogAdd[];
  readonly sampleRemoves: readonly LogRemove[];
}

export interface HistoryEntry {
  readonly version: number;
  readonly operation: string;
  readonly operationParameters: Readonly<Record<string, string>>;
  readonly operationMetrics: Readonly<Record<string, string>>;
  readonly isBlindAppend: boolean | null;
}

export interface TimedRead {
  readonly label: string;
  readonly runsSeconds: readonly number[];
  readonly medianSeconds: number;
  readonly jobs: number;
  readonly stages: number;
  /** Tasks of all stages of the query (status tracker). */
  readonly tasks: number;
  readonly result: unknown;
  readonly scanNode?: ScanNode;
}

export interface ScanNode {
  readonly numFiles?: number;
  readonly filesSize?: number;
  readonly numOutputRows?: number;
  readonly numPartitions?: number;
  readonly error?: string;
}

/* ── 11.01 small files ────────────────────────────────────────────────────────────────────────────────────── */

export interface TableState {
  readonly numFiles: number;
  readonly sizeInBytes: number;
  /** Size distribution of the active add actions, replayed from the JSON commits. */
  readonly logAddsActive: SizeDistribution;
  readonly version: number;
}

export interface WriteRun {
  readonly label: string;
  readonly batches: number;
  readonly partitionsPerBatch: number;
  readonly rowsPerBatch: number;
  readonly writeSeconds: number;
  readonly medianBatchSeconds: number;
}

export interface OptimizeRun {
  readonly write: WriteRun;
  readonly before: TableState;
  readonly scanBefore: TimedRead;
  readonly optimizeVersion: number;
  /** The OPTIMIZE commit: commitInfo.operationMetrics plus the remove/add counts (removeCount, addCount). */
  readonly optimizeCommit: CommitSummary;
  readonly after: TableState;
  readonly scanAfter: TimedRead;
  readonly historyTail: readonly HistoryEntry[];
  readonly logBefore: { readonly commitJsonFiles: number; readonly checkpointFiles: number };
  readonly firstCommit: CommitSummary;
  readonly filesOnDiskAfterOptimize: number;
  readonly filesOnDiskAfterVacuum: number;
}

export interface PreventionVariant {
  readonly properties: Readonly<Record<string, string>>;
  readonly supported: boolean;
  readonly error?: string;
  readonly write?: WriteRun;
  readonly state?: TableState;
  /** operation name -> number of commits, e.g. { WRITE: 30, OPTIMIZE: 5 } */
  readonly operationCounts?: Readonly<Record<string, number>>;
  /** The first commits with operation OPTIMIZE (auto compaction shows `auto: true` in operationParameters). */
  readonly autoCompactCommits?: readonly HistoryEntry[];
  readonly detailProperties?: Readonly<Record<string, string>>;
  readonly scan?: TimedRead;
}

export interface SmallFilesMeta {
  readonly sparkVersion: string;
  readonly deltaVersion: string;
  readonly cores: number;
  readonly batches: number;
  readonly partitionsPerBatch: number;
  readonly rowsPerBatch: number;
}

export interface SmallFilesArtifact extends ArtifactBase {
  readonly meta: SmallFilesMeta;
  readonly baseline: OptimizeRun;
  readonly variants: Readonly<Record<"optimizeWrite" | "autoCompact", PreventionVariant>>;
}

export interface PredictiveOptimizationDoc extends ArtifactBase {
  readonly enableSql: string;
  readonly schemaLevelSql: string;
  readonly operations: readonly string[];
  readonly historyTable: string;
  readonly exampleRow: Row;
}

/* ── 11.02 data skipping ──────────────────────────────────────────────────────────────────────────────────── */

export interface FileStats {
  readonly numRecords: number;
  /** Dates and timestamps are ISO strings, numbers are numbers. Only columns with statistics appear. */
  readonly minValues: Readonly<Record<string, string | number>>;
  readonly maxValues: Readonly<Record<string, string | number>>;
  readonly nullCount: Readonly<Record<string, number>>;
  readonly tightBounds?: boolean;
}

export interface StatsSample {
  readonly path: string;
  readonly size: number;
  readonly stats: FileStats;
}

export type SkipQueryKey = "one-day" | "one-week" | "one-customer" | "order-ts-day" | "price";

export interface SkipQuery {
  readonly predicate: string;
  /** Files the Delta scan opened after pruning by statistics (scan node metric `numFiles`). */
  readonly filesRead: number;
  /** Files that hold at least one matching row. A column without statistics is opened in every file but few files may match. */
  readonly filesWithMatchingRows: number;
  readonly totalFiles: number;
  readonly rows: number;
  readonly scan: ScanNode;
}

export interface SkipLayout {
  readonly props?: Readonly<Record<string, string>>;
  readonly numFiles: number;
  /** Columns that have min/max statistics in the log. */
  readonly statsColumns: readonly string[];
  readonly statsSample: readonly StatsSample[];
  readonly queries: Readonly<Partial<Record<SkipQueryKey, SkipQuery>>>;
}

export interface SkippingArtifact extends ArtifactBase {
  readonly meta: { readonly rows: number; readonly files: number; readonly ddl: string; readonly sparkVersion: string; readonly deltaVersion: string };
  readonly layouts: { readonly clustered: SkipLayout; readonly random: SkipLayout };
  /** The scan node of the clustered one-day query from EXPLAIN FORMATTED (trimmed lines). */
  readonly explainClusteredOneDay: string;
  /** No delta.dataSkippingNumIndexedCols set: every column of the six has statistics. */
  readonly defaultCols: { readonly statsColumns: readonly string[]; readonly queries: SkipLayout["queries"] };
  readonly statsColumnsProperty:
    | { readonly supported: true; readonly property: string; readonly statsColumns: readonly string[]; readonly queries: SkipLayout["queries"] }
    | { readonly supported: false; readonly error: string };
  /** Setting the property later does not rewrite old files: stats columns of an old file and of a file written afterwards. */
  readonly alterPropertyLaterWrite: { readonly statsColumnsOfOldFile: readonly string[]; readonly statsColumnsOfNewFile: readonly string[] };
}

/* ── 11.03 layout ─────────────────────────────────────────────────────────────────────────────────────────── */

export type LayoutQueryKey = "date" | "customer" | "both";

export interface LayoutShape {
  readonly numFiles: number;
  readonly sizeInBytes: number;
  readonly sizes: SizeDistribution;
  readonly parquetFilesOnDisk: number;
  /** Directories that hold data files (partition directories). */
  readonly partitionDirectories: number;
  readonly partitionColumns: readonly string[] | null;
  readonly clusteringColumns: readonly (string | readonly string[])[] | null;
}

export interface LayoutQuery {
  readonly predicate: string;
  /** Files the scan opened after partition pruning and data skipping (scan node metric `numFiles`). */
  readonly filesRead: number;
  readonly filesWithMatchingRows: number;
  readonly scanBytes: number | null;
  readonly totalFiles: number;
  readonly rows: number;
  readonly bestSeconds: number;
}

export type LayoutQueries = Readonly<Record<LayoutQueryKey, LayoutQuery>> & { readonly fullScanCountSeconds: number };

export interface AfterAppend {
  readonly seconds: number;
  readonly appendedRows: number;
  readonly commit: CommitSummary;
  readonly shape: LayoutShape;
}

export interface LayoutResult {
  readonly title: string;
  readonly supported?: boolean;
  readonly error?: string;
  readonly writeSeconds?: number;
  readonly optimizeSeconds?: number;
  /** The OPTIMIZE commit (liquid and Z-ORDER layouts). */
  readonly optimizeCommit?: CommitSummary;
  readonly shapeBeforeOptimize?: LayoutShape;
  readonly shape: LayoutShape;
  readonly queries: LayoutQueries;
  /** 100,000 rows appended, OPTIMIZE run again: how much was rewritten. */
  readonly afterAppendOptimize?: AfterAppend;
}

export type LayoutKey = "unpartitioned" | "partitionedByDate" | "partitionedByCustomer" | "zorder" | "liquid";

export interface ChangeKeysStep {
  readonly seconds: number;
  readonly commit: CommitSummary;
  readonly shape: LayoutShape;
  readonly queries: LayoutQueries;
}

export interface LiquidChangeKeys {
  readonly title: string;
  /** The ALTER TABLE ... CLUSTER BY commit (a metadata-only commit: no add or remove). */
  readonly alterCommit: CommitSummary;
  readonly queriesAfterAlterBeforeOptimize: LayoutQueries;
  readonly afterOptimize: ChangeKeysStep;
  readonly afterOptimizeFull: ({ readonly supported: true } & ChangeKeysStep) | { readonly supported: false; readonly error: string } | null;
  readonly detail: Readonly<Record<string, unknown>>;
}

export interface LayoutArtifact extends ArtifactBase {
  readonly meta: {
    readonly rows: number;
    readonly days: number;
    readonly customers: number;
    readonly queries: Readonly<Record<LayoutQueryKey, string>>;
    readonly targetFiles: number;
    readonly optimizeMaxFileSizeBytes: number;
    readonly sparkVersion: string;
    readonly deltaVersion: string;
  };
  readonly layouts: Readonly<Record<LayoutKey, LayoutResult>> & { readonly liquidChangeKeys?: LiquidChangeKeys };
  readonly clusterByAuto: { readonly supported: boolean; readonly error?: string };
}

export interface ClusterByAutoDoc extends ArtifactBase {
  readonly createSql: string;
  readonly alterSql: string;
  readonly note: string;
}

/* ── 11.04 skew ───────────────────────────────────────────────────────────────────────────────────────────── */

export type SkewStrategyKey = "baseline" | "inner-join" | "aqe-skew-join" | "salting" | "broadcast" | "filter-null" | "filter-null-aqe" | "isolate-hot-key";

export interface SkewTask {
  readonly index: number;
  readonly durationMs: number;
  readonly runMs: number;
  /** Records read from the shuffle (or from the file scan when the stage has no shuffle read). */
  readonly recordsRead: number;
  readonly shuffleReadBytes: number;
  readonly inputBytes: number;
  readonly memorySpilledBytes: number;
  readonly diskSpilledBytes: number;
}

export interface StageLine {
  readonly stageId: number;
  readonly tasks: number;
  readonly shuffleReadBytes: number;
  readonly inputBytes: number;
  readonly durationMs: number | null;
}

export interface HistogramBucket {
  readonly fromMs: number;
  readonly toMs: number;
  readonly tasks: number;
}

export interface SkewStrategy {
  readonly key: SkewStrategyKey;
  readonly title: string;
  readonly how: string;
  readonly confs: Readonly<Record<string, string>>;
  /** Wall time of the whole job, two runs (the second one is the one the stage numbers come from). */
  readonly wallSecondsRuns: readonly number[];
  readonly result: Row;
  readonly stageId: number;
  readonly stageName: string;
  readonly numTasks: number;
  readonly stageDurationMs: number;
  readonly maxTaskMs: number;
  readonly medianTaskMs: number;
  readonly maxOverMedianMs: number;
  readonly maxRecords: number;
  readonly medianRecords: number;
  readonly maxOverMedianRecords: number;
  readonly maxShuffleReadBytes: number;
  readonly medianShuffleReadBytes: number;
  readonly tasksThatSpilled: number;
  readonly memorySpilledBytes: number;
  readonly diskSpilledBytes: number;
  /** Quantile ("0.0", "0.25", "0.5", "0.75", "0.9", "0.95", "1.0") -> task duration in ms, from /taskSummary. */
  readonly durationQuantilesMs: Readonly<Record<string, number>>;
  readonly recordsReadQuantiles: Readonly<Record<string, number>>;
  /** All tasks when 16 or fewer, otherwise the slowest 8, 4 from the middle and the 4 fastest; slowest first. */
  readonly tasks: readonly SkewTask[];
  readonly tasksTotal: number;
  readonly histogram: readonly HistogramBucket[];
  readonly allStages: readonly StageLine[];
  readonly planLines: readonly string[];
}

export interface SkewArtifact extends ArtifactBase {
  readonly meta: {
    readonly rows: number;
    readonly customers: number;
    readonly hotCustomer: number;
    readonly shufflePartitions: number;
    readonly cores: number;
    readonly driverMemory: string;
    readonly salts: number;
    readonly measuredShare: { readonly rows: number; readonly nullKeyRows: number; readonly hotKeyRows: number; readonly nullShare: number; readonly hotShare: number };
    readonly sparkVersion: string;
  };
  readonly strategies: Readonly<Partial<Record<SkewStrategyKey, SkewStrategy>>>;
}

/* ── accessors ────────────────────────────────────────────────────────────────────────────────────────────── */

interface TuningData {
  readonly ENGINE: EngineInfo;
  readonly DOCUMENTED: { readonly predictiveOptimization: PredictiveOptimizationDoc; readonly clusterByAuto: ClusterByAutoDoc };
  readonly SMALL_FILES: SmallFilesArtifact | null;
  readonly SKIPPING: SkippingArtifact | null;
  readonly LAYOUT: LayoutArtifact | null;
  readonly SKEW: SkewArtifact | null;
}

const DATA = TUNING_DATA as unknown as TuningData;

function need<T>(value: T | null, what: string): T {
  if (value === null) throw new Error(`tuning-artifacts: ${what} was not captured (see engine().missing); run tools/track11-artifacts.`);
  return value;
}

export function engine(): EngineInfo {
  return DATA.ENGINE;
}

/** Documented (NOT captured) Databricks-only shapes: predictive optimization and CLUSTER BY AUTO. */
export function documented(): TuningData["DOCUMENTED"] {
  return DATA.DOCUMENTED;
}

export function smallFiles(): SmallFilesArtifact {
  return need(DATA.SMALL_FILES, "small_files.json (11.01)");
}

export function skipping(): SkippingArtifact {
  return need(DATA.SKIPPING, "skipping.json (11.02)");
}

export function layout(): LayoutArtifact {
  return need(DATA.LAYOUT, "layout.json (11.03)");
}

export function skew(): SkewArtifact {
  return need(DATA.SKEW, "skew.json (11.04)");
}

/** Numbers of an OPTIMIZE (or auto compaction) commit, parsed from operationMetrics and the add/remove counts of the commit file. */
export interface OptimizeNumbers {
  readonly numRemovedFiles: number;
  readonly numAddedFiles: number;
  readonly numRemovedBytes: number;
  readonly numAddedBytes: number;
  /** `remove` and `add` actions found in the commit file (can differ from the metrics when the commit is trimmed). */
  readonly removeActions: number;
  readonly addActions: number;
  /** Parsed `filesAdded` / `filesRemoved` JSON strings (min, max, avg, totalFiles, totalSize), when present. */
  readonly filesAdded: Readonly<Record<string, number>> | null;
  readonly filesRemoved: Readonly<Record<string, number>> | null;
  readonly metrics: Readonly<Record<string, string>>;
}

function parseJsonMetric(s: string | undefined): Readonly<Record<string, number>> | null {
  if (s === undefined) return null;
  try {
    return JSON.parse(s) as Record<string, number>;
  } catch {
    return null;
  }
}

export function optimizeNumbers(commit: CommitSummary): OptimizeNumbers {
  const m = commit.commitInfo.operationMetrics ?? {};
  const n = (k: string): number => Number(m[k] ?? 0);
  return {
    numRemovedFiles: n("numRemovedFiles"),
    numAddedFiles: n("numAddedFiles"),
    numRemovedBytes: n("numRemovedBytes"),
    numAddedBytes: n("numAddedBytes"),
    removeActions: commit.removeCount,
    addActions: commit.addCount,
    filesAdded: parseJsonMetric(m.filesAdded),
    filesRemoved: parseJsonMetric(m.filesRemoved),
    metrics: m,
  };
}

/** Files skipped = total - read. */
export function filesSkipped(q: { readonly filesRead: number; readonly totalFiles: number }): number {
  return q.totalFiles - q.filesRead;
}

/** Fraction of files read (0..1). */
export function readFraction(q: { readonly filesRead: number; readonly totalFiles: number }): number {
  return q.totalFiles === 0 ? 0 : q.filesRead / q.totalFiles;
}

/**
 * The pruning rule of data skipping, for a simulation: a file can be skipped for `column BETWEEN lo AND hi` when its [min, max] does not
 * overlap [lo, hi]. A column with no statistics in the file can never be skipped. Dates compare as ISO strings; a file with all-null
 * values for the column (min and max absent) is skipped by a range predicate.
 */
export function canSkipFile(stats: FileStats, column: string, lo: string | number, hi: string | number): boolean {
  if (!(column in stats.minValues) && !(column in stats.maxValues)) {
    return stats.nullCount[column] === stats.numRecords && column in stats.nullCount;
  }
  const min = stats.minValues[column];
  const max = stats.maxValues[column];
  if (min === undefined || max === undefined) return false;
  return max < lo || min > hi;
}

/** A layout of 11.03 by key; throws when the engine could not run it (see `supported`). */
export function layoutResult(key: LayoutKey): LayoutResult {
  const l = layout().layouts[key];
  if (l.supported === false) throw new Error(`tuning-artifacts: layout "${key}" is not supported by this engine: ${l.error ?? ""}`);
  return l;
}

/** Files read for one query of the 11.03 query mix, per layout. */
export function layoutFilesRead(key: LayoutKey, query: LayoutQueryKey): number {
  return layoutResult(key).queries[query].filesRead;
}

/** Strategies of 11.04 in teaching order (the ones present in the capture). */
export const SKEW_ORDER: readonly SkewStrategyKey[] = ["baseline", "inner-join", "aqe-skew-join", "salting", "broadcast", "filter-null", "filter-null-aqe", "isolate-hot-key"];

export function skewStrategy(key: SkewStrategyKey): SkewStrategy {
  const s = skew().strategies[key];
  if (!s) throw new Error(`tuning-artifacts: skew strategy "${key}" was not captured`);
  return s;
}

export function skewStrategies(): readonly SkewStrategy[] {
  const all = skew().strategies;
  return SKEW_ORDER.flatMap((k) => (all[k] ? [all[k] as SkewStrategy] : []));
}

/** Stage duration of a strategy relative to the baseline (1 = same, 0.5 = twice as fast). Laptop timings: use as a ratio only. */
export function stageDurationVsBaseline(key: SkewStrategyKey): number {
  return skewStrategy(key).stageDurationMs / skewStrategy("baseline").stageDurationMs;
}
