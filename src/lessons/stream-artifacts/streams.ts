import { STREAM_DATA } from "./streams.generated";

/*
 * Typed access to the real Apache Spark Structured Streaming artifacts behind Track 06 (06.01 streaming model,
 * 06.02 checkpoints and exactly-once, 06.03 state and watermarks).
 *
 * `streams.generated.ts` is written by tools/track06-artifacts/make_streams.py from real Spark runs (local mode,
 * Windows laptop, JSON files dropped one by one into a folder). This module only reads it: nothing here is invented.
 *
 * Every artifact carries `source`:
 *   "captured"   the engine produced it in the run (progress JSON, checkpoint files, replays, state metrics);
 *   "documented" NOT captured, written from the Delta protocol / Delta sink behaviour (only `delta-txn`).
 * and a `provenance` note saying exactly what was run. `PROVENANCE` collects them; show it next to any artifact.
 *
 * Progress reports come twice: `summary` (the fields the lessons name, typed) and `raw` (the engine's compact JSON text,
 * exactly as StreamingQuery.recentProgress prints it). `parseProgress(raw)` and `prettyProgress(raw)` turn raw into
 * the full object or the indented text. Times are UTC. Offsets are JSON text, e.g. {"logOffset":3}.
 * Paths show the local scratch folder as file:/strm.
 *
 * Not in this generation (the runs did not finish in time on the slow Windows file system; ENGINE.skipped lists them):
 * the checkpoint folder tree (types CheckpointLayoutArtifact etc. and the helpers are ready), the deleted-checkpoint
 * runs and the shared-checkpoint runs. Re-run make_streams.py to capture them; then add their ids to ArtifactMap.
 *
 * What differs on Databricks: the engine is Databricks Runtime, the sink is usually Delta (see `delta-txn`) and the
 * state store may be RocksDB; metric names are the same but numbers (and memoryUsedBytes) will not match.
 */

export type ArtifactSource = "captured" | "documented";
export type StreamLesson = "06.01" | "06.02" | "06.03";

export interface ArtifactBase {
  readonly id: string;
  readonly title: string;
  readonly lesson: StreamLesson;
  readonly source: ArtifactSource;
  /** What was run (or, for documented artifacts, what was NOT run and where the shape comes from). */
  readonly provenance: string;
}

export interface ErrorInfo {
  readonly type: string;
  readonly message: string;
}

/* â”€â”€ Progress reports (StreamingQuery.recentProgress) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

export interface SourceProgress {
  readonly description: string;
  /** Offset JSON text, null before the first batch. */
  readonly startOffset: string | null;
  readonly endOffset: string | null;
  readonly latestOffset: string | null;
  readonly numInputRows: number;
  readonly inputRowsPerSecond: number;
  readonly processedRowsPerSecond: number;
}

export interface StateOperatorProgress {
  readonly operatorName: string | null;
  readonly numRowsTotal: number | null;
  readonly numRowsUpdated: number | null;
  readonly numRowsRemoved: number | null;
  readonly numRowsDroppedByWatermark: number | null;
  readonly memoryUsedBytes: number | null;
  readonly numShufflePartitions: number | null;
  readonly numStateStoreInstances: number | null;
}

export interface EventTimeProgress {
  /** min, avg and max are absent in an empty batch (only the watermark is reported). */
  readonly min?: string;
  readonly avg?: string;
  readonly max?: string;
  /** The watermark of this micro-batch. */
  readonly watermark: string;
}

export interface ProgressSummary {
  readonly batchId: number;
  readonly timestamp: string;
  readonly numInputRows: number;
  readonly inputRowsPerSecond: number;
  readonly processedRowsPerSecond: number;
  /** Milliseconds per phase: addBatch, getBatch, latestOffset, queryPlanning, triggerExecution, walCommit (and what else the engine reports). */
  readonly durationMs: Readonly<Record<string, number>>;
  readonly sources: readonly SourceProgress[];
  readonly sink: { readonly description: string; readonly numOutputRows: number | null };
  readonly eventTime: EventTimeProgress | null;
  readonly stateOperators: readonly StateOperatorProgress[];
}

export interface ProgressEntry {
  readonly summary: ProgressSummary;
  /** The engine's JSON text for this progress event. */
  readonly raw: string;
}

