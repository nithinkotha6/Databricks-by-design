import { PIPELINE_DATA } from "./artifacts.generated";

/*
 * Typed access to the artifacts behind Track 08 (Delta MERGE, late data, change data feed) and Track 09.01
 * (declarative pipelines). `artifacts.generated.ts` is written by tools/track0809-artifacts/build_ts.py from the
 * output of make_pipeline.py (Spark Declarative Pipelines, Apache Spark) and make_delta.py (Delta Lake on Spark);
 * nothing in it is typed by hand except the DOCUMENTED shapes.
 *
 * Every artifact carries `source`:
 *   "captured"   the engine printed or wrote it in a real run on a laptop;
 *   "documented" NOT captured: a shape written from vendor docs with placeholder values.
 * and a `provenance` note. Show `provenance` next to the artifact.
 *
 * The SDP run is open-source Spark Declarative Pipelines. Databricks adds an event log TABLE with more fields (see
 * `documented().eventLog`). Event lines from the engine come as text; `parseEventLine` turns one into a typed event.
 */

export type ArtifactSource = "captured" | "documented";
export type PipelineLesson = "08.02" | "08.04" | "09.01";

export interface ArtifactBase {
  readonly id: string;
  readonly title: string;
  readonly lesson: PipelineLesson;
  readonly source: ArtifactSource;
  readonly provenance: string;
}

export interface EngineInfo {
  readonly sdp: { readonly engine: string; readonly sparkVersion: string; readonly python: string; readonly platform: string } | null;
  readonly delta: { readonly engine: string; readonly sparkVersion: string; readonly deltaVersion: string } | null;
  readonly note: string;
  /** Intermediate files that were absent when the module was built (nothing captured for them). */
  readonly missing: readonly string[];
}

export type Row = Readonly<Record<string, string | number | boolean | null>>;

/* ── Declarative pipeline (09.01) ──────────────────────────────────────────────────────────────── */

export interface TableSnapshot {
  readonly count: number | null;
  readonly rows: readonly Row[];
  readonly error?: string;
}

export type UpdateKey = "dry-run" | "first-update" | "no-new-data" | "new-data" | "gold-fails" | "silver-fails" | "after-fix";
export type DatasetName = "bronze_orders" | "silver_orders" | "gold_region_sales" | "gold_customer_sales";

export interface PipelineUpdate {
  readonly key: UpdateKey;
  readonly title: string;
  readonly command: string;
  /** Which dataset was told to fail on a negative price: none, gold_customer or silver. */
  readonly failAt: "none" | "gold_customer" | "silver";
  readonly exitCode: number;
  readonly seconds: number;
  readonly landed: readonly string[];
  /** Everything the CLI printed (stdout), one line each, in order. */
  readonly lines: readonly string[];
  readonly errorLines: readonly string[];
  /** Table contents after the update (not for dry-run). */
  readonly tables: Readonly<Record<DatasetName, TableSnapshot>> | null;
}

export interface SdpArtifact extends ArtifactBase {
  readonly specYml: string;
  readonly pipelineSource: string;
  readonly landingFiles: readonly { readonly name: string; readonly content: string }[];
  readonly datasetDescriptions: Readonly<Record<string, readonly (readonly [string, string])[]>>;
  readonly updates: readonly PipelineUpdate[];
}

export type FlowStatus = "QUEUED" | "STARTING" | "PLANNING" | "RUNNING" | "COMPLETED" | "FAILED" | "SKIPPED" | "STOPPED" | string;

export interface FlowEvent {
  readonly time: string;
  readonly flow: string;
  readonly status: FlowStatus;
  /** The rest of the line, e.g. "due to upstream failure(s)". */
  readonly detail: string;
}

export interface RunEvent {
  readonly time: string;
  readonly status: string;
}

/* ── Delta (08.02, 08.04) ──────────────────────────────────────────────────────────────────────── */

export type LogAction = Readonly<Record<string, Readonly<Record<string, unknown>>>>;

export interface HistoryEntry {
  readonly version: number;
  readonly operation: string;
  readonly operationParameters: Readonly<Record<string, string>>;
  /** Strings, as Delta writes them: numTargetRowsInserted, numTargetRowsUpdated, numTargetRowsDeleted, numTargetFilesAdded ... */
  readonly operationMetrics: Readonly<Record<string, string>>;
  readonly readVersion: number | null;
  readonly isBlindAppend: boolean | null;
}

