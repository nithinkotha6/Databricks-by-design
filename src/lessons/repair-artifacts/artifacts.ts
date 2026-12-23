import { REPAIR_DATA } from "./artifacts.generated";

/*
 * Typed access to the artifacts behind Track 14 (The Repair Bay): the Spark UI replica data (14.01), memory failures and spill (14.03)
 * and error signatures (14.04). `artifacts.generated.ts` is written by tools/track14-artifacts/build_ts.py from the output of
 * make_ui.py, make_memory.py and make_errors.py (Delta Lake 4.0.0 on Apache Spark 4.0.1, local mode on a laptop); nothing in it is typed by hand.
 *
 * Every artifact carries `source`:
 *   "captured"   the engine printed or wrote it in a real run;
 *   "documented" NOT captured: written from vendor docs (none in this module: PERMISSION_DENIED is Databricks-only and was left out).
 * and a `provenance` note. Show `provenance` next to the artifact. This is LOCAL mode on one laptop: driver and executor are one JVM, and the
 * Databricks driver/executor logs and Spark UI show more. Seconds are from that laptop: use ratios, never durations. Counts and bytes are the engine's own.
 */

export type ArtifactSource = "captured" | "documented";
export type RepairLesson = "14.01" | "14.03" | "14.04";

export interface ArtifactBase {
  readonly id: string;
  readonly title: string;
  readonly lesson: RepairLesson;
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

interface Versions {
  readonly sparkVersion: string;
  readonly deltaVersion: string;
}

/** An error as the engine raised it: classes, the error condition when Spark/Delta set one, the message (stack noise removed) and the cause chain. */
export interface ErrorSignature {
  /** Python class seen by the PySpark caller, for example pyspark.errors.exceptions.captured.AnalysisException. */
  readonly pythonClass: string;
  /** The JVM class (io.delta.exceptions.ConcurrentAppendException ...), when the engine exposed it. */
  readonly javaClass: string | null;
  /** Error condition such as DELTA_FAILED_TO_MERGE_FIELDS; Delta 4.0.0 reports some conditions as _LEGACY_ERROR_TEMP_DELTA_nnnn. */
  readonly errorClass: string | null;
  readonly message: string;
  readonly causes?: readonly string[];
}

/* ── 14.04 write conflicts ────────────────────────────────────────────────────────────────────────────────── */

export interface WriterResult {
  readonly ok: boolean;
  readonly seconds: number;
  readonly error?: ErrorSignature;
}

export interface ConflictHistoryEntry {
  readonly version: number;
  readonly operation: string;
  readonly isBlindAppend: boolean | null;
  readonly predicate: string | null;
  readonly numOutputRows: string | null;
  readonly numTargetRowsInserted: string | null;
  readonly numTargetRowsUpdated: string | null;
}

export type ConflictKey =
  | "mergeVsBlindAppend"
  | "mergeVsBackfillMerge"
  | "mergeVsUpdate"
  | "disjointPartitions"
  | "disjointNotPinned"
  | "retry";

export interface ConflictScenario {
  readonly key: ConflictKey;
  readonly title: string;
  /** Table version both writers read first. */
  readonly startVersion: number;
  /** Starts first, reads version `startVersion`, and commits last (the loser when there is a conflict). */
  readonly slowWriter: WriterResult;
  /** Starts second and commits first. */
  readonly fastWriter: WriterResult;
  readonly tableProperties: Readonly<Record<string, string>>;
  /** The SQL that ran, verbatim (paths replaced by estate names). */
  readonly slowWriterCode: string;
  readonly fastWriterCode: string;
  readonly expectation: string;
  readonly history: readonly ConflictHistoryEntry[];
  /** Present on `retry`: the loser re-run without the artificial sleep. */
  readonly retry?: { readonly ok: boolean; readonly seconds: number; readonly error: ErrorSignature | null; readonly code: string };
}

export interface ConcurrencyArtifact extends ArtifactBase {
  readonly meta: Versions & { readonly rows: number; readonly partitionedBy: string; readonly raceNote: string };
  /**
   * Every scenario ran under delta.isolationLevel = Serializable, the only level open-source Delta Lake 4.0.0 accepts. WriteSerializable
   * (the Databricks default, under which a blind append does not conflict with a MERGE) could not be captured: this is the real error from trying to set it.
   */
  readonly writeSerializableRejected: { readonly ok: boolean; readonly code: string; readonly error?: ErrorSignature };
  readonly scenarios: Readonly<Record<ConflictKey, ConflictScenario>>;
}

/* ── 14.04 schema mismatch ────────────────────────────────────────────────────────────────────────────────── */

export type SchemaCaseKey =
  | "appendNewColumn"
  | "appendNewColumnMergeSchema"
  | "appendMissingColumn"
  | "appendTypeChange"
  | "appendTypeChangeMergeSchema"
  | "appendTypeChangeCastFix"
  | "appendTypeChangeOverwriteSchema"
  | "mergeNewColumnNoAutoMerge"
  | "mergeNewColumnAutoMerge";

export interface SchemaCase {
  readonly key: SchemaCaseKey;
  readonly title: string;
  readonly code: string;
  readonly ok: boolean;
  readonly seconds: number;
  readonly error?: ErrorSignature;
  /** "name type" for every column after the attempt. */
  readonly tableColumnsAfter: readonly string[];
  readonly rowCountAfter: number;
  readonly expectation: string;
  /** appendNewColumnMergeSchema: rows written before the column existed read NULL. */
  readonly nullChannelRowsAfter?: number;
  readonly historyOperations?: readonly string[];
}

export interface SchemaArtifact extends ArtifactBase {
  readonly meta: Versions & { readonly note: string };
  readonly tableDdl: string;
  readonly tableColumnsBefore: readonly string[];
  readonly cases: Readonly<Record<SchemaCaseKey, SchemaCase>>;
}

/* ── 14.04 stream whose source was rewritten ──────────────────────────────────────────────────────────────── */

export interface StreamRun {
  readonly ok: boolean;
  readonly seconds: number;
  readonly error?: ErrorSignature;
  readonly numInputRows?: number;
  readonly sinkRowsBefore?: number;
  readonly sinkRowsAfter?: number;
  readonly sourceRows?: number;
  readonly duplicateOrderIdRows?: number;
  /** skipChangeCommits only: sink rows whose price still differs from the corrected source. */
  readonly sinkRowsStillHoldingOldPrice?: number;
  readonly code?: string;
  readonly note?: string;
}

export type StreamChangeKind = "update" | "delete" | "overwrite";

export interface StreamCase {
  readonly key: StreamChangeKind;
  readonly title: string;
  readonly changeCode: string;
  readonly sourceRowsAfterChange: number;
  readonly sourceHistory: readonly { readonly version: number; readonly operation: string }[];
  readonly steps: {
    readonly firstRun: StreamRun;
    readonly afterAppend: StreamRun;
    /** The failing restart with the same checkpoint. */
    readonly afterChange: StreamRun;
    readonly skipChangeCommits: StreamRun;
    readonly skipThenAppend: StreamRun;
    /** A new checkpoint on the same sink: the whole current source is read as the initial snapshot and appended again. */
    readonly freshCheckpointSameSink: StreamRun;
    /** A new checkpoint AND an empty sink: a full refresh. */
    readonly freshCheckpointNewSink: StreamRun;
  };
}

export interface StreamArtifact extends ArtifactBase {
  readonly meta: Versions & { readonly note: string };
  readonly cases: Readonly<Record<StreamChangeKind, StreamCase>>;
}

/* ── 14.01 Spark UI replica ───────────────────────────────────────────────────────────────────────────────── */

export interface JobRow {
  readonly jobId: number;
  readonly name: string;
  readonly description: string;
  readonly status: string;
  readonly durationMs: number | null;
  readonly stageIds: readonly number[];
  readonly numTasks: number;
  readonly numCompletedTasks: number;
  readonly numSkippedTasks: number;
  readonly numSkippedStages: number;
}

export interface StageRow {
  readonly stageId: number;
  readonly attemptId: number;
  readonly name: string;
  /** COMPLETE, SKIPPED, FAILED ... as the REST API reports it. */
  readonly status: string;
  readonly numTasks: number;
  readonly durationMs: number | null;
  readonly executorRunTimeMs: number;
  readonly jvmGcTimeMs: number;
  readonly inputBytes: number;
  readonly inputRecords: number;
  readonly outputBytes: number;
  readonly outputRecords: number;
  readonly shuffleReadBytes: number;
  readonly shuffleReadRecords: number;
  readonly shuffleWriteBytes: number;
  readonly shuffleWriteRecords: number;
  readonly memoryBytesSpilled: number;
  readonly diskBytesSpilled: number;
  readonly failureReason: string | null;
}

export interface TaskRow {
  readonly taskId: number;
  readonly index: number;
  readonly attempt: number;
  readonly status: string;
  readonly durationMs: number;
  readonly schedulerDelayMs: number | null;
  readonly gcMs: number;
  readonly runMs: number;
  readonly peakExecutionMemoryBytes: number;
  readonly inputBytes: number;
  readonly inputRecords: number;
  readonly shuffleReadBytes: number;
  readonly shuffleReadRecords: number;
  readonly shuffleWriteBytes: number;
  readonly shuffleWriteRecords: number;
  readonly memoryBytesSpilled: number;
  readonly diskBytesSpilled: number;
  readonly errorMessage: string | null;
}

/** Quantile ("0.0", "0.25", "0.5", "0.75", "0.95", "1.0") -> value, from /taskSummary. */
export type Quantiles = Readonly<Record<string, number>>;

export interface TaskSummary {
  readonly quantiles: readonly string[];
  readonly durationMs: Quantiles;
  readonly executorRunTimeMs: Quantiles;
  readonly gcTimeMs: Quantiles;
  readonly schedulerDelayMs: Quantiles;
  readonly peakExecutionMemoryBytes: Quantiles;
  readonly memoryBytesSpilled: Quantiles;
  readonly diskBytesSpilled: Quantiles;
  readonly inputBytes: Quantiles;
  readonly inputRecords: Quantiles;
  readonly shuffleReadBytes: Quantiles;
  readonly shuffleReadRecords: Quantiles;
  readonly shuffleFetchWaitMs: Quantiles;
  readonly shuffleWriteBytes: Quantiles;
  readonly shuffleWriteRecords: Quantiles;
}

export interface StageDetail extends StageRow {
  readonly taskSummary: TaskSummary | null;
  readonly tasksTotal: number;
  readonly tasksSpilled: number;
  readonly tasksFailed: number;
  readonly memoryBytesSpilledTotal: number;
  readonly diskBytesSpilledTotal: number;
  /** A sample of the stage's tasks, slowest first (all of them when there are few). */
  readonly tasks: readonly TaskRow[];
}

export interface ExecutorRow {
  readonly id: string;
  readonly totalCores: number | null;
  readonly maxMemory: number | null;
  readonly memoryUsed: number | null;
  readonly totalGCTimeMs: number | null;
  readonly totalDurationMs: number | null;
  readonly totalInputBytes: number | null;
  readonly totalShuffleRead: number | null;
  readonly totalShuffleWrite: number | null;
  readonly completedTasks: number | null;
  readonly failedTasks: number | null;
  /** JVMHeapMemory, OnHeapExecutionMemory, OnHeapStorageMemory, OnHeapUnifiedMemory, MinorGCTime, MajorGCTime, TotalGCTime ... (bytes / ms). */
  readonly peakMemoryMetrics: Readonly<Record<string, number>>;
}

export interface SqlNode {
  readonly nodeId: number;
  readonly nodeName: string;
  readonly wholeStageCodegenId: number | null;
  /** Per-operator metrics as strings, as the SQL tab shows them ("1,000,000", "total (min, med, max)\n5 ms (...)"). */
  readonly metrics: readonly { readonly name: string; readonly value: string }[];
}

export interface SqlEdge {
  readonly fromId: number;
  readonly toId: number;
}

export interface SqlExecution {
  readonly id: number;
  readonly status: string;
  readonly description: string;
  readonly durationMs: number | null;
  readonly successJobIds: readonly number[] | null;
  readonly nodes: readonly SqlNode[];
  readonly edges: readonly SqlEdge[];
  /** The physical plan text (EXPLAIN-style). */
  readonly planDescription: string | null;
}

export interface UiArtifact extends ArtifactBase {
  readonly meta: Versions & {
    readonly rows: number;
    readonly customers: number;
    readonly shufflePartitions: number;
    readonly cores: number;
    readonly driverMemory: string;
    readonly aqeEnabled: string;
    readonly applicationName: string;
    readonly querySeconds: number;
    readonly resultRows: number;
    readonly executionId: number;
  };
  readonly querySql: string;
  readonly resultSample: readonly Readonly<Record<string, string | number | null>>[];
  readonly jobs: readonly JobRow[];
  readonly stages: readonly StageRow[];
  readonly stageDetails: readonly StageDetail[];
  readonly executors: readonly ExecutorRow[];
  readonly sql: SqlExecution;
}

export interface UiAqeArtifact extends ArtifactBase {
  readonly meta: UiArtifact["meta"];
  readonly jobs: readonly JobRow[];
  readonly stages: readonly StageRow[];
  readonly nodes: readonly { readonly nodeId: number; readonly nodeName: string }[];
}

/* ── 14.03 memory ─────────────────────────────────────────────────────────────────────────────────────────── */

export interface Attempt<T = unknown> {
  readonly ok: boolean;
  readonly seconds: number;
  readonly result?: T;
  readonly error?: ErrorSignature;
  readonly code?: string;
}

export interface FailedStage {
  readonly stageId?: number;
  readonly name?: string;
  readonly failureReason?: string | null;
  readonly tasksFailed?: number;
  readonly tasks?: readonly TaskRow[];
  readonly error?: string;
}

export interface MemoryMeta extends Versions {
  /** Effective settings of the run: spark.driver.memory, spark.memory.fraction ... as the session reported them. */
  readonly settings?: Readonly<Record<string, string>>;
  readonly heapMaxMb?: number;
  readonly rows?: number;
  readonly partitions?: number;
}

export interface ExecutorOomRun {
  readonly meta: MemoryMeta;
  readonly oversizedPartition: Attempt & { readonly failedStages: readonly FailedStage[] };
  /** Whether the JVM (driver = executor in local mode) still answered a trivial query after the OOM. */
  readonly jvmAliveAfterFailure?: boolean;
  /** The same rows and heap over 5,000 groups instead of one: succeeds. Absent when that run was not captured. */
  readonly spreadOverManyKeys?: Attempt;
  readonly executors: readonly (ExecutorRow | { readonly error: string })[];
}

export interface MaxResultSizeRun {
  readonly meta: MemoryMeta;
  readonly collectAll: Attempt;
  readonly limit: Attempt;
  readonly aggregateFirst: Attempt;
}

export interface ToPandasRun {
  readonly meta: MemoryMeta;
  readonly toPandasAll: Attempt;
  readonly jvmAliveAfterFailure?: boolean;
  /** The JVM's own stderr lines about the failure (the OOM is only visible there: Python sees a lost connection). */
  readonly jvmStderr?: readonly string[];
  readonly toPandasLimit?: Attempt;
  readonly toLocalIterator?: Attempt;
}

export interface BroadcastOomRun {
  readonly meta: MemoryMeta;
  readonly forcedBroadcastBigSide: Attempt;
}

export interface BroadcastTimeoutRun {
  readonly meta: MemoryMeta;
  readonly forcedBroadcastTimeout: Attempt;
}

export interface JoinPlan {
  readonly sql: string;
  readonly joinLines: readonly string[];
  readonly strategy: "BroadcastHashJoin" | "SortMergeJoin" | "other";
  readonly note: string;
}

export interface BroadcastRefusedRun {
  readonly meta: MemoryMeta;
  readonly plans: Readonly<Record<"underThreshold" | "thresholdOff" | "hintOverridesThresholdOff" | "hintOnPreservedSideIgnored" | "overThreshold", JoinPlan>>;
}

export interface OperatorMetric {
  readonly nodeName: string;
  readonly metrics: readonly { readonly name: string; readonly value: string }[];
}

export type SpillRunKey = "ample" | "spilling" | "moreTasks";

export interface SpillRun {
  readonly key: SpillRunKey;
  readonly label: string;
  /** spark.driver.memory, spark.memory.fraction, spark.memory.storageFraction, spark.sql.shuffle.partitions ... */
  readonly settings: Readonly<Record<string, string>>;
  readonly heapMaxMb: number;
  readonly shufflePartitions: number;
  readonly cores: number;
  readonly code: string;
  readonly run: Attempt;
  /** Completed stages with more than one task (and failed ones): task summary and a task sample each. */
  readonly stages: readonly StageDetail[];
  readonly spill: { readonly tasksSpilled: number; readonly memoryBytesSpilled: number; readonly diskBytesSpilled: number };
  readonly operatorMetrics: readonly OperatorMetric[];
  readonly executors: readonly ExecutorRow[];
}

export interface MemoryArtifact extends ArtifactBase {
  readonly executorOom: ExecutorOomRun | null;
  readonly maxResultSize: MaxResultSizeRun | null;
  readonly toPandas: ToPandasRun | null;
  readonly broadcastOom: BroadcastOomRun | null;
  readonly broadcastTimeout: BroadcastTimeoutRun | null;
  readonly broadcastRefused: BroadcastRefusedRun | null;
  readonly spill: { readonly runs: Readonly<Partial<Record<SpillRunKey, SpillRun>>> };
}

/* ── accessors ────────────────────────────────────────────────────────────────────────────────────────────── */

interface RepairData {
  readonly ENGINE: EngineInfo;
  readonly CONCURRENCY: ConcurrencyArtifact | null;
  readonly SCHEMA: SchemaArtifact | null;
  readonly STREAM: StreamArtifact | null;
  readonly UI: UiArtifact | null;
  readonly UI_AQE: UiAqeArtifact | null;
  readonly MEMORY: MemoryArtifact | null;
}

const DATA = REPAIR_DATA as unknown as RepairData;

function need<T>(value: T | null, what: string): T {
  if (value === null) throw new Error(`repair-artifacts: ${what} was not captured (see engine().missing); run tools/track14-artifacts.`);
  return value;
}

export function engine(): EngineInfo {
  return DATA.ENGINE;
}

/** 14.04: two writers on one table, the isolation levels, disjoint partitions and the retry. */
export function concurrency(): ConcurrencyArtifact {
  return need(DATA.CONCURRENCY, "errors_conc.json (14.04)");
}

/** 14.04: a source gains a column or changes a type, mergeSchema, autoMerge. */
export function schemaMismatch(): SchemaArtifact {
  return need(DATA.SCHEMA, "errors_schema.json (14.04)");
}

/** 14.04: a stream whose Delta source was UPDATEd, DELETEd or overwritten, and the fixes. */
export function streamSource(): StreamArtifact {
  return need(DATA.STREAM, "errors_stream.json (14.04)");
}

/** 14.01: one query's jobs, stages, task summaries, executors and SQL plan metrics (AQE off). */
export function sparkUi(): UiArtifact {
  return need(DATA.UI, "ui.json (14.01)");
}

/** 14.01: the same query with AQE on: more jobs, skipped stages. Jobs, stages and node names only. */
export function sparkUiAqe(): UiAqeArtifact {
  return need(DATA.UI_AQE, "ui_aqe.json (14.01)");
}

/** 14.03: memory failures and spill. Each part is null when its script did not run (see engine().missing). */
export function memory(): MemoryArtifact {
  return need(DATA.MEMORY, "mem_*.json (14.03)");
}

export function conflict(key: ConflictKey): ConflictScenario {
  return concurrency().scenarios[key];
}

/** True when the scenario ended in a conflict: the slow writer lost. */
export function hasConflict(s: ConflictScenario): boolean {
  return !s.slowWriter.ok || !s.fastWriter.ok;
}

export function schemaCase(key: SchemaCaseKey): SchemaCase {
  return schemaMismatch().cases[key];
}

export function streamCase(kind: StreamChangeKind): StreamCase {
  return streamSource().cases[kind];
}

export function spillRun(key: SpillRunKey): SpillRun {
  const r = memory().spill.runs[key];
  if (!r) throw new Error(`repair-artifacts: spill run "${key}" was not captured (see engine().missing).`);
  return r;
}

/** The stage with the most memory spilled in a run (the one a learner should find), or null when nothing spilled. */
export function mostSpilledStage(run: SpillRun): StageDetail | null {
  const spilled = run.stages.filter((s) => s.memoryBytesSpilledTotal > 0 || s.diskBytesSpilledTotal > 0);
  if (spilled.length === 0) return null;
  return spilled.reduce((a, b) => (b.memoryBytesSpilledTotal > a.memoryBytesSpilledTotal ? b : a));
}

/** Mission helpers for the control-room replica: the slowest stage (by wall time) among stages that ran. */
export function slowestStage(stages: readonly StageRow[]): StageRow {
  const ran = stages.filter((s) => s.durationMs !== null);
  if (ran.length === 0) throw new Error("repair-artifacts: no stage ran");
  return ran.reduce((a, b) => ((b.durationMs ?? 0) > (a.durationMs ?? 0) ? b : a));
}

/** The stage with the largest shuffle read. */
export function largestShuffleReadStage(stages: readonly StageRow[]): StageRow {
  return stages.reduce((a, b) => (b.shuffleReadBytes > a.shuffleReadBytes ? b : a));
}

/** The SQL operator with the largest value of a time-like metric, by the first number in its "total (min, med, max)" text. Null when no node has it. */
export function operatorWithMost(nodes: readonly SqlNode[], metricName: string): SqlNode | null {
  let best: { node: SqlNode; v: number } | null = null;
  for (const node of nodes) {
    const m = node.metrics.find((x) => x.name === metricName);
    if (!m) continue;
    const v = parseMetric(m.value);
    if (v !== null && (best === null || v > best.v)) best = { node, v };
  }
  return best ? best.node : null;
}

/** First number of a metric string: "1,000,000" -> 1000000, "total (min, med, max (stageId: taskId))\n2.6 s (...)" -> 2600. Units ms/s/m/KiB/MiB/GiB are normalised. */
export function parseMetric(value: string): number | null {
  const lines = value.split("\n");
  const text = lines.length > 1 ? (lines[1] ?? "") : (lines[0] ?? "");
  const m = /^\s*([\d,]*\.?\d+)\s*(ms|s|m|h|B|KiB|MiB|GiB|TiB)?/.exec(text);
  if (!m) return null;
  const n = Number((m[1] ?? "").replace(/,/g, ""));
  if (Number.isNaN(n)) return null;
  const mult: Record<string, number> = { ms: 1, s: 1000, m: 60000, h: 3600000, B: 1, KiB: 1024, MiB: 1048576, GiB: 1073741824, TiB: 1099511627776 };
  return n * (mult[m[2] ?? ""] ?? 1);
}

/** Bytes as the UI prints them. */
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const units = ["KiB", "MiB", "GiB", "TiB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(1)} ${units[i]}`;
}