/* â”€â”€ Artifact shapes â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

export interface FileInfo {
  readonly name: string;
  readonly rows: number;
}

export interface TriggerRunArtifact extends ArtifactBase {
  readonly kind: "trigger-run";
  readonly trigger: string;
  readonly query: string;
  readonly options: Readonly<Record<string, string>>;
  readonly files: readonly FileInfo[];
  /** Progress events of the micro-batches that ran, in order (idle heartbeats are left out). */
  readonly events: readonly ProgressEntry[];
  /** How many progress events the engine had recorded, heartbeats included. */
  readonly eventsRecorded: number;
  /** How many micro-batches ran: the batches `availableNow` needed to drain the backlog. */
  readonly batchesRun: number;
  readonly note: string;
  /** processingTime run: when each file landed, in seconds since the query started. */
  readonly arrivals?: readonly { readonly file: string; readonly atSeconds: number }[];
  /** availableNow runs: whether the query was still active after awaitTermination (it is not). */
  readonly isActiveAfter?: boolean;
}

export interface RegionRow {
  readonly region: string;
  readonly orders: number;
  readonly revenue: number;
}

export interface OrderRow {
  readonly order_id: number;
  readonly region: string;
  readonly price: number;
}

export interface BatchVsStreamingArtifact extends ArtifactBase {
  readonly kind: "batch-vs-streaming";
  readonly query: string;
  readonly files: readonly FileInfo[];
  readonly batchRows: readonly RegionRow[];
  readonly streamingRows: readonly RegionRow[];
  readonly identical: boolean;
}

export interface ModeBatch {
  readonly batchId: number;
  readonly numInputRows: number;
  readonly rowsEmitted: number;
  readonly rows: readonly (RegionRow | OrderRow)[];
}

export interface ModeRun {
  readonly label: string;
  readonly mode: "update" | "complete" | "append";
  readonly query: string;
  readonly stateless: boolean;
  /** Set when the engine refused to start the query (append on an aggregation without a watermark). */
  readonly error: ErrorInfo | null;
  readonly batches: readonly ModeBatch[];
}

export interface OutputModesArtifact extends ArtifactBase {
  readonly kind: "output-modes";
  readonly inputs: readonly { readonly file: string; readonly regions: readonly string[] }[];
  readonly runs: readonly ModeRun[];
}

export interface CheckpointFile {
  /** Relative to the checkpoint folder (or to the sink's `_spark_metadata` folder for sinkLog). */
  readonly path: string;
  readonly bytes: number;
  /** Verbatim text, null for binary files. */
  readonly text: string | null;
  readonly binary: boolean;
}

export interface OffsetsParsed {
  /** First line of an offsets file, e.g. v1. */
  readonly version: string;
  /** Second line: batchWatermarkMs, batchTimestampMs and the batch's SQL conf. */
  readonly metadata: Readonly<Record<string, unknown>> | null;
  /** Third line onwards: one offset text per source. */
  readonly sourceOffsets: readonly string[];
}

export interface CheckpointLayoutArtifact extends ArtifactBase {
  readonly kind: "checkpoint-layout";
  readonly query: string;
  readonly queryId: string;
  readonly files: readonly CheckpointFile[];
  /** Files of out/_spark_metadata (the sink's own log); empty for sinks without one. */
  readonly sinkLog: readonly CheckpointFile[];
  readonly outputParts: readonly { readonly name: string; readonly bytes: number }[];
  /** offsets/N parsed, keyed by N. */
  readonly offsetsParsed: Readonly<Record<string, OffsetsParsed>>;
  readonly progress: readonly ProgressEntry[];
}

export interface SinkRows {
  readonly partFiles: number;
  /** Rows a reader of the output folder sees (follows _spark_metadata); null when the sink log cannot be read (see readError). */
  readonly rowsViaSinkLog: number | null;
  /** Rows in every part file on disk, ignoring the log. */
  readonly rowsInAllPartFiles: number;
  readonly readError?: string | null;
}

export interface CheckpointState {
  readonly offsets: readonly string[];
  readonly commits: readonly string[];
  readonly sinkLog: readonly string[];
  /** Text of the last two offsets / commits files. */
  readonly offsetsText: Readonly<Record<string, string | null>>;
  readonly commitsText: Readonly<Record<string, string | null>>;
}