export interface DeltaBase {
  readonly source: ArtifactSource;
  readonly provenance: string;
}

export interface MergeMetricsArtifact extends DeltaBase {
  readonly sql: string;
  readonly before: readonly Row[];
  readonly after: readonly Row[];
  /** The rows of the source (`upd`), with an `op` flag. */
  readonly sourceRows: readonly Row[];
  readonly commitVersion: number;
  /** Lines of the MERGE commit file in _delta_log, trimmed (stats removed): commitInfo has operationMetrics. */
  readonly commitActions: readonly LogAction[];
  readonly history: readonly HistoryEntry[];
  readonly folder: readonly string[];
}

export interface DuplicateSourceArtifact extends DeltaBase {
  readonly sql: string;
  readonly dedupeSql: string;
  readonly sourceRows: readonly Row[];
  /** The engine's exception text (starts with the error class DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW_IN_MERGE). */
  readonly error: string;
  readonly versionAfter: number;
  readonly afterDedupe: readonly Row[];
}

export interface LateVariant {
  readonly sql: string;
  readonly after: readonly Row[];
  readonly commitActions: readonly LogAction[];
}

export interface LateDataArtifact extends DeltaBase {
  readonly before: readonly Row[];
  readonly sourceRows: readonly Row[];
  readonly naive: LateVariant;
  readonly guarded: LateVariant;
}

export interface ChangeRow extends Row {
  readonly order_id: number;
  readonly _change_type: "insert" | "update_preimage" | "update_postimage" | "delete";
  readonly _commit_version: number;
  readonly _commit_timestamp: string;
}

export interface ErrorOrCount {
  readonly error: string | null;
  readonly rowCount: number | null;
}

export interface ChangeFeedArtifact extends DeltaBase {
  readonly tableChanges: readonly ChangeRow[];
  readonly readChangeFeed: readonly ChangeRow[];
  readonly readChangeFeedSql: string;
  readonly folderBeforeVacuum: readonly string[];
  readonly folderAfterVacuum: readonly string[];
  readonly history: readonly HistoryEntry[];
  readonly mergeCommitActions: readonly LogAction[];
  readonly updateCommitActions: readonly LogAction[];
  readonly afterVacuum: {
    readonly readChangeFeedFromVersion2: ErrorOrCount;
    readonly tableChangesFromVersion0: ErrorOrCount;
    readonly timeTravelVersion1: ErrorOrCount;
  };
  readonly beforeEnabled: { readonly enabledAtVersion: number; readonly error: string };
}

/* ── Documented shapes ─────────────────────────────────────────────────────────────────────────── */

export interface ColumnDoc {
  readonly name: string;
  readonly type: string;
  readonly description: string;
}

export interface EventLogDoc extends ArtifactBase {
  readonly columns: readonly ColumnDoc[];
  readonly eventTypes: readonly { readonly name: string; readonly description: string }[];
  readonly exampleRow: Readonly<Record<string, string | null>>;
}

export interface SqlServerCdcDoc extends ArtifactBase {
  readonly table: string;
  readonly metadataColumns: readonly ColumnDoc[];
  readonly sourceColumns: readonly string[];
  readonly rows: readonly Row[];
}