export interface ReplayArtifact extends ArtifactBase {
  readonly kind: "replay";
  readonly how: string;
  readonly lastBatchId: number;
  readonly originalProgress: ProgressEntry;
  readonly restartProgress: readonly ProgressEntry[];
  readonly before: { readonly state: CheckpointState; readonly sink: SinkRows };
  readonly afterCrash: CheckpointState;
  readonly after: { readonly state: CheckpointState; readonly sink: SinkRows };
  readonly observed: {
    readonly replayedBatchIds: readonly number[];
    readonly offsetsFileUnchanged: boolean;
    readonly sameSourceOffsets: boolean;
    readonly extraPartFiles: number;
    readonly duplicateRowsInSinkLog: number;
    readonly duplicateRowsInAllPartFiles: number;
  };
}

export interface DeletedStep {
  readonly action: string;
  readonly progress: ProgressEntry | null;
  readonly sink: SinkRows;
}

export interface CheckpointDeletedArtifact extends ArtifactBase {
  readonly kind: "checkpoint-deleted";
  readonly before: { readonly sink: SinkRows; readonly state: CheckpointState };
  readonly oldQueryId: string;
  readonly newQueryId: string;
  readonly steps: readonly DeletedStep[];
}

export interface CheckpointSharedArtifact extends ArtifactBase {
  readonly kind: "checkpoint-shared";
  readonly sequential: {
    readonly firstQuery: string;
    readonly secondQuery: string;
    readonly filesLanded: number;
    readonly firstQueryOutput: SinkRows;
    readonly secondQueryOutput: SinkRows;
    readonly secondQueryFirstProgress: readonly ProgressEntry[];
    readonly secondQueryProgress: readonly ProgressEntry[];
    readonly queryIdsEqual: boolean;
  };
  readonly concurrent: {
    readonly error: ErrorInfo | null;
    readonly firstQueryStillActive: boolean;
    readonly secondQueryStarted: boolean;
    readonly secondQueryActive: boolean;
    readonly firstQueryException: ErrorInfo | null;
  };
}

export interface DeltaTxnArtifact extends ArtifactBase {
  readonly kind: "delta-txn";
  readonly source: "documented";
  readonly commitFile: string;
  /** The commit JSON, one action per line (illustrative values). */
  readonly lines: readonly string[];
  readonly txn: { readonly appId: string; readonly version: number };
  readonly rule: string;
}

export interface LateEvent {
  readonly orderId: number;
  readonly orderTs: string;
  readonly region: string;
  /** The micro-batch (file) the event arrived in. */
  readonly batch: number;
  readonly windowStart: string;
  readonly windowEnd: string;
  readonly olderThanEarlierBatches: boolean;
  readonly watermarkAtArrival: string | null;
  /** The hand model's verdict (see WatermarkEventsArtifact.comparison for what Spark did). */
  readonly verdict: "counted" | "dropped";
}

export interface KeyCount {
  readonly key: string;
  readonly count: number;
}

export interface WatermarkEventsArtifact extends ArtifactBase {
  readonly kind: "watermark-events";
  readonly orders: readonly { readonly file: string; readonly rows: number }[];
  readonly events: readonly LateEvent[];
  readonly handModel: {
    readonly rule: string;
    readonly watermarkUsedByBatch: readonly (string | null)[];
    readonly droppedByBatch: readonly number[];
    readonly droppedTotal: number;
    /** Counts per "windowStart|region" after the hand-model drops. */
    readonly countedFinal: readonly KeyCount[];
    /** Counts if nothing were dropped. */
    readonly truthFinal: readonly KeyCount[];
  };
  readonly comparison: {
    readonly batchesPerFile: string;
    readonly updateFinalEqualsHandModel: boolean;
    readonly appendEmittedEqualsHandModelClosedWindows: boolean;
    readonly appendEmitBatchEqualsHandModel: boolean;
    readonly noWatermarkFinalEqualsTruth: boolean;
    /** Rows dropped by the watermark in each file's batch (empty batches left out), real vs hand model. */
    readonly droppedByFileActual: readonly number[];
    readonly droppedByFileHand: readonly number[];
    readonly droppedTotalActual: number;
    readonly droppedTotalHand: number;
    readonly finalDiffHandVsActual: readonly { readonly key: string; readonly hand: number; readonly actual: number }[];
    readonly appendEmitBatchHand: readonly { readonly key: string; readonly batch: number }[];
    readonly appendEmitBatchActual: readonly { readonly key: string; readonly batch: number }[];
    /** Events the real update run did not count: truth minus actual, per window and region. */
    readonly lostToWatermark: readonly { readonly key: string; readonly events: number }[];
  };
}

export interface WindowRow {
  readonly windowStart: string;
  readonly windowEnd: string;
  readonly region: string;
  readonly count: number;
}

export interface WindowRunArtifact extends ArtifactBase {
  readonly kind: "window-run";
  readonly outputMode: "update" | "append";
  readonly watermarkDelay: string | null;
  readonly query: string;
  readonly batches: readonly {
    readonly batchId: number;
    readonly progress: ProgressEntry;
    /** Rows handed to the sink in this batch. */
    readonly emitted: readonly WindowRow[];
  }[];
  /** Sum of numRowsTotal over the state operators, per batch. */
  readonly stateRowsByBatch: readonly number[];
  readonly finalRows: readonly KeyCount[];
}

export interface JoinRow {
  readonly order_id: number;
  readonly region: string;
  readonly order_ts: string;
  readonly ship_ts: string;
  readonly carrier: string;
}

export interface StreamJoinArtifact extends ArtifactBase {
  readonly kind: "stream-join";
  readonly condition: string;
  readonly steps: readonly {
    readonly step: number;
    readonly orders: readonly { readonly orderId: number; readonly minute: number }[];
    readonly shipments: readonly { readonly orderId: number; readonly minute: number }[];
  }[];
  readonly batches: readonly {
    readonly batchId: number;
    readonly progress: ProgressEntry;
    readonly emitted: readonly JoinRow[];
    /** The join operator's customMetrics block from the raw progress (per-side state sizes, removed rows). */
    readonly joinStateCustomMetrics: Readonly<Record<string, number>>;
  }[];
}

/** Which artifact id has which shape. */
export interface ArtifactMap {
  readonly "progress-default": TriggerRunArtifact;
  readonly "progress-processing-time": TriggerRunArtifact;
  readonly "progress-available-now": TriggerRunArtifact;
  readonly "progress-available-now-max-files": TriggerRunArtifact;
  readonly "progress-available-now-incremental": TriggerRunArtifact;
  readonly "batch-vs-streaming": BatchVsStreamingArtifact;
  readonly "output-modes": OutputModesArtifact;
  readonly "replay-after-sink-commit": ReplayArtifact;
  readonly "replay-before-sink-commit": ReplayArtifact;
  readonly "delta-txn": DeltaTxnArtifact;
  readonly "watermark-late-events": WatermarkEventsArtifact;
  readonly "wm-update": WindowRunArtifact;
  readonly "wm-append": WindowRunArtifact;
  readonly "no-wm": WindowRunArtifact;
  readonly "stream-stream-join": StreamJoinArtifact;
}

export type ArtifactId = keyof ArtifactMap;
export type StreamArtifact = ArtifactMap[ArtifactId];

export interface EngineInfo {
  readonly spark: string;
  readonly java: string;
  readonly python: string;
  readonly os: string;
  readonly note: string;
  readonly settings: Readonly<Record<string, string>>;
  /** Windows only: the native Hadoop files local streaming needs. */
  readonly windowsNative: string | null;
  readonly generated: string;
  /** What could not be run, and why. */
  readonly skipped: readonly { readonly topic: string; readonly reason: string }[];
}

export interface DataInfo {
  readonly schema: readonly string[];
  readonly format: string;
  readonly note: string;
  /** Three example rows of the landing files. */
  readonly sample: readonly { readonly order_id: number; readonly customer_id: number; readonly price: number; readonly region: string; readonly order_ts: string }[];
}

export const ENGINE: EngineInfo = STREAM_DATA.ENGINE;
export const DATA: DataInfo = STREAM_DATA.DATA.landing;
export const ARTIFACTS: ArtifactMap = STREAM_DATA.ARTIFACTS;
export const ARTIFACT_IDS = Object.keys(ARTIFACTS) as ArtifactId[];