export interface DebeziumEvent {
  readonly op: "c" | "u" | "d" | "r";
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface DebeziumDoc extends ArtifactBase {
  readonly events: readonly DebeziumEvent[];
}

interface DeltaData {
  readonly provenance: string;
  readonly mergeMetrics: MergeMetricsArtifact;
  readonly duplicateSource: DuplicateSourceArtifact;
  readonly lateData: LateDataArtifact;
  readonly changeFeed: ChangeFeedArtifact;
}

interface PipelineData {
  readonly ENGINE: EngineInfo;
  readonly DOCUMENTED: { readonly eventLog: EventLogDoc; readonly sqlServerCdc: SqlServerCdcDoc; readonly debezium: DebeziumDoc };
  readonly SDP: SdpArtifact | null;
  readonly DELTA: DeltaData | null;
}

const DATA = PIPELINE_DATA as unknown as PipelineData;

export const ENGINE: EngineInfo = DATA.ENGINE;

/** The captured declarative pipeline run, or undefined if it was not captured. */
export const sdp = (): SdpArtifact | undefined => DATA.SDP ?? undefined;

export const documented = (): PipelineData["DOCUMENTED"] => DATA.DOCUMENTED;

export const updateOf = (key: UpdateKey): PipelineUpdate | undefined => DATA.SDP?.updates.find((u) => u.key === key);

const FLOW_LINE = /^(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d): Flow '?(?:[\w]+\.[\w]+\.)?(\w+)'? (?:is|has) ([A-Z_]+)\.?(?: (.*))?$/;
const RUN_LINE = /^(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d): Run is ([A-Z_]+)\.?$/;

/** One flow status line of the engine, e.g. "Flow spark_catalog.default.silver_orders is RUNNING." */
export const parseEventLine = (line: string): FlowEvent | undefined => {
  const m = FLOW_LINE.exec(line);
  return m ? { time: m[1] ?? "", flow: m[2] ?? "", status: m[3] ?? "", detail: m[4] ?? "" } : undefined;
};

export const flowEvents = (u: PipelineUpdate): readonly FlowEvent[] => u.lines.flatMap((l) => parseEventLine(l) ?? []);

export const runEvents = (u: PipelineUpdate): readonly RunEvent[] =>
  u.lines.flatMap((l) => {
    const m = RUN_LINE.exec(l);
    return m ? [{ time: m[1] ?? "", status: m[2] ?? "" }] : [];
  });

/** The order in which flows first reached RUNNING (or SKIPPED/FAILED) in an update: the order they ran. */
export const flowOrder = (u: PipelineUpdate): readonly string[] => {
  const seen: string[] = [];
  for (const e of flowEvents(u)) if (!seen.includes(e.flow)) seen.push(e.flow);
  return seen;
};

/** Final status of each flow in an update (the last status line printed for it). */
export const finalFlowStatus = (u: PipelineUpdate): Readonly<Record<string, FlowStatus>> => {
  const out: Record<string, FlowStatus> = {};
  for (const e of flowEvents(u)) out[e.flow] = e.status;
  return out;
};

/** Delta artifacts, or undefined when make_delta.py has not been run. */
export const delta = (): DeltaData | undefined => DATA.DELTA ?? undefined;

/** Operation metrics of a history entry as numbers (Delta stores them as strings). */
export const metricsOf = (h: HistoryEntry): Readonly<Record<string, number>> =>
  Object.fromEntries(Object.entries(h.operationMetrics).map(([k, v]) => [k, Number(v)]));

/** Commit file of `commitActions`: the commitInfo action's operationMetrics (strings, as written to the log). */
export const commitInfoOf = (actions: readonly LogAction[]): Readonly<Record<string, unknown>> | undefined =>
  actions.find((a) => "commitInfo" in a)?.["commitInfo"];

export interface ArtifactRef {
  readonly id: string;
  readonly title: string;
  readonly lesson: PipelineLesson;
  readonly source: ArtifactSource;
  readonly provenance: string;
}

/** Every artifact with its source and provenance, for a provenance panel. */
export const catalog = (): readonly ArtifactRef[] => {
  const d = DATA.DOCUMENTED;
  const refs: ArtifactRef[] = [d.eventLog, d.sqlServerCdc, d.debezium].map(({ id, title, lesson, source, provenance }) => ({ id, title, lesson, source, provenance }));
  if (DATA.SDP) refs.unshift({ id: DATA.SDP.id, title: DATA.SDP.title, lesson: DATA.SDP.lesson, source: DATA.SDP.source, provenance: DATA.SDP.provenance });
  const dl = DATA.DELTA;
  if (dl) {
    const mk = (id: string, title: string, lesson: PipelineLesson): ArtifactRef => ({ id, title, lesson, source: "captured", provenance: dl.provenance });
    refs.push(
      mk("delta-merge-metrics", "MERGE commit and its operationMetrics", "08.02"),
      mk("delta-duplicate-source", "MERGE with duplicate source keys", "08.02"),
      mk("delta-late-data", "Late slip: naive vs sequence-guarded MERGE", "08.02"),
      mk("delta-change-feed", "Change data feed, _change_data and VACUUM", "08.04"),
    );
  }
  return refs;
};

export const sourceOf = (id: string): ArtifactSource | undefined => catalog().find((r) => r.id === id)?.source;