export const artifact = <K extends ArtifactId>(id: K): ArtifactMap[K] => ARTIFACTS[id];

/** The provenance note and source flag of every artifact, in lesson order. */
export const PROVENANCE: Readonly<Record<ArtifactId, { readonly source: ArtifactSource; readonly note: string }>> = Object.fromEntries(
  ARTIFACT_IDS.map((id) => [id, { source: ARTIFACTS[id].source, note: ARTIFACTS[id].provenance }]),
) as Record<ArtifactId, { source: ArtifactSource; note: string }>;

export const sourceOf = (id: ArtifactId): ArtifactSource => ARTIFACTS[id].source;
export const provenanceOf = (id: ArtifactId): string => ARTIFACTS[id].provenance;
export const artifactsOfLesson = (lesson: StreamLesson): readonly ArtifactId[] => ARTIFACT_IDS.filter((id) => ARTIFACTS[id].lesson === lesson);

/* â”€â”€ Progress helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

/** The full progress object as the engine reported it (durationMs, sources, sink, eventTime, stateOperators with customMetrics, ...). */
export const parseProgress = (raw: string): Readonly<Record<string, unknown>> => JSON.parse(raw) as Record<string, unknown>;

/** The raw progress JSON, indented the way `StreamingQueryProgress.prettyJson` prints it. */
export const prettyProgress = (raw: string): string => JSON.stringify(JSON.parse(raw), null, 2);

/** Progress summaries of a trigger run, in batch order. */
export const progressOf = (id: "progress-default" | "progress-processing-time" | "progress-available-now" | "progress-available-now-max-files" | "progress-available-now-incremental"): readonly ProgressSummary[] =>
  ARTIFACTS[id].events.map((e) => e.summary);

/* â”€â”€ Checkpoint helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

export interface TreeNode {
  readonly name: string;
  readonly path: string;
  readonly kind: "dir" | "file";
  readonly bytes?: number;
  readonly text?: string | null;
  readonly children: readonly TreeNode[];
}

interface MutableNode {
  name: string;
  path: string;
  kind: "dir" | "file";
  bytes?: number;
  text?: string | null;
  children: MutableNode[];
}

const batchNumber = (name: string): number => (/^\d+$/.test(name) ? Number(name) : Number.MAX_SAFE_INTEGER);

/** Turns a flat file list into a folder tree; numbered files (offsets/0, offsets/1, ...) sort numerically. */
export function fileTree(files: readonly CheckpointFile[]): readonly TreeNode[] {
  const root: MutableNode = { name: "", path: "", kind: "dir", children: [] };
  for (const f of files) {
    const parts = f.path.split("/");
    let node = root;
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join("/");
      const last = i === parts.length - 1;
      let child = node.children.find((c) => c.name === part);
      if (!child) {
        child = last ? { name: part, path, kind: "file", bytes: f.bytes, text: f.text, children: [] } : { name: part, path, kind: "dir", children: [] };
        node.children.push(child);
      }
      node = child;
    });
  }
  const sort = (n: MutableNode): void => {
    n.children.sort((a, b) => (a.kind === b.kind ? batchNumber(a.name) - batchNumber(b.name) || a.name.localeCompare(b.name) : a.kind === "dir" ? -1 : 1));
    n.children.forEach(sort);
  };
  sort(root);
  return root.children;
}

/** The checkpoint's folder tree of a layout artifact. */
export const checkpointTree = (a: CheckpointLayoutArtifact): readonly TreeNode[] => fileTree(a.files);

/** One checkpoint file of a layout artifact, e.g. checkpointFile(layout, "offsets/3"). */
export const checkpointFile = (a: CheckpointLayoutArtifact, path: string): CheckpointFile | undefined => a.files.find((f) => f.path === path);

/** The progress event of one batch of a trigger run, window run or join run. */
export function batchProgress(id: "wm-update" | "wm-append" | "no-wm" | "stream-stream-join", batchId: number): ProgressEntry | undefined {
  return ARTIFACTS[id].batches.find((b) => b.batchId === batchId)?.progress;
}
