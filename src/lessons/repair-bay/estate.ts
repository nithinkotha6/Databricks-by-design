import { abfss, LINEAGE_FLOW, lineageNode, SERVICE_PRINCIPAL, STORAGE } from "../security-office/estate";
import { DRIFT_FILES, LANDING, SCHEMAS } from "../receiving-docks/estate";
import { BRONZE_ID, GOLD_ID, SILVER_ID } from "../pipeline-line/estate";
import { NIGHTLY } from "../dispatch-tower/estate";
import { skew, skewStrategy, skipping, smallFiles } from "../tuning-artifacts";
import type { PlanNode } from "../query-engine/types";
import { fmtBytes, fmtCount, fmtMs, GB, histogram, KB, MB, rng, sum, type HistBin } from "../tuning-shop/estate";

/*
 * Repair bay: the ONE data truth of Track 14 (14.01 Spark UI and query profile, 14.02 slow-query triage, 14.03 out of memory and spill, 14.04 error signatures, 14.05 the 2 a.m. drill).
 * Typed constants and PURE functions (no React). Sizes are bytes, durations are ms. Everything not from a real run or a documented default is labelled MODELLED or ILLUSTRATIVE
 * (`Basis`): say so on screen. REAL error texts come from ../repair-artifacts when a lesson agent builds on it; the texts here are STAND-INS written from the Delta, Spark and
 * Databricks docs (`source: "stand-in"`), labelled on screen until replaced.
 *
 * Formatting re-exported: fmtCount · fmtMs · fmtBytes (binary, as Spark confs) · fmtIB (Spark UI style "11.0 MiB") · sum · rng · histogram · KB/MB/GB
 *
 * 14.01 SPARK UI
 *   DEMO (one demo query: the captured skewed join of 11.04, names mapped to the estate) · JOBS · STAGES · stageOf(id) · tasksOfStage(id) -> UiTask[] (stage 17: the REAL 16 captured tasks)
 *   taskSummary(stageId) -> {rows (min / 25th / median / 75th / max), basis} · taskBins(stageId) -> HistBin[] · EXECUTORS (MODELLED cluster) · executorOf(taskIndex)
 *   PLAN (the SQL plan as PlanNode, captured Exchange / SortMergeJoin lines + the standard shape) · OPS (per-operator metrics, each with a `basis`) · opOf(id) · planNodeOf(id) · fmtMetric(m)
 *   QUERY_PROFILE (the SQL-warehouse query profile, shape from the docs) · profileOps() · MISSIONS · answerOf(mission) -> {tab, row, stageId, taskIndex, opId, value, explain}
 *   isCorrect(mission, pick) · UiPick {tab, row, col?} · row ids: job "6", stage "17", task "17:10", operator = PlanNode id ("0.0.0.0.0" ...), executor "2"
 * 14.02 TRIAGE
 *   SLOW_PROFILES (the five step profiles: one per diagnosis) · MYSTERY (three mystery profiles with the truth) · profileWall(p) · classify(profile) -> {diagnosis, path[], reasons[], lever}
 *   TRIAGE (the ordered decision tree) · RULES (thresholds: course rules of thumb) · LEVERS (fix per diagnosis, with earlier-lesson links `LESSON_LINKS`) · applyLever(profile) -> {before, after, beforeMs, afterMs, speedup, lever}
 * 14.03 MEMORY
 *   MEMORY_DEFAULTS (reservation 300 MB, memory.fraction 0.6, storageFraction 0.5: Spark docs) · BENCH (the illustrative executor: 8 GB heap, 8 cores) · memoryLayout(heap) · memoryState(layout, demand)
 *   perTaskMemory(layout, activeTasks, storageHeld?) · spillOf(taskNeed, perTask) · executorOom(unspillable, perTask) · EXECUTOR_SCENARIOS · DRIVER_SCENARIOS · driverOutcome(id, driverHeap, maxResult?)
 *   ERROR_SIGNATURES (stand-ins) · GC_RED_SHARE (the Spark UI marks GC time above 10% of task time)
 * 14.04 INCIDENTS
 *   INCIDENTS (four alerts: mechanism, fix options, recovery) · incidentOf(id) · recover(id, optionId) -> {recovers, grade, outcome} · PRIVILEGE_CHAIN (the scheduled job's identity walk) · RUN_AS · QUEUE_CLOCK
 * 14.05 THE CHAIN
 *   STORY (names, times) · CLUES (ordered, per tool) · CHAIN_NODES / CHAIN_EDGES · FIXES · chainState(fixed) -> per node · factoryState(fixed) -> per station · RCA_FIELDS · rcaProgress(fixed)
 *   backfillScope() (lineage downstream of the broken table) · USAGE_ROWS (system.billing.usage placeholders) · IDLE_BAND
 */

export { fmtBytes, fmtCount, fmtMs, GB, histogram, KB, MB, rng, sum, type HistBin };

/** How a number on screen was obtained: say it next to the number. */
export type Basis = "captured" | "derived" | "modelled" | "illustrative" | "documented";
export const BASIS_LABEL: Record<Basis, string> = {
  captured: "captured from a real run",
  derived: "derived from the captured numbers",
  modelled: "modelled",
  illustrative: "illustrative",
  documented: "from the docs",
};

/** Spark UI style binary sizes ("11.0 MiB"). */
export function fmtIB(bytes: number): string {
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ["KiB", "MiB", "GiB", "TiB"];
  let v = bytes / 1024;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u++;
  }
  return `${v.toFixed(1)} ${units[u]}`;
}

const quant = (sorted: readonly number[], q: number): number => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * (sorted.length - 1) + 0.5))] : 0);

/* ══ 14.01 · The Spark UI of one demo query ═══════════════════════════════════════════════ */

const BASE = skewStrategy("baseline");
const CAP = skew().meta;
/** The Spark version of the capture (open-source Apache Spark, local mode). */
export const SPARK_VERSION = CAP.sparkVersion;

/** The demo query: the REAL captured skewed join of 11.04 (open-source Spark local mode, 4 cores, AQE off), table names mapped to the estate. */
export const DEMO = {
  title: "Orders joined to customers",
  sql: ["SELECT count(*) AS orders, sum(o.price) AS revenue", `FROM ${SILVER_ID} o`, "LEFT JOIN contoso.silver.customers c USING (customer_id)"].join("\n"),
  /** Plain description of the data of the capture (invented orders, not the estate's table). */
  dataNote: `${fmtCount(CAP.rows)} invented orders (${Math.round(CAP.measuredShare.nullShare * 100)}% with a NULL customer_id, ${Math.round(CAP.measuredShare.hotShare * 100)}% from customer ${CAP.hotCustomer}) joined to ${fmtCount(CAP.customers)} customers; ${CAP.shufflePartitions} shuffle partitions; AQE off; ${CAP.cores} cores`,
  provenance: `Jobs, stages and tasks: captured from a real run of open-source Apache Spark ${CAP.sparkVersion} on a laptop (local mode); the Databricks Spark UI shows more. Table names are the estate's; the captured data was invented. Times come from a loaded laptop: read the ratios, not the seconds.`,
  /** Whole-job wall time of the second captured run. */
  wallMs: Math.round(BASE.wallSecondsRuns[BASE.wallSecondsRuns.length - 1] * 1000),
  hotCustomer: CAP.hotCustomer,
  shufflePartitions: CAP.shufflePartitions,
} as const;

export type SparkUiTab = "jobs" | "stages" | "tasks" | "sql" | "executors";
export const SPARK_UI_TABS: readonly SparkUiTab[] = ["jobs", "stages", "tasks", "sql", "executors"];
export const TAB_LABEL: Record<SparkUiTab, string> = { jobs: "Jobs", stages: "Stages", tasks: "Tasks", sql: "SQL / DataFrame", executors: "Executors" };

/** What the learner clicked: a row (and optionally a column) of a tab. `profile` = a row of the query profile. */
export interface UiPick {
  tab: SparkUiTab | "profile";
  /** job "6" · stage "17" · task "17:10" · operator = the PlanNode id · executor "2". */
  row: string;
  col?: string;
}

export type StageRole = "scan-customers" | "scan-orders" | "join" | "collect";
const ROLE: Record<number, StageRole> = { 15: "scan-customers", 16: "scan-orders", 17: "join", 18: "collect" };
export const ROLE_LABEL: Record<StageRole, string> = { "scan-customers": "Scan customers", "scan-orders": "Scan orders", join: "Sort and join", collect: "Final aggregate" };

export interface UiStage {
  id: number;
  role: StageRole;
  description: string;
  tasks: number;
  durationMs: number;
  inputBytes: number;
  shuffleReadBytes: number;
  /** DERIVED: what the stage's shuffle wrote (the stage that reads it reports the read). */
  shuffleWriteBytes: number;
  memorySpilledBytes: number;
  diskSpilledBytes: number;
  tasksSpilled: number;
}

const stageLine = (id: number) => BASE.allStages.find((s) => s.stageId === id);
const orderRowsShare = CAP.rows / (CAP.rows + CAP.customers);
const joinRead = stageLine(17)?.shuffleReadBytes ?? 0;

/** The four stages of the captured job (real ids and numbers: duration, input, shuffle read, spill). Shuffle write is derived from the readers. */
export const STAGES: readonly UiStage[] = BASE.allStages.map((s) => ({
  id: s.stageId,
  role: ROLE[s.stageId],
  description: "collect at <notebook cell>",
  tasks: s.tasks,
  durationMs: s.durationMs ?? 0,
  inputBytes: s.inputBytes,
  shuffleReadBytes: s.shuffleReadBytes,
  shuffleWriteBytes: s.stageId === 16 ? Math.round(joinRead * orderRowsShare) : s.stageId === 15 ? Math.round(joinRead * (1 - orderRowsShare)) : s.stageId === 17 ? (stageLine(18)?.shuffleReadBytes ?? 0) : 0,
  memorySpilledBytes: s.stageId === 17 ? BASE.memorySpilledBytes : 0,
  diskSpilledBytes: s.stageId === 17 ? BASE.diskSpilledBytes : 0,
  tasksSpilled: s.stageId === 17 ? BASE.tasksThatSpilled : 0,
}));

export const stageOf = (id: number): UiStage => STAGES.find((s) => s.id === id) ?? STAGES[0];

export interface UiJob {
  id: number;
  description: string;
  status: "SUCCEEDED";
  durationMs: number;
  stages: readonly number[];
  tasks: number;
}

/** One Spark job (an action: `collect`). The job id is ILLUSTRATIVE (the capture did not keep it); the stage ids and durations are the capture's. */
export const JOBS: readonly UiJob[] = [{ id: 6, description: "collect at <notebook cell>", status: "SUCCEEDED", durationMs: DEMO.wallMs, stages: STAGES.map((s) => s.id), tasks: sum(STAGES.map((s) => s.tasks)) }];

/* Tasks ------------------------------------------------------------------------------------ */

export interface UiTask {
  index: number;
  stageId: number;
  /** MODELLED: tasks are dealt round-robin to the 4 modelled executors. */
  executor: string;
  durationMs: number;
  /** MODELLED: GC time (a share of the run time; the straggler's is higher). */
  gcMs: number;
  recordsRead: number;
  shuffleReadBytes: number;
  inputBytes: number;
  memorySpilledBytes: number;
  diskSpilledBytes: number;
  status: "SUCCESS";
  basis: Basis;
}

export const EXECUTOR_COUNT = 4;
export const executorOf = (taskIndex: number): string => String(taskIndex % EXECUTOR_COUNT);

const gcOf = (runMs: number, spilled: boolean): number => Math.round(runMs * (spilled ? 0.16 : 0.03));

/**
 * The tasks of a stage. Stage 17: the REAL captured table (the slowest 8, 4 from the middle and the 4 fastest of 32 tasks, slowest first: `tasksTotal` says how many exist).
 * The other stages: DERIVED, an even split of the stage's real totals (the capture kept per-task numbers only for the join stage).
 */
export function tasksOfStage(stageId: number): UiTask[] {
  const st = stageOf(stageId);
  if (stageId === 17) {
    return BASE.tasks.map((t) => ({
      index: t.index,
      stageId,
      executor: executorOf(t.index),
      durationMs: t.durationMs,
      gcMs: gcOf(t.runMs, t.memorySpilledBytes > 0),
      recordsRead: t.recordsRead,
      shuffleReadBytes: t.shuffleReadBytes,
      inputBytes: t.inputBytes,
      memorySpilledBytes: t.memorySpilledBytes,
      diskSpilledBytes: t.diskSpilledBytes,
      status: "SUCCESS",
      basis: "captured",
    }));
  }
  return Array.from({ length: st.tasks }, (_, i) => ({
    index: i,
    stageId,
    executor: executorOf(i),
    durationMs: st.durationMs,
    gcMs: gcOf(st.durationMs, false),
    recordsRead: 0,
    shuffleReadBytes: Math.round(st.shuffleReadBytes / st.tasks),
    inputBytes: Math.round(st.inputBytes / st.tasks),
    memorySpilledBytes: 0,
    diskSpilledBytes: 0,
    status: "SUCCESS",
    basis: "derived",
  }));
}

/** How many tasks the stage really had (the table above may show a sample). */
export const tasksTotal = (stageId: number): number => stageOf(stageId).tasks;
export const taskSampleNote = (stageId: number): string => (stageId === 17 ? `the slowest 8, 4 middle and 4 fastest of ${tasksTotal(17)} tasks (captured)` : "even split of the stage's real totals (derived)");

export interface SummaryRow {
  id: "duration" | "gc" | "records" | "size" | "spillMem" | "spillDisk";
  metric: string;
  /** Min, 25th percentile, Median, 75th percentile, Max (Spark UI summary metrics). `–` = the capture kept no such quantile. */
  cells: readonly [string, string, string, string, string];
  basis: Basis;
}

export const SUMMARY_HEAD = ["Metric", "Min", "25th percentile", "Median", "75th percentile", "Max"] as const;

/** The Stage page's "Summary Metrics for N Completed Tasks": REAL quantiles of duration and records (captured); size and spill only where the capture kept them; GC time MODELLED. */
export function taskSummary(stageId: number): { rows: SummaryRow[]; basis: Basis } {
  if (stageId !== 17) {
    const st = stageOf(stageId);
    const one = (v: string): SummaryRow["cells"] => [v, v, v, v, v];
    const rows: SummaryRow[] = [
      { id: "duration", metric: "Duration", cells: one(fmtMs(st.durationMs)), basis: "captured" },
      { id: "size", metric: st.inputBytes ? "Input Size" : "Shuffle Read Size", cells: one(fmtIB(st.inputBytes ? st.inputBytes / st.tasks : st.shuffleReadBytes / st.tasks)), basis: "derived" },
    ];
    return { rows, basis: "derived" };
  }
  const dq = BASE.durationQuantilesMs;
  const rq = BASE.recordsReadQuantiles;
  const gc = tasksOfStage(17)
    .map((t) => t.gcMs)
    .sort((a, b) => a - b);
  const q5 = (r: Readonly<Record<string, number>>, f: (v: number) => string): SummaryRow["cells"] => [f(r["0.0"]), f(r["0.25"]), f(r["0.5"]), f(r["0.75"]), f(r["1.0"])];
  const rows: SummaryRow[] = [
    { id: "duration", metric: "Duration", cells: q5(dq, fmtMs), basis: "captured" },
    { id: "gc", metric: "GC Time", cells: [fmtMs(quant(gc, 0)), fmtMs(quant(gc, 0.25)), fmtMs(quant(gc, 0.5)), fmtMs(quant(gc, 0.75)), fmtMs(quant(gc, 1))], basis: "modelled" },
    { id: "records", metric: "Shuffle Read Records", cells: q5(rq, fmtCount), basis: "captured" },
    { id: "size", metric: "Shuffle Read Size", cells: ["–", "–", fmtIB(BASE.medianShuffleReadBytes), "–", fmtIB(BASE.maxShuffleReadBytes)], basis: "captured" },
    { id: "spillMem", metric: "Spill (Memory)", cells: ["0 B", "0 B", "0 B", "0 B", fmtIB(BASE.memorySpilledBytes)], basis: "captured" },
    { id: "spillDisk", metric: "Spill (Disk)", cells: ["0 B", "0 B", "0 B", "0 B", fmtIB(BASE.diskSpilledBytes)], basis: "captured" },
  ];
  return { rows, basis: "captured" };
}

/** The captured duration histogram of the join stage as the tuning shop's `HistBin`s (stage 17), or a histogram of the stage's tasks. */
export function taskBins(stageId: number): HistBin[] {
  if (stageId === 17) return BASE.histogram.map((b) => ({ from: b.fromMs, to: b.toMs, count: b.tasks }));
  return histogram(
    tasksOfStage(stageId).map((t) => t.durationMs),
    4,
  );
}

/** The max/median ratios of the join stage (captured): the straggler's duration and records against the median task. */
export const SKEW_RATIOS = { duration: BASE.maxOverMedianMs, records: BASE.maxOverMedianRecords, maxTaskMs: BASE.maxTaskMs, medianTaskMs: BASE.medianTaskMs, tasks: BASE.numTasks } as const;

/* Executors -------------------------------------------------------------------------------- */

export interface UiExecutor {
  id: string;
  host: string;
  cores: number;
  tasksDone: number;
  taskTimeMs: number;
  gcMs: number;
  /** Peak execution + storage memory in the unified region, as a share of the region (the Executors tab prints bytes). */
  peakShare: number;
  memoryBytes: number;
  shuffleReadBytes: number;
  spillBytes: number;
  status: "Active";
}

/** The Spark UI marks GC time red when it exceeds 10% of task time (Spark monitoring docs). */
export const GC_RED_SHARE = 0.1;

/** MODELLED executors: the 01.01 cluster (4 workers of 8 cores) stands in for the capture's single local-mode executor. Executor 2 ran the straggler (task 10). */
export const EXECUTORS: readonly UiExecutor[] = Array.from({ length: EXECUTOR_COUNT }, (_, i) => {
  const mine = tasksOfStage(17).filter((t) => t.executor === String(i));
  const unseen = (BASE.numTasks - BASE.tasks.length) / EXECUTOR_COUNT;
  const hot = mine.some((t) => t.memorySpilledBytes > 0);
  return {
    id: String(i),
    host: `10.139.64.${4 + i}`,
    cores: 8,
    tasksDone: Math.round(BASE.numTasks / EXECUTOR_COUNT),
    taskTimeMs: sum(mine.map((t) => t.durationMs)) + Math.round(unseen * BASE.medianTaskMs),
    gcMs: sum(mine.map((t) => t.gcMs)) + Math.round(unseen * BASE.medianTaskMs * 0.03),
    peakShare: hot ? 0.91 : 0.38 + i * 0.02,
    memoryBytes: Math.round((8 * GB - 300 * MB) * 0.6),
    shuffleReadBytes: Math.round(sum(mine.map((t) => t.shuffleReadBytes)) + unseen * BASE.medianShuffleReadBytes),
    spillBytes: sum(mine.map((t) => t.diskSpilledBytes)),
    status: "Active" as const,
  };
});

/* The SQL plan ----------------------------------------------------------------------------- */

export interface Metric {
  label: string;
  value: number;
  unit: "rows" | "bytes" | "ms" | "count";
  basis: Basis;
}

export const fmtMetric = (m: Metric): string => (m.unit === "bytes" ? fmtIB(m.value) : m.unit === "ms" ? fmtMs(m.value) : fmtCount(m.value));

export interface UiOp {
  id: string;
  /** Short operator name as the query profile prints it. */
  profileName: string;
  stageId: number;
  /** The operator's line (Exchange, SortMergeJoin) was captured; the rest of the tree is the standard shape of this query. */
  captured: boolean;
  metrics: readonly Metric[];
  /** MODELLED: a weighted share of the stage's real wall-clock duration (the listed operators). */
  timeMs: number;
  spillBytes: number;
  rowsOut: number;
}

interface Spec {
  op: string;
  detail: string;
  profileName: string;
  stage: number;
  captured?: boolean;
  weight: number;
  extraMs?: number;
  metrics: readonly Metric[];
  spill?: number;
  rowsOut: number;
  kids?: Spec[];
}

const met = (label: string, value: number, unit: Metric["unit"], basis: Basis): Metric => ({ label, value, unit, basis });
const stageMs = (id: number): number => stageOf(id).durationMs;
const ordersRows = CAP.rows;
const custRows = CAP.customers;
const ordersShuffle = Math.round(joinRead * orderRowsShare);
const custShuffle = joinRead - ordersShuffle;

const PLAN_SPEC: Spec = {
  op: "HashAggregate",
  detail: "(keys=[], functions=[count(1), sum(price#12)])",
  profileName: "Aggregate",
  stage: 18,
  weight: 0.5,
  rowsOut: 1,
  metrics: [met("number of output rows", 1, "rows", "derived")],
  kids: [
    {
      op: "Exchange",
      detail: "SinglePartition, ENSURE_REQUIREMENTS, [plan_id=370]",
      profileName: "Shuffle",
      stage: 18,
      captured: true,
      weight: 0.3,
      rowsOut: BASE.numTasks,
      metrics: [met("shuffle bytes written", stageLine(18)?.shuffleReadBytes ?? 0, "bytes", "captured"), met("shuffle partitions", 1, "count", "captured")],
      kids: [
        {
          op: "HashAggregate",
          detail: "(keys=[], functions=[partial_count(1), partial_sum(price#12)])",
          profileName: "Aggregate (partial)",
          stage: 17,
          weight: 0.06,
          rowsOut: BASE.numTasks,
          metrics: [met("number of output rows", BASE.numTasks, "rows", "derived")],
          kids: [
            {
              op: "SortMergeJoin",
              detail: "[customer_id#10L], [customer_id#13L], LeftOuter",
              profileName: "Sort merge join",
              stage: 17,
              captured: true,
              weight: 0.2,
              rowsOut: ordersRows,
              metrics: [met("number of output rows", ordersRows, "rows", "derived"), met("max task input records", BASE.maxRecords, "rows", "captured"), met("median task input records", Math.round(BASE.medianRecords), "rows", "captured")],
              kids: [
                {
                  op: "Sort",
                  detail: "[customer_id#10L ASC NULLS FIRST], false, 0",
                  profileName: "Sort",
                  stage: 17,
                  weight: 0.52,
                  rowsOut: ordersRows,
                  spill: BASE.diskSpilledBytes,
                  metrics: [met("spill size (memory)", BASE.memorySpilledBytes, "bytes", "captured"), met("spill size (disk)", BASE.diskSpilledBytes, "bytes", "captured"), met("tasks that spilled", BASE.tasksThatSpilled, "count", "captured")],
                  kids: [
                    {
                      op: "Exchange",
                      detail: `hashpartitioning(customer_id#10L, ${CAP.shufflePartitions}), ENSURE_REQUIREMENTS, [plan_id=352]`,
                      profileName: "Shuffle (orders)",
                      stage: 16,
                      captured: true,
                      weight: 0.25,
                      extraMs: Math.round(stageMs(17) * 0.06),
                      rowsOut: ordersRows,
                      metrics: [met("shuffle bytes written", ordersShuffle, "bytes", "derived"), met("shuffle records written", ordersRows, "rows", "derived"), met("shuffle partitions", CAP.shufflePartitions, "count", "captured")],
                      kids: [
                        {
                          op: "FileScan parquet",
                          detail: `[customer_id#10L,price#12] ${SILVER_ID}`,
                          profileName: "Scan parquet (orders)",
                          stage: 16,
                          weight: 0.38,
                          rowsOut: ordersRows,
                          metrics: [met("number of output rows", ordersRows, "rows", "derived"), met("size of files read", stageLine(16)?.inputBytes ?? 0, "bytes", "captured"), met("scan tasks", stageLine(16)?.tasks ?? 0, "count", "captured")],
                        },
                      ],
                    },
                  ],
                },
                {
                  op: "Sort",
                  detail: "[customer_id#13L ASC NULLS FIRST], false, 0",
                  profileName: "Sort (customers)",
                  stage: 17,
                  weight: 0.02,
                  rowsOut: custRows,
                  metrics: [met("number of output rows", custRows, "rows", "derived")],
                  kids: [
                    {
                      op: "Exchange",
                      detail: `hashpartitioning(customer_id#13L, ${CAP.shufflePartitions}), ENSURE_REQUIREMENTS, [plan_id=361]`,
                      profileName: "Shuffle (customers)",
                      stage: 15,
                      captured: true,
                      weight: 0.5,
                      extraMs: Math.round(stageMs(17) * 0.02),
                      rowsOut: custRows,
                      metrics: [met("shuffle bytes written", custShuffle, "bytes", "derived"), met("shuffle records written", custRows, "rows", "derived")],
                      kids: [
                        {
                          op: "FileScan parquet",
                          detail: "[customer_id#13L] contoso.silver.customers",
                          profileName: "Scan parquet (customers)",
                          stage: 15,
                          weight: 0.4,
                          rowsOut: custRows,
                          metrics: [met("number of output rows", custRows, "rows", "derived"), met("size of files read", stageLine(15)?.inputBytes ?? 0, "bytes", "captured")],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

const planOps: UiOp[] = [];
let planLine = 0;

function build(spec: Spec, id: string): PlanNode {
  planLine += 1;
  const node: PlanNode = { id, op: spec.op, detail: spec.detail, line: planLine, children: [] };
  planOps.push({
    id,
    profileName: spec.profileName,
    stageId: spec.stage,
    captured: !!spec.captured,
    metrics: spec.metrics,
    timeMs: Math.round(stageMs(spec.stage) * spec.weight + (spec.extraMs ?? 0)),
    spillBytes: spec.spill ?? 0,
    rowsOut: spec.rowsOut,
  });
  (spec.kids ?? []).forEach((k, i) => node.children.push(build(k, `${id}.${i}`)));
  return node;
}

/** The SQL plan of the demo query as a tree (`PlanNode`s: draw it with `PlanTree` from ../query-engine). The Exchange and SortMergeJoin lines are the capture's (`UiOp.captured`); the rest is the standard shape of this query. */
export const PLAN: PlanNode = build(PLAN_SPEC, "0");
export const OPS: readonly UiOp[] = planOps;
export const opOf = (id: string): UiOp => OPS.find((o) => o.id === id) ?? OPS[0];
export const planNodeOf = (id: string): PlanNode => {
  const walk = (n: PlanNode): PlanNode | undefined => (n.id === id ? n : n.children.map(walk).find(Boolean));
  return walk(PLAN) ?? PLAN;
};
/** The operator with the most time (MODELLED shares): the sort of the orders side, where the hot task spilled. */
export const topOperator = (): UiOp => OPS.reduce((best, o) => (o.timeMs > best.timeMs ? o : best), OPS[0]);

/* The SQL-warehouse query profile --------------------------------------------------------- */

export const QUERY_PROFILE_NOTE = "shape from the Azure Databricks docs (query profile: time per operator, rows, bytes, spill); values come from the captured run or are modelled";

export interface ProfileOverview {
  label: string;
  value: string;
  basis: Basis;
}

export const QUERY_PROFILE: { status: string; title: string; overview: readonly ProfileOverview[] } = {
  status: "FINISHED",
  title: DEMO.title,
  overview: [
    { label: "Total wall-clock duration", value: fmtMs(DEMO.wallMs), basis: "captured" },
    { label: "Aggregated task time", value: fmtMs(sum(STAGES.map((s) => s.durationMs * Math.min(s.tasks, CAP.cores)))), basis: "modelled" },
    { label: "Rows read", value: fmtCount(ordersRows + custRows), basis: "derived" },
    { label: "Bytes read", value: fmtIB(sum(STAGES.map((s) => s.inputBytes))), basis: "captured" },
    { label: "Shuffle bytes", value: fmtIB(joinRead), basis: "captured" },
    { label: "Spilled to disk", value: fmtIB(BASE.diskSpilledBytes), basis: "captured" },
  ],
};

/** The query profile's operator list (time spent, rows, spill), slowest first. Same ids as the plan. */
export const profileOps = (): UiOp[] => [...OPS].sort((a, b) => b.timeMs - a.timeMs);

/* Missions --------------------------------------------------------------------------------- */

export type MissionId = "slowest-stage" | "largest-shuffle-read" | "spilled-task" | "top-operator";

export interface Mission {
  id: MissionId;
  prompt: string;
  /** The tab where the answer is found. */
  tab: SparkUiTab;
  hint: string;
}

export const MISSIONS: readonly Mission[] = [
  { id: "slowest-stage", prompt: "Find the slowest stage.", tab: "stages", hint: "Open the Stages tab and compare the Duration column." },
  { id: "largest-shuffle-read", prompt: "Find the stage with the largest shuffle read.", tab: "stages", hint: "Look at the Shuffle Read column of the Stages tab." },
  { id: "spilled-task", prompt: "Find the task that spilled.", tab: "tasks", hint: "Open the slowest stage and read the Spill columns of its tasks." },
  { id: "top-operator", prompt: "Find the operator with the most time.", tab: "sql", hint: "Open the SQL tab or the query profile and compare the time per operator." },
];

export interface MissionAnswer {
  id: MissionId;
  tab: SparkUiTab;
  /** The row to click (see `UiPick.row`). */
  row: string;
  stageId: number;
  taskIndex?: number;
  opId?: string;
  value: string;
  explain: string;
}

/** The answers, computed from the data above (never typed): stage 17 by duration and by shuffle read, task 10 of stage 17 by spill, the orders sort by time. */
export function answerOf(id: MissionId): MissionAnswer {
  if (id === "slowest-stage") {
    const s = STAGES.reduce((b, x) => (x.durationMs > b.durationMs ? x : b), STAGES[0]);
    return { id, tab: "stages", row: String(s.id), stageId: s.id, value: fmtMs(s.durationMs), explain: `Stage ${s.id} (${ROLE_LABEL[s.role].toLowerCase()}) took ${fmtMs(s.durationMs)}, a little more than the orders scan.` };
  }
  if (id === "largest-shuffle-read") {
    const s = STAGES.reduce((b, x) => (x.shuffleReadBytes > b.shuffleReadBytes ? x : b), STAGES[0]);
    return { id, tab: "stages", row: String(s.id), stageId: s.id, value: fmtIB(s.shuffleReadBytes), explain: `Stage ${s.id} fetched ${fmtIB(s.shuffleReadBytes)} from the shuffle: both sides of the join arrive here.` };
  }
  if (id === "spilled-task") {
    const t = tasksOfStage(17).reduce((b, x) => (x.memorySpilledBytes > b.memorySpilledBytes ? x : b));
    return {
      id,
      tab: "tasks",
      row: `17:${t.index}`,
      stageId: 17,
      taskIndex: t.index,
      value: `${fmtIB(t.memorySpilledBytes)} memory · ${fmtIB(t.diskSpilledBytes)} disk`,
      explain: `Task ${t.index} of stage 17 read ${fmtCount(t.recordsRead)} records (the median task read about ${fmtCount(BASE.medianRecords)}) and spilled to disk.`,
    };
  }
  const o = topOperator();
  return { id, tab: "sql", row: o.id, stageId: o.stageId, opId: o.id, value: fmtMs(o.timeMs), explain: `${o.profileName} has the most time (a modelled share of stage ${o.stageId}); it is where the hot task spilled.` };
}

/** Is this click the mission's answer? The operator mission accepts the plan card or the query profile row. */
export function isCorrect(mission: MissionId, pick: UiPick): boolean {
  const a = answerOf(mission);
  if (pick.row !== a.row) return false;
  if (mission === "top-operator") return pick.tab === "sql" || pick.tab === "profile";
  return pick.tab === a.tab;
}

/* ══ 14.02 · Slow query triage ════════════════════════════════════════════════════════════ */

export type Diagnosis = "waiting" | "scan-bound" | "shuffle-bound" | "skewed" | "spilling";
export const DIAGNOSES: readonly Diagnosis[] = ["waiting", "scan-bound", "shuffle-bound", "skewed", "spilling"];
export const DIAGNOSIS_LABEL: Record<Diagnosis, string> = { waiting: "Waiting", "scan-bound": "Scan-bound", "shuffle-bound": "Shuffle-bound", skewed: "Skewed", spilling: "Spilling" };
/** The factory words of each branch (the inspector's checklist of 14.02). */
export const DIAGNOSIS_FACTORY: Record<Diagnosis, string> = {
  waiting: "Stuck in the customer line",
  "scan-bound": "Slow at the receiving dock",
  "shuffle-bound": "Jammed in the sorting hub",
  skewed: "One jammed station",
  spilling: "Overflowing workbenches",
};

export interface SlowProfile {
  id: string;
  title: string;
  /** What the learner is told about the query ("It was fast yesterday"). */
  story: string;
  basis: Basis;
  /** The wall-clock time split (the profile's breakdown); the wall time is their sum. */
  ms: { queue: number; start: number; compile: number; scan: number; shuffle: number; compute: number; spill: number };
  scan: { filesRead: number; filesTotal: number; bytesRead: number };
  shuffle: { bytes: number; partitions: number };
  tasks: { count: number; medianMs: number; maxMs: number };
  spill: { tasks: number; bytes: number };
}

export const profileWall = (p: SlowProfile): number => sum(Object.values(p.ms));
const waitMs = (p: SlowProfile): number => p.ms.queue + p.ms.start + p.ms.compile;
export const avgFileBytes = (p: SlowProfile): number => (p.scan.filesRead ? p.scan.bytesRead / p.scan.filesRead : 0);

const smallBase = smallFiles().baseline;
const skipQ = (layout: "clustered" | "random") => skipping().layouts[layout].queries["one-day"];

/** The five step profiles, one per diagnosis. `skewed` and the scan numbers are CAPTURED (11.01 / 11.02 / 11.04, laptop timings); the rest are MODELLED. */
export const SLOW_PROFILES: Readonly<Record<Diagnosis, SlowProfile>> = {
  waiting: {
    id: "p-waiting",
    title: "Revenue by region, Monday 08:00",
    story: "The dashboard query took 74 seconds. It ran in 9 seconds on Friday.",
    basis: "modelled",
    ms: { queue: 41_000, start: 14_000, compile: 3_200, scan: 6_000, shuffle: 4_500, compute: 5_300, spill: 0 },
    scan: { filesRead: 120, filesTotal: 120, bytesRead: 3.1 * GB },
    shuffle: { bytes: 0.8 * GB, partitions: 200 },
    tasks: { count: 200, medianMs: 900, maxMs: 1_300 },
    spill: { tasks: 0, bytes: 0 },
  },
  "scan-bound": {
    id: "p-scan",
    title: "Orders by day (the small-file landing zone)",
    story: `The query reads ${fmtCount(smallBase.before.numFiles)} files to answer a one-day question.`,
    basis: "captured",
    ms: { queue: 0, start: 0, compile: 420, scan: Math.round(smallBase.scanBefore.medianSeconds * 1000), shuffle: 350, compute: 600, spill: 0 },
    scan: { filesRead: smallBase.before.numFiles, filesTotal: smallBase.before.numFiles, bytesRead: smallBase.before.sizeInBytes },
    shuffle: { bytes: 40 * KB, partitions: 8 },
    tasks: { count: smallBase.scanBefore.tasks, medianMs: 52, maxMs: 70 },
    spill: { tasks: 0, bytes: 0 },
  },
  "shuffle-bound": {
    id: "p-shuffle",
    title: "Orders joined to a 40 MB dimension",
    story: "Most of the time goes to moving rows between machines before the join.",
    basis: "modelled",
    ms: { queue: 600, start: 0, compile: 2_100, scan: 9_000, shuffle: 58_000, compute: 11_000, spill: 0 },
    scan: { filesRead: 480, filesTotal: 480, bytesRead: 38 * GB },
    shuffle: { bytes: 36 * GB, partitions: 200 },
    tasks: { count: 200, medianMs: 3_900, maxMs: 5_100 },
    spill: { tasks: 0, bytes: 0 },
  },
  skewed: {
    id: "p-skew",
    title: "Orders joined to customers (the 11.04 run)",
    story: "Thirty-one tasks finish in a blink; the stage waits for one.",
    basis: "captured",
    ms: { queue: 0, start: 0, compile: 380, scan: 760, shuffle: 520, compute: BASE.maxTaskMs, spill: 0 },
    scan: { filesRead: 4, filesTotal: 4, bytesRead: stageLine(16)?.inputBytes ?? 0 },
    shuffle: { bytes: joinRead, partitions: CAP.shufflePartitions },
    tasks: { count: BASE.numTasks, medianMs: BASE.medianTaskMs, maxMs: BASE.maxTaskMs },
    spill: { tasks: BASE.tasksThatSpilled, bytes: BASE.diskSpilledBytes },
  },
  spilling: {
    id: "p-spill",
    title: "Customer lifetime value (a wide aggregation)",
    story: "Every task is slow and none is slower than the others.",
    basis: "modelled",
    ms: { queue: 0, start: 0, compile: 1_800, scan: 7_500, shuffle: 9_000, compute: 14_000, spill: 52_000 },
    scan: { filesRead: 300, filesTotal: 300, bytesRead: 74 * GB },
    shuffle: { bytes: 61 * GB, partitions: 64 },
    tasks: { count: 64, medianMs: 21_000, maxMs: 26_000 },
    spill: { tasks: 57, bytes: 88 * GB },
  },
};

export interface Mystery {
  id: string;
  profile: SlowProfile;
  truth: Diagnosis;
  /** The tell-tale line the explanation points at. */
  clue: string;
}

/** The three mystery profiles of the Predict step (MODELLED except where a number comes from a capture: the layout one uses the real 11.02 file counts). */
export const MYSTERY: readonly Mystery[] = [
  {
    id: "m1",
    truth: "scan-bound",
    clue: `It opened ${skipQ("random")?.filesRead ?? 100} of ${skipQ("random")?.totalFiles ?? 100} files for a one-day filter: nothing could be skipped.`,
    profile: {
      id: "m-scan",
      title: "One day of orders (an unsorted layout)",
      story: "A one-day filter takes 31 seconds.",
      basis: "modelled",
      ms: { queue: 400, start: 0, compile: 900, scan: 24_500, shuffle: 1_200, compute: 4_000, spill: 0 },
      scan: { filesRead: skipQ("random")?.filesRead ?? 100, filesTotal: skipQ("random")?.totalFiles ?? 100, bytesRead: 210 * GB },
      shuffle: { bytes: 0.4 * GB, partitions: 200 },
      tasks: { count: 100, medianMs: 6_100, maxMs: 7_400 },
      spill: { tasks: 0, bytes: 0 },
    },
  },
  {
    id: "m2",
    truth: "skewed",
    clue: "The median task took 8 seconds; the longest took 9 minutes.",
    profile: {
      id: "m-skew",
      title: "Revenue per customer, nightly",
      story: "The job sits at 199 of 200 tasks for minutes.",
      basis: "modelled",
      ms: { queue: 0, start: 0, compile: 1_500, scan: 12_000, shuffle: 14_000, compute: 540_000, spill: 0 },
      scan: { filesRead: 300, filesTotal: 300, bytesRead: 60 * GB },
      shuffle: { bytes: 52 * GB, partitions: 200 },
      tasks: { count: 200, medianMs: 8_000, maxMs: 540_000 },
      spill: { tasks: 1, bytes: 9 * GB },
    },
  },
  {
    id: "m3",
    truth: "waiting",
    clue: "Only 4 seconds ran queries; 52 seconds were queue and start-up.",
    profile: {
      id: "m-wait",
      title: "Daily KPI card, first run of the day",
      story: "The card takes a minute to load, but a refresh takes five seconds.",
      basis: "modelled",
      ms: { queue: 21_000, start: 28_000, compile: 3_000, scan: 1_800, shuffle: 600, compute: 1_600, spill: 0 },
      scan: { filesRead: 40, filesTotal: 40, bytesRead: 1.2 * GB },
      shuffle: { bytes: 0.2 * GB, partitions: 64 },
      tasks: { count: 64, medianMs: 280, maxMs: 420 },
      spill: { tasks: 0, bytes: 0 },
    },
  },
];

/** COURSE rules of thumb the decision tree uses (illustrative thresholds; the skew factor 5 is Spark's `spark.sql.adaptive.skewJoin.skewedPartitionFactor` default, the rest are teaching values). */
export const RULES = { waitingShare: 0.4, skewRatio: 5, spillTaskShare: 0.1, shuffleShare: 0.4, smallFileBytes: 32 * MB } as const;

export interface TriageNode {
  id: Diagnosis;
  question: string;
  /** The profile line that answers it. */
  evidence: (p: SlowProfile) => string;
  test: (p: SlowProfile) => boolean;
}

const pct = (x: number): string => `${Math.round(x * 100)}%`;
const ratioOf = (p: SlowProfile): number => p.tasks.maxMs / Math.max(1, p.tasks.medianMs);

/** The decision tree, in the order the lesson asks: waiting? skewed? spilling? shuffle-bound? (otherwise scan-bound). */
export const TRIAGE: readonly TriageNode[] = [
  { id: "waiting", question: "Is it waiting (queue, start-up, compile)?", evidence: (p) => `${pct(waitMs(p) / profileWall(p))} of the time before any work`, test: (p) => waitMs(p) / profileWall(p) >= RULES.waitingShare },
  { id: "skewed", question: "Is one long task holding the stage?", evidence: (p) => `longest task ${fmtMs(p.tasks.maxMs)} vs median ${fmtMs(p.tasks.medianMs)} (${ratioOf(p).toFixed(1)}×)`, test: (p) => ratioOf(p) >= RULES.skewRatio },
  { id: "spilling", question: "Are many tasks spilling to disk?", evidence: (p) => `${p.spill.tasks} of ${p.tasks.count} tasks spilled ${fmtBytes(p.spill.bytes)}`, test: (p) => p.spill.bytes > 0 && p.spill.tasks / p.tasks.count >= RULES.spillTaskShare },
  { id: "shuffle-bound", question: "Is the Exchange the biggest cost?", evidence: (p) => `${pct(p.ms.shuffle / profileWall(p))} of the time in shuffles (${fmtBytes(p.shuffle.bytes)})`, test: (p) => p.ms.shuffle / profileWall(p) >= RULES.shuffleShare },
  { id: "scan-bound", question: "Is it reading too much?", evidence: (p) => `${fmtCount(p.scan.filesRead)} of ${fmtCount(p.scan.filesTotal)} files read, ${pct(p.ms.scan / profileWall(p))} of the time scanning`, test: () => true },
];

export interface LeverLink {
  slug: string;
  lesson: string;
  title: string;
}

/** The earlier lessons that explain each lever's mechanism. */
export const LESSON_LINKS = {
  "small-files": { slug: "small-files", lesson: "11.01", title: "Small Files and OPTIMIZE" },
  "data-skipping": { slug: "data-skipping", lesson: "11.02", title: "Data Skipping" },
  "data-layout": { slug: "data-layout", lesson: "11.03", title: "Data Layout" },
  "data-skew": { slug: "data-skew", lesson: "11.04", title: "Data Skew" },
  shuffle: { slug: "shuffle", lesson: "03.04", title: "Shuffle" },
  joins: { slug: "joins", lesson: "03.05", title: "Joins" },
  aqe: { slug: "aqe", lesson: "04.03", title: "Adaptive Query Execution" },
  partitions: { slug: "partitions", lesson: "03.02", title: "Partitions" },
  "oom-spill": { slug: "oom-spill", lesson: "14.03", title: "Out of Memory and Spill" },
  "warehouse-scaling": { slug: "warehouse-scaling", lesson: "12.02", title: "Warehouse Scaling" },
} as const satisfies Record<string, LeverLink>;
export type LessonSlug = keyof typeof LESSON_LINKS;

export interface RealEvidence {
  label: string;
  before: string;
  after: string;
  source: string;
}

export interface Lever {
  id: string;
  diagnosis: Diagnosis;
  label: string;
  /** What you do. */
  steps: readonly string[];
  /** Why it works, in one line. */
  mechanism: string;
  links: readonly LessonSlug[];
  /** A captured before and after, where one exists. */
  real?: RealEvidence;
}

const realSkewAqe = skewStrategy("aqe-skew-join");
const realBroadcast = skewStrategy("broadcast");

export const LEVERS: Readonly<Record<Diagnosis, Lever>> = {
  waiting: {
    id: "capacity",
    diagnosis: "waiting",
    label: "Add capacity or keep it warm",
    steps: ["Raise the warehouse's maximum clusters, or use a serverless warehouse", "Keep the warehouse running through the morning peak", "Move heavy jobs off the shared warehouse"],
    mechanism: "The query was not slow, it was late: it waited for a cluster or a slot.",
    links: ["warehouse-scaling"],
  },
  "scan-bound": {
    id: "layout",
    diagnosis: "scan-bound",
    label: "Read less: compact small files or lay the data out for skipping",
    steps: ["OPTIMIZE to compact many small files into a few right-sized ones", "Cluster the table on the filter column so statistics can skip files", "Keep statistics on the filter columns"],
    mechanism: "Opening a file costs time, and a file whose min and max rule it out is never opened.",
    links: ["small-files", "data-skipping", "data-layout"],
    real: {
      label: "Captured: OPTIMIZE on a small-file table; a clustered vs unsorted one-day query",
      before: `${fmtCount(smallBase.before.numFiles)} files, scan ${fmtMs(smallBase.scanBefore.medianSeconds * 1000)} · unsorted: ${skipQ("random")?.filesRead ?? 100} of ${skipQ("random")?.totalFiles ?? 100} files read`,
      after: `${fmtCount(smallBase.after.numFiles)} file, scan ${fmtMs(smallBase.scanAfter.medianSeconds * 1000)} · clustered: ${skipQ("clustered")?.filesRead ?? 1} of ${skipQ("clustered")?.totalFiles ?? 99} files read`,
      source: "tuning-artifacts 11.01 and 11.02 (laptop timings: read the ratio)",
    },
  },
  "shuffle-bound": {
    id: "broadcast",
    diagnosis: "shuffle-bound",
    label: "Move less: broadcast the small side or size the partitions",
    steps: ["Broadcast the small table so the big one is not shuffled", "Let AQE coalesce the small shuffle partitions", "Filter and aggregate before the join"],
    mechanism: "Every Exchange writes and fetches the data across the network; a broadcast copies the small side instead.",
    links: ["shuffle", "joins", "aqe"],
    real: {
      label: "Captured: the same join with the small side broadcast",
      before: `stage ${fmtMs(BASE.stageDurationMs)}, ${BASE.numTasks} tasks`,
      after: `stage ${fmtMs(realBroadcast.stageDurationMs)}, ${realBroadcast.numTasks} tasks`,
      source: "tuning-artifacts 11.04 (laptop timings: read the ratio)",
    },
  },
  skewed: {
    id: "split-hot-key",
    diagnosis: "skewed",
    label: "Split the hot key",
    steps: ["Let AQE split the skewed partition (skew join)", "Salt the hot key across sub-keys", "Filter or handle NULL and placeholder keys on their own path"],
    mechanism: "A stage ends when its slowest task does; splitting the hot partition shortens that task.",
    links: ["data-skew", "aqe"],
    real: {
      label: "Captured: AQE skew join on the same join",
      before: `longest task ${fmtMs(BASE.maxTaskMs)}, median ${fmtMs(BASE.medianTaskMs)}`,
      after: `longest task ${fmtMs(realSkewAqe.maxTaskMs)}, ${realSkewAqe.numTasks} tasks`,
      source: "tuning-artifacts 11.04 (the stage itself was not faster on a 4-core laptop)",
    },
  },
  spilling: {
    id: "more-memory",
    diagnosis: "spilling",
    label: "Give each task more memory",
    steps: ["More shuffle partitions so each task holds less", "Fix skew so no task holds the hot key", "A node with more memory per core"],
    mechanism: "A task that cannot hold its data in memory writes it to disk and reads it back.",
    links: ["oom-spill", "partitions", "data-skew"],
  },
};

export interface Triage {
  diagnosis: Diagnosis;
  /** Each question asked on the way down, with the evidence and the answer. */
  path: ReadonlyArray<{ id: Diagnosis; question: string; evidence: string; answer: boolean }>;
  reasons: readonly string[];
  lever: Lever;
}

/** Walk the decision tree top to bottom; the first "yes" is the diagnosis (the last question is the default). */
export function classify(p: SlowProfile): Triage {
  const path: Array<Triage["path"][number]> = [];
  let diagnosis: Diagnosis = "scan-bound";
  for (const n of TRIAGE) {
    const answer = n.test(p);
    path.push({ id: n.id, question: n.question, evidence: n.evidence(p), answer });
    if (answer) {
      diagnosis = n.id;
      break;
    }
  }
  return { diagnosis, path, reasons: path.filter((s) => s.answer).map((s) => s.evidence), lever: LEVERS[diagnosis] };
}

export interface LeverResult {
  diagnosis: Diagnosis;
  before: SlowProfile;
  /** The profile after the lever (MODELLED; the lever's `real` evidence is captured). */
  after: SlowProfile;
  beforeMs: number;
  afterMs: number;
  speedup: number;
  lever: Lever;
}

/** Apply the matching lever to a profile (MODELLED: label before and after "modelled"; `lever.real` carries the captured evidence where there is one). */
export function applyLever(p: SlowProfile, diagnosis: Diagnosis = classify(p).diagnosis): LeverResult {
  const a: SlowProfile = { ...p, ms: { ...p.ms }, scan: { ...p.scan }, shuffle: { ...p.shuffle }, tasks: { ...p.tasks }, spill: { ...p.spill }, id: `${p.id}-fixed` };
  if (diagnosis === "waiting") {
    a.ms.queue = Math.round(p.ms.queue * 0.05);
    a.ms.start = 0;
  } else if (diagnosis === "scan-bound") {
    const small = avgFileBytes(p) < RULES.smallFileBytes && p.scan.filesTotal > 20;
    const keep = small ? smallBase.scanAfter.medianSeconds / smallBase.scanBefore.medianSeconds : Math.max(0.01, 1 / Math.max(1, p.scan.filesTotal));
    a.ms.scan = Math.round(p.ms.scan * Math.max(0.05, keep));
    a.scan.filesRead = small ? 1 : Math.max(1, Math.round(p.scan.filesTotal * keep));
    a.scan.bytesRead = Math.round(p.scan.bytesRead * (small ? 1 : keep));
    a.tasks = { count: Math.max(1, Math.round(p.tasks.count * keep)), medianMs: p.tasks.medianMs, maxMs: p.tasks.maxMs };
  } else if (diagnosis === "shuffle-bound") {
    a.ms.shuffle = Math.round(p.ms.shuffle * 0.2);
    a.shuffle.bytes = Math.round(p.shuffle.bytes * 0.1);
  } else if (diagnosis === "skewed") {
    const med = p.tasks.medianMs;
    a.ms.compute = Math.max(med, Math.round(Math.max(med * 1.6, p.ms.compute / 4)));
    a.tasks = { count: p.tasks.count + 6, medianMs: med, maxMs: Math.round(med * 1.6) };
    a.spill = { tasks: 0, bytes: 0 };
  } else {
    a.ms.spill = 0;
    a.ms.compute = Math.round(p.ms.compute * 0.8);
    a.spill = { tasks: 0, bytes: 0 };
    a.shuffle.partitions = p.shuffle.partitions * 3;
    a.tasks = { count: p.tasks.count * 3, medianMs: Math.round(p.tasks.medianMs * 0.3), maxMs: Math.round(p.tasks.maxMs * 0.3) };
  }
  const beforeMs = profileWall(p);
  const afterMs = profileWall(a);
  return { diagnosis, before: p, after: a, beforeMs, afterMs, speedup: beforeMs / Math.max(1, afterMs), lever: LEVERS[diagnosis] };
}

/* ══ 14.03 · Out of memory and spill ══════════════════════════════════════════════════════ */

/** Spark's unified memory defaults (Spark tuning docs): 300 MB reserved, `spark.memory.fraction` 0.6 of (heap − 300 MB), `spark.memory.storageFraction` 0.5 of that region. */
export const MEMORY_DEFAULTS = { reservedBytes: 300 * MB, memoryFraction: 0.6, storageFraction: 0.5 } as const;

/** The ILLUSTRATIVE executor of the lesson: an 8 GB heap and 8 task slots (not a Databricks default; Databricks sets the heap from the node type). */
export const BENCH = { heapBytes: 8 * GB, cores: 8, driverHeapBytes: 8 * GB } as const;

export interface MemoryLayout {
  heap: number;
  reserved: number;
  /** heap − reserved. */
  usable: number;
  /** The unified region M shared by execution and storage. */
  unified: number;
  /** R: the part of M where cached blocks are immune to eviction. */
  storageProtected: number;
  /** What is left for user code and metadata. */
  user: number;
}

export function memoryLayout(heapBytes: number = BENCH.heapBytes, o: { memoryFraction?: number; storageFraction?: number } = {}): MemoryLayout {
  const reserved = MEMORY_DEFAULTS.reservedBytes;
  const usable = Math.max(0, heapBytes - reserved);
  const unified = usable * (o.memoryFraction ?? MEMORY_DEFAULTS.memoryFraction);
  return { heap: heapBytes, reserved, usable, unified, storageProtected: unified * (o.storageFraction ?? MEMORY_DEFAULTS.storageFraction), user: usable - unified };
}

export interface MemoryState {
  layout: MemoryLayout;
  /** What execution holds and what storage holds. */
  executionUsed: number;
  storageUsed: number;
  /** The divider's position in bytes from the storage end of the unified region: execution grows from the other side (`executionUsed`). */
  boundary: number;
  /** Execution wanted more than it could get: this much went to disk (spill). */
  spilled: number;
  /** Cached blocks pushed out to make room (recomputed or re-read later). */
  evicted: number;
  state: "normal" | "full" | "overflowing";
}

/**
 * The sliding boundary (Spark unified memory): execution may take free storage space and evict cached blocks down to R; storage may use free execution space but never evicts
 * execution. `demand` = what the running tasks want (execution) and what the cache wants (storage).
 */
export function memoryState(layout: MemoryLayout, demand: { execution: number; storage: number }): MemoryState {
  const immune = Math.min(demand.storage, layout.storageProtected);
  const executionUsed = Math.min(demand.execution, layout.unified - immune);
  const storageUsed = Math.min(demand.storage, layout.unified - executionUsed);
  const spilled = Math.max(0, demand.execution - executionUsed);
  const evicted = Math.max(0, demand.storage - storageUsed);
  const used = executionUsed + storageUsed;
  return { layout, executionUsed, storageUsed, boundary: layout.unified - executionUsed, spilled, evicted, state: spilled > 0 ? "overflowing" : used >= layout.unified * 0.97 ? "full" : "normal" };
}

export interface PerTask {
  /** Spark gives each of N active tasks between 1/(2N) and 1/N of the execution pool. */
  min: number;
  max: number;
  pool: number;
  activeTasks: number;
}

export function perTaskMemory(layout: MemoryLayout, activeTasks: number, storageHeld = 0): PerTask {
  const pool = layout.unified - Math.min(storageHeld, layout.storageProtected);
  const n = Math.max(1, activeTasks);
  return { min: pool / (2 * n), max: pool / n, pool, activeTasks: n };
}

export interface SpillResult {
  need: number;
  perTask: number;
  spilled: boolean;
  spilledBytes: number;
  /** Share of the task's data that went to disk. */
  spilledShare: number;
  /** MODELLED: how many times slower the task runs (disk write plus read back). */
  slowdown: number;
}

/** What a task does when it needs `need` bytes but may hold `perTask`: it spills the rest (slower, never fatal by itself). Slowdown is MODELLED. */
export function spillOf(need: number, perTask: number): SpillResult {
  const spilledBytes = Math.max(0, need - perTask);
  const share = need > 0 ? spilledBytes / need : 0;
  return { need, perTask, spilled: spilledBytes > 0, spilledBytes, spilledShare: share, slowdown: 1 + 3.5 * share };
}

/** An executor dies (OOM) when something that cannot be spilled (one huge record, one huge array, a broadcast table) does not fit what the task may hold. */
export function executorOom(unspillable: number, perTask: number): boolean {
  return unspillable > perTask;
}

export type ErrorSignatureId = "max-result-size" | "broadcast-oom" | "to-pandas-oom" | "executor-oom" | "executor-lost";

export type ExecutorScenarioId = "skewed-partition" | "oversized-record";
export interface ExecutorScenario {
  id: ExecutorScenarioId;
  title: string;
  /** What one task must hold, bytes (ILLUSTRATIVE). */
  needBytes: number;
  /** Part of it that cannot spill. */
  unspillableBytes: number;
  cause: string;
  fixes: readonly string[];
  signature: ErrorSignatureId;
}

export const EXECUTOR_SCENARIOS: Readonly<Record<ExecutorScenarioId, ExecutorScenario>> = {
  "skewed-partition": {
    id: "skewed-partition",
    title: "A skewed partition",
    needBytes: 3.2 * GB,
    unspillableBytes: 0,
    cause: "One task holds the hot key's rows: it spills first, and runs long. It dies only if a single non-spillable structure outgrows its share.",
    fixes: ["Fix the skew (AQE skew join, salting)", "More shuffle partitions", "A node with more memory per core"],
    signature: "executor-oom",
  },
  "oversized-record": {
    id: "oversized-record",
    title: "One item larger than the bench",
    needBytes: 1.4 * GB,
    unspillableBytes: 1.4 * GB,
    cause: "A single row or array (a giant collect_list, an exploded blob) cannot be split across the disk: there is nothing to spill.",
    fixes: ["Do not build the giant value: aggregate differently or filter first", "Fewer concurrent tasks per executor (more memory per task)", "A node with more memory per core"],
    signature: "executor-oom",
  },
};

export type DriverScenarioId = "collect" | "broadcast" | "to-pandas";
export interface DriverScenario {
  id: DriverScenarioId;
  title: string;
  code: string;
  /** Rows involved (collect, toPandas) and the data's size in bytes (ILLUSTRATIVE: 100 bytes a row for the collect). */
  rows?: number;
  bytes: number;
  /** Where it fails when the driver is `BENCH.driverHeapBytes`: the result-size cap or the heap. */
  failsAt: "maxResultSize" | "heap";
  signature: ErrorSignatureId;
  cause: string;
  fixes: readonly string[];
}

/** `spark.driver.maxResultSize`: default 1g in the Spark configuration docs (0 = unlimited). Databricks may override it: verify. */
export const MAX_RESULT_SIZE = 1 * GB;

export const DRIVER_SCENARIOS: Readonly<Record<DriverScenarioId, DriverScenario>> = {
  collect: {
    id: "collect",
    title: "collect() on 50 million rows",
    code: "rows = spark.table('contoso.silver.orders').collect()",
    rows: 50_000_000,
    bytes: 50_000_000 * 100,
    failsAt: "maxResultSize",
    signature: "max-result-size",
    cause: "Every task sends its rows to the driver. The serialized result passes the cap before it can fill the driver's memory.",
    fixes: ["Do not collect: aggregate or filter first", "Write the result to a table and read a sample", "limit() before collect()", "Raise the cap only for a result you know fits"],
  },
  broadcast: {
    id: "broadcast",
    title: "A 4 GB broadcast",
    code: "orders.join(broadcast(customers_big), 'customer_id')",
    bytes: 4 * GB,
    failsAt: "heap",
    signature: "broadcast-oom",
    cause: "A broadcast table is collected on the driver first, then sent to every executor: the driver must hold it (and its serialized copy).",
    fixes: ["Remove the broadcast hint and let a sort-merge join run", "Keep spark.sql.autoBroadcastJoinThreshold at a size the driver can hold (default 10 MB)", "Filter the small side before broadcasting"],
  },
  "to-pandas": {
    id: "to-pandas",
    title: "toPandas() on a big table",
    code: "pdf = spark.table('contoso.silver.orders').toPandas()",
    rows: 6_000_000 * 11,
    bytes: 11 * 42 * MB * 6,
    failsAt: "heap",
    signature: "to-pandas-oom",
    cause: "toPandas() pulls the whole table into one Python process on the driver, and a pandas copy is bigger than the files on disk.",
    fixes: ["Aggregate or sample in Spark, then convert the small result", "Use the pandas API on Spark or keep the work distributed", "Write the result to a table"],
  },
};

export interface DriverOutcome {
  ok: boolean;
  where: "ok" | "maxResultSize" | "heap";
  /** What the driver would need (bytes) against the limit that stopped it. */
  needBytes: number;
  limitBytes: number;
}

/** MODELLED: does the scenario fit? The collect hits the result-size cap first (when set); then the heap (a deserialized result needs about 2× its serialized size: ILLUSTRATIVE factor). */
export function driverOutcome(id: DriverScenarioId, driverHeap: number = BENCH.driverHeapBytes, maxResult: number = MAX_RESULT_SIZE): DriverOutcome {
  const s = DRIVER_SCENARIOS[id];
  const heapLimit = memoryLayout(driverHeap).usable;
  if (id === "collect" && maxResult > 0 && s.bytes > maxResult) return { ok: false, where: "maxResultSize", needBytes: s.bytes, limitBytes: maxResult };
  const need = id === "collect" || id === "to-pandas" ? s.bytes * 2 : s.bytes * 1.5;
  return need > heapLimit ? { ok: false, where: "heap", needBytes: need, limitBytes: heapLimit } : { ok: true, where: "ok", needBytes: need, limitBytes: heapLimit };
}

export interface ErrorSignature {
  id: ErrorSignatureId;
  where: "driver" | "executor";
  /** The text as the docs or Spark print it (a STAND-IN until ../repair-artifacts has the captured one). */
  text: string;
  source: "stand-in" | "captured";
  note: string;
}

/** STAND-INS written from the Spark and Delta docs (shape, not a capture): label them "stand-in" on screen until a lesson swaps in ../repair-artifacts. */
export const ERROR_SIGNATURES: Readonly<Record<ErrorSignatureId, ErrorSignature>> = {
  "max-result-size": {
    id: "max-result-size",
    where: "driver",
    text: "org.apache.spark.SparkException: Job aborted due to stage failure: Total size of serialized results of 200 tasks (1056.1 MiB) is bigger than spark.driver.maxResultSize (1024.0 MiB)",
    source: "stand-in",
    note: "Spark's maxResultSize check (default 1g in the Spark configuration docs)",
  },
  "broadcast-oom": {
    id: "broadcast-oom",
    where: "driver",
    text: "org.apache.spark.sql.execution.OutOfMemorySparkException: Not enough memory to build and broadcast the table to all worker nodes. As a workaround, you can either disable broadcast by setting spark.sql.autoBroadcastJoinThreshold to -1 or increase the spark driver memory by setting spark.driver.memory to a higher value.",
    source: "stand-in",
    note: "message shape from the Spark source; the class name differs between versions",
  },
  "to-pandas-oom": {
    id: "to-pandas-oom",
    where: "driver",
    text: "java.lang.OutOfMemoryError: Java heap space   (or the notebook reports: The Spark driver has stopped unexpectedly and is restarting.)",
    source: "stand-in",
    note: "an out-of-memory in the driver JVM or the Python process; the second text is the Databricks notebook message (verify)",
  },
  "executor-oom": {
    id: "executor-oom",
    where: "executor",
    text: "org.apache.spark.SparkException: Job aborted due to stage failure: Task 10 in stage 17.0 failed 4 times, most recent failure: Lost task 10.3 in stage 17.0 (TID 1234) (10.139.64.6 executor 2): java.lang.OutOfMemoryError: Java heap space",
    source: "stand-in",
    note: "shape of Spark's task failure (4 attempts is spark.task.maxFailures' default)",
  },
  "executor-lost": {
    id: "executor-lost",
    where: "executor",
    text: "ExecutorLostFailure (executor 2 exited caused by one of the running tasks) Reason: Command exited with code 52",
    source: "stand-in",
    note: "a JVM that exits on OutOfMemoryError; the exit code differs by platform (verify)",
  },
};

/* ══ 14.04 · The incident queue ═══════════════════════════════════════════════════════════ */

export type IncidentId = "concurrent-append" | "schema-mismatch" | "stream-update" | "permission-denied";
export const INCIDENT_ORDER: readonly IncidentId[] = ["concurrent-append", "schema-mismatch", "stream-update", "permission-denied"];

export type Grade = "best" | "works" | "wrong";

export interface FixOption {
  id: string;
  label: string;
  grade: Grade;
  /** Why it is right or wrong, in one or two sentences. */
  why: string;
  /** What the system does after you choose it. */
  outcome: string;
  /** The run after the fix succeeds. */
  recovers: boolean;
}

export interface Incident {
  id: IncidentId;
  /** Position in the queue (0-3). */
  slot: number;
  title: string;
  /** What fired (job and time are ILLUSTRATIVE). */
  job: string;
  clock: string;
  errorClass: string;
  /** Stand-in error text (until ../repair-artifacts). */
  message: string;
  source: "stand-in" | "captured";
  /** The mechanism from an earlier lesson that raised it. */
  mechanism: string;
  lesson: { slug: string; title: string };
  /** One line the learner can say: "error → mechanism → fix". */
  summary: string;
  options: readonly FixOption[];
  /** The recovery shown once a fix that works is chosen. */
  recovery: string;
}

const NIGHTLY_NAME = NIGHTLY.name;
const NEW_COLUMN = SCHEMAS[1].columns[SCHEMAS[1].columns.length - 1].name;

export const INCIDENTS: Readonly<Record<IncidentId, Incident>> = {
  "concurrent-append": {
    id: "concurrent-append",
    slot: 0,
    title: "Nightly MERGE vs the backfill",
    job: `${NIGHTLY_NAME} · task bronze_to_silver`,
    clock: "03:12",
    errorClass: "DELTA_CONCURRENT_APPEND",
    message: "io.delta.exceptions.ConcurrentAppendException: Files were added to the root of the table by a concurrent update. Please try the operation again.",
    source: "stand-in",
    mechanism: "Two writers read the same table version and both try to commit the next one. Delta lets the second commit win only if its reads and writes do not overlap what the first changed.",
    lesson: { slug: "delta-concurrency", title: "Delta Concurrency" },
    summary: "ConcurrentAppendException → two commits raced for one version → keep their reads and writes apart, or retry.",
    recovery: `The MERGE on ${SILVER_ID} commits at the next version; the backfill commits after it. No retry is needed.`,
    options: [
      {
        id: "disjoint",
        label: "Put the date range in the MERGE condition and run the backfill on other dates",
        grade: "best",
        why: "The MERGE then reads only its own partitions, so the two commits do not overlap and both succeed.",
        outcome: "Both writers commit: two new versions appear in the log.",
        recovers: true,
      },
      {
        id: "row-level",
        label: "Turn on row-level concurrency (deletion vectors) for the table",
        grade: "best",
        why: "Databricks can resolve concurrent changes to different rows of the same files, so unrelated MERGE, UPDATE and DELETE commits stop conflicting (it has table and runtime requirements: check the docs).",
        outcome: "The commits no longer conflict on different rows.",
        recovers: true,
      },
      {
        id: "retry",
        label: "Retry the failed task",
        grade: "works",
        why: "It works if the backfill has finished by then; the race is still there tomorrow.",
        outcome: "The retry succeeds because the backfill is done: nothing changed for next time.",
        recovers: true,
      },
      {
        id: "bigger-cluster",
        label: "Give the MERGE a bigger cluster",
        grade: "wrong",
        why: "The conflict is about which files each writer read and changed, not about speed.",
        outcome: "The MERGE fails again with the same exception.",
        recovers: false,
      },
    ],
  },
  "schema-mismatch": {
    id: "schema-mismatch",
    slot: 1,
    title: "A source added a column",
    job: `${NIGHTLY_NAME} · task ingest_landing`,
    clock: "04:05",
    errorClass: "DELTA_SCHEMA_MISMATCH (a schema mismatch detected when writing to the Delta table)",
    message: `AnalysisException: A schema mismatch detected when writing to the Delta table. To enable schema migration using DataFrameWriter or DataStreamWriter, please set: '.option("mergeSchema", "true")'. New column in the data: ${NEW_COLUMN}`,
    source: "stand-in",
    mechanism: "A Delta table enforces its schema on write. The new file has a column the table's schema does not have, so the write is refused instead of silently changing the table.",
    lesson: { slug: "schema-drift", title: "Schema Drift" },
    summary: "Schema mismatch → the write does not match the table's schema → evolve it on purpose.",
    recovery: `${NEW_COLUMN} is added to ${BRONZE_ID} at the end of the schema; old rows read NULL for it.`,
    options: [
      {
        id: "merge-schema",
        label: "Write with mergeSchema (or Auto Loader's addNewColumns mode) and restart",
        grade: "best",
        why: "The new column is added on purpose, at the end of the schema; the existing columns keep their types.",
        outcome: "The write succeeds and the table gains the column.",
        recovers: true,
      },
      {
        id: "alter-table",
        label: "ALTER TABLE ADD COLUMN, then rerun",
        grade: "best",
        why: "The schema change is explicit and reviewed before the data arrives.",
        outcome: "The rerun matches the table and succeeds.",
        recovers: true,
      },
      {
        id: "select-list",
        label: "Select only the known columns in the job",
        grade: "works",
        why: "It unblocks tonight and leaves the new column out: nothing is lost in the source, but it is not loaded either.",
        outcome: "The write succeeds without the new column.",
        recovers: true,
      },
      {
        id: "overwrite-schema",
        label: "Rewrite the table with overwriteSchema",
        grade: "wrong",
        why: "It replaces the table's data and schema for one new column: far more than the problem needs.",
        outcome: "The table is rewritten; downstream readers see a different table.",
        recovers: false,
      },
    ],
  },
  "stream-update": {
    id: "stream-update",
    slot: 2,
    title: "The stream's source was rewritten",
    job: "orders_to_silver (a stream reading contoso.bronze.orders)",
    clock: "05:40",
    errorClass: "DELTA_SOURCE_TABLE_IGNORE_CHANGES (detected a data update)",
    message:
      "Detected a data update (for example part-00000-8a1f.snappy.parquet) in the source table at version 118. This is currently not supported. If this is going to happen regularly and you are okay to skip changes, set the option 'skipChangeCommits' to 'true'. If you would like the data update to be reflected, please restart this query with a fresh checkpoint directory.",
    source: "stand-in",
    mechanism: "A stream reads a Delta table's log as an append-only feed. An UPDATE, DELETE or MERGE on the source rewrites files, which the stream cannot treat as new rows.",
    lesson: { slug: "streaming-checkpoints", title: "Streaming Checkpoints" },
    summary: "“Detected a data update” → the source's files were rewritten → skip the changes, read the change feed, or start over.",
    recovery: "The stream resumes from its checkpoint and processes the new appends; the rewritten rows are handled the way the chosen fix says.",
    options: [
      {
        id: "skip-change-commits",
        label: "Set skipChangeCommits on the source and restart",
        grade: "best",
        why: "The stream ignores commits that update or delete rows and keeps reading appends. The updates do not reach the target: use it when that is acceptable.",
        outcome: "The stream restarts from its checkpoint and catches up on the appends.",
        recovers: true,
      },
      {
        id: "change-feed",
        label: "Read the source's change data feed instead",
        grade: "best",
        why: "The feed carries the updates and deletes as rows (with a change type), so the target can apply them.",
        outcome: "The stream reads inserts, updates and deletes and applies them.",
        recovers: true,
      },
      {
        id: "new-checkpoint",
        label: "Start with a new checkpoint directory",
        grade: "works",
        why: "The stream reads the table again from the start: every row is processed twice unless the sink is idempotent.",
        outcome: "The stream restarts and reprocesses the whole table.",
        recovers: true,
      },
      {
        id: "restart",
        label: "Just restart the stream",
        grade: "wrong",
        why: "The checkpoint still points at the rewritten version: the stream fails at the same commit.",
        outcome: "The stream fails again with the same message.",
        recovers: false,
      },
    ],
  },
  "permission-denied": {
    id: "permission-denied",
    slot: 3,
    title: "Denied only in the scheduled job",
    job: `${NIGHTLY_NAME} · task silver_to_gold`,
    clock: "06:30",
    errorClass: "PERMISSION_DENIED",
    message: "[PERMISSION_DENIED] User does not have USE SCHEMA on Schema 'contoso.silver'. SQLSTATE: 42501",
    source: "stand-in",
    mechanism: "A job runs as one identity: its owner, or the service principal in run_as. That identity, not you, needs every privilege on the chain: catalog, schema, table, then the storage behind it.",
    lesson: { slug: "privileges", title: "Privileges" },
    summary: "PERMISSION_DENIED in a job → the run-as identity lacks a privilege you have → grant it to that identity.",
    recovery: `${SERVICE_PRINCIPAL.name} now holds USE SCHEMA on contoso.silver; the next scheduled run reads the table.`,
    options: [
      {
        id: "grant-sp",
        label: `GRANT USE SCHEMA on contoso.silver to ${SERVICE_PRINCIPAL.name}`,
        grade: "best",
        why: "The job's identity gets exactly the privilege it was missing; nothing else changes.",
        outcome: "The next run passes the schema check.",
        recovers: true,
      },
      {
        id: "run-as-me",
        label: "Change the job to run as your own user",
        grade: "works",
        why: "It works because you hold the privileges, and ties the nightly job to a person who can leave or lose access.",
        outcome: "The run succeeds under your identity.",
        recovers: true,
      },
      {
        id: "grant-all",
        label: "Grant ALL PRIVILEGES on the catalog to all account users",
        grade: "wrong",
        why: "It opens the catalog to everyone to fix one job.",
        outcome: "The job passes and the catalog is far too open: the access review flags it.",
        recovers: false,
      },
      {
        id: "debug-notebook",
        label: "Rerun the notebook by hand to check",
        grade: "wrong",
        why: "By hand it runs as you, so it succeeds: it proves nothing about the job's identity.",
        outcome: "It works for you and the scheduled run still fails.",
        recovers: false,
      },
    ],
  },
};

export const incidentOf = (id: IncidentId): Incident => INCIDENTS[id];

export interface Recovery {
  recovers: boolean;
  grade: Grade;
  outcome: string;
  option: FixOption;
}

/** What happens when the learner picks `optionId` for an incident (best and acceptable fixes recover; a wrong one fails again). */
export function recover(id: IncidentId, optionId: string): Recovery {
  const inc = INCIDENTS[id];
  const option = inc.options.find((o) => o.id === optionId) ?? inc.options[inc.options.length - 1];
  return { recovers: option.recovers, grade: option.grade, outcome: option.outcome, option };
}

export const bestOptions = (id: IncidentId): readonly FixOption[] => INCIDENTS[id].options.filter((o) => o.grade === "best");

/** Clock times of the four alerts, in the order they arrive in the queue (ILLUSTRATIVE). */
export const QUEUE_CLOCK: Readonly<Record<IncidentId, string>> = { "concurrent-append": "03:12", "schema-mismatch": "04:05", "stream-update": "05:40", "permission-denied": "06:30" };

export interface ChainLink {
  id: string;
  /** What is checked at this link of the identity chain. */
  label: string;
  /** Real privilege or object name. */
  real: string;
  held: boolean;
}

/** 14.04 step 9: the scheduled job's identity walks the privilege chain; the interactive user holds every link, the service principal misses the schema link. */
export const PRIVILEGE_CHAIN: readonly ChainLink[] = [
  { id: "catalog", label: "Catalog", real: "USE CATALOG on contoso", held: true },
  { id: "schema", label: "Schema", real: "USE SCHEMA on contoso.silver", held: false },
  { id: "table", label: "Table", real: "SELECT on contoso.silver.orders", held: true },
  { id: "location", label: "Storage", real: `READ FILES on the external location behind it (credential ${STORAGE.credential.name})`, held: true },
];
export const RUN_AS = { job: NIGHTLY_NAME, identity: SERVICE_PRINCIPAL.name, display: SERVICE_PRINCIPAL.displayName, applicationId: SERVICE_PRINCIPAL.applicationId, user: "you (interactive notebook)" } as const;

/** Is the whole chain held? `missing` lists the links that are not (the learner's grants fill them). */
export function chainHeld(chain: readonly ChainLink[] = PRIVILEGE_CHAIN, grants: readonly string[] = []): { ok: boolean; missing: ChainLink[] } {
  const missing = chain.filter((l) => !l.held && !grants.includes(l.id));
  return { ok: missing.length === 0, missing };
}

/* ══ 14.05 · The 2 a.m. incident ══════════════════════════════════════════════════════════ */

export const STORY = {
  page: "02:07",
  staleSince: "01:10",
  /** When the source changed and when the stream stopped (ILLUSTRATIVE). */
  schemaChange: "00:42",
  streamStopped: "00:43",
  retriesOut: "01:00",
  dashboard: "Revenue overview",
  job: NIGHTLY_NAME,
  stream: "orders_bronze (Auto Loader)",
  newColumn: NEW_COLUMN,
  table: BRONZE_ID,
  gold: GOLD_ID,
  landing: LANDING.url,
  checkpoint: abfss("checkpoints", "orders_bronze/"),
  hotKey: `customer_id NULL (${Math.round(CAP.measuredShare.nullShare * 100)}%) and ${CAP.hotCustomer} (${Math.round(CAP.measuredShare.hotShare * 100)}%)`,
  idleCluster: "ad-hoc-investigation (all-purpose)",
  label: "illustrative scenario: names, times and counts are invented; the skew numbers are from the 11.04 capture",
} as const;

export type ClueTool = "job-runs" | "event-log" | "spark-ui" | "query-profile" | "lineage" | "billing";
export const CLUE_TOOLS: Readonly<Record<ClueTool, { label: string; where: string; objectId: string }>> = {
  "job-runs": { label: "Job run history", where: "Jobs → contoso-nightly → Runs", objectId: "run-timeline" },
  "event-log": { label: "Pipeline event log", where: "Lakeflow pipeline → event log", objectId: "event-roll" },
  "spark-ui": { label: "Spark UI", where: "Cluster → Spark UI → Stages", objectId: "control-screen" },
  "query-profile": { label: "Query profile", where: "Query history → query profile", objectId: "control-screen" },
  lineage: { label: "Lineage", where: "Catalog Explorer → lineage (system.access.table_lineage)", objectId: "lineage-thread" },
  billing: { label: "Billing system table", where: "system.billing.usage", objectId: "records-board" },
};

export type ChainNodeId = "schema-change" | "stream-stopped" | "retries-out" | "gold-stale" | "backfill-skew" | "idle-cluster";
export type FixId = "evolve-schema" | "repair-run" | "skew-fix" | "stop-cluster";
export const FIX_ORDER: readonly FixId[] = ["evolve-schema", "repair-run", "skew-fix", "stop-cluster"];

export interface Clue {
  id: string;
  /** The step of 14.05 that finds it. */
  step: number;
  tool: ClueTool;
  title: string;
  finding: string;
  /** Placeholder rows or lines the Inspect card shows (shape from the docs; values invented). */
  rows: readonly string[];
  reveals: ChainNodeId;
}

export const CLUES: readonly Clue[] = [
  {
    id: "run-history",
    step: 2,
    tool: "job-runs",
    title: `${NIGHTLY_NAME}: the 01:00 run failed at its first task`,
    finding: "ingest_landing failed after its retry; every task after it shows upstream failed.",
    rows: ["run 01:00  FAILED   ingest_landing  attempt 2 of 2  (retry interval 2 min)", "run 01:00  UPSTREAM_FAILED  bronze_to_silver · dq_check · silver_to_gold · refresh_views", "run 23:00 (yesterday)  SUCCEEDED"],
    reveals: "retries-out",
  },
  {
    id: "event-log",
    step: 2,
    tool: "event-log",
    title: "The pipeline's event log names the first failure",
    finding: `Auto Loader stopped at ${STORY.streamStopped}: it met a field its schema did not have.`,
    rows: ["00:43  update_progress   level=ERROR  state=FAILED", `00:43  flow_progress     ${BRONZE_ID}  FAILED`, `error: [UNKNOWN_FIELD_EXCEPTION] Encountered unknown field(s) during parsing: ${STORY.newColumn}`],
    reveals: "stream-stopped",
  },
  {
    id: "source-file",
    step: 3,
    tool: "event-log",
    title: "The first file with the new column",
    finding: `${DRIFT_FILES[3].name} (${DRIFT_FILES[3].clock}) is the first file with ${STORY.newColumn}: the source changed, not our code.`,
    rows: [`schema v0: ${SCHEMAS[0].columns.map((c) => c.name).join(", ")}`, `file record: ${DRIFT_FILES[3].record}`],
    reveals: "schema-change",
  },
  {
    id: "gold-refresh",
    step: 4,
    tool: "job-runs",
    title: "The gold table stopped refreshing at 01:10",
    finding: `${GOLD_ID} was not refreshed because the tasks before it never ran: the dashboard shows data from ${STORY.staleSince}.`,
    rows: [`${GOLD_ID}  last refresh 00:58`, `${STORY.dashboard}  reads contoso.gold.v_revenue_daily`],
    reveals: "gold-stale",
  },
  {
    id: "lineage",
    step: 6,
    tool: "lineage",
    title: "Lineage: what sits downstream of bronze.orders",
    finding: "Everything downstream of the broken table needs the missing window reloaded.",
    rows: [],
    reveals: "gold-stale",
  },
  {
    id: "backfill-stage",
    step: 7,
    tool: "spark-ui",
    title: "The backfill crawls: one task holds the stage",
    finding: `One task reads ${Math.round(BASE.maxOverMedianRecords)}× the median task's records: the hot key ${STORY.hotKey}.`,
    rows: [`stage 17: ${BASE.numTasks} tasks · median ${fmtMs(BASE.medianTaskMs)} · max ${fmtMs(BASE.maxTaskMs)} (captured, 11.04)`],
    reveals: "backfill-skew",
  },
  {
    id: "backfill-profile",
    step: 8,
    tool: "query-profile",
    title: "After the skew fix: the longest task shrinks",
    finding: `With AQE's skew join the longest task fell from ${fmtMs(BASE.maxTaskMs)} to ${fmtMs(realSkewAqe.maxTaskMs)} in the capture.`,
    rows: [`longest task ${fmtMs(BASE.maxTaskMs)} → ${fmtMs(realSkewAqe.maxTaskMs)}`, `tasks ${BASE.numTasks} → ${realSkewAqe.numTasks}`],
    reveals: "backfill-skew",
  },
  {
    id: "billing",
    step: 9,
    tool: "billing",
    title: "system.billing.usage: an all-purpose cluster ran all night",
    finding: "The same cluster id bills every hour with no job id: nobody stopped it.",
    rows: [],
    reveals: "idle-cluster",
  },
];

export interface UsageRow {
  usage_date: string;
  sku_name: string;
  billing_origin_product: "ALL_PURPOSE" | "JOBS";
  /** PLACEHOLDER quantity (illustrative). */
  usage_quantity: number;
  usage_unit: "DBU";
  usage_metadata: { cluster_id: string | null; job_id: string | null };
}

const CLUSTER_ID = "1206-021533-aq7vd2kz";
/** system.billing.usage placeholders (columns from the docs; values illustrative): the idle all-purpose cluster bills every hour with no job id. */
export const USAGE_ROWS: readonly UsageRow[] = [
  { usage_date: "2026-12-05", sku_name: "PREMIUM_ALL_PURPOSE_COMPUTE", billing_origin_product: "ALL_PURPOSE", usage_quantity: 38.4, usage_unit: "DBU", usage_metadata: { cluster_id: CLUSTER_ID, job_id: null } },
  { usage_date: "2026-12-06", sku_name: "PREMIUM_ALL_PURPOSE_COMPUTE", billing_origin_product: "ALL_PURPOSE", usage_quantity: 211.2, usage_unit: "DBU", usage_metadata: { cluster_id: CLUSTER_ID, job_id: null } },
  { usage_date: "2026-12-06", sku_name: "PREMIUM_JOBS_COMPUTE", billing_origin_product: "JOBS", usage_quantity: 41.6, usage_unit: "DBU", usage_metadata: { cluster_id: null, job_id: "1081233456789012" } },
];
/** Hourly all-purpose DBUs of the last 24 hours (ILLUSTRATIVE): a flat band from the hour the cluster was left running. */
export const IDLE_BAND: ReadonlyArray<{ hour: number; dbu: number }> = Array.from({ length: 24 }, (_, h) => ({ hour: h, dbu: h >= 3 ? 8.8 : h === 2 ? 5.2 : 0 }));

export type NodeState = "unseen" | "failed" | "restored";
export type FactoryStation = "dock" | "line" | "tower" | "counter";
export const STATION_ORDER: readonly FactoryStation[] = ["dock", "line", "tower", "counter"];
export const STATION_LABEL: Record<FactoryStation, string> = { dock: "Receiving dock (Auto Loader)", line: "The line (bronze to gold)", tower: "Dispatch tower (jobs)", counter: "Service counter and report screen" };

export interface ChainNode {
  id: ChainNodeId;
  label: string;
  /** One line of the fault. */
  fault: string;
  clock: string;
  station: FactoryStation;
  /** The fix that restores it, and the fix that makes it visible (none = visible from the start). */
  restoredBy: FixId;
  revealedBy?: FixId;
  /** The slug of the earlier lesson behind it. */
  lesson: string;
}

export const CHAIN_NODES: readonly ChainNode[] = [
  { id: "schema-change", label: "Source adds a column", fault: `${STORY.newColumn} appears in the landing files`, clock: STORY.schemaChange, station: "dock", restoredBy: "evolve-schema", lesson: "schema-drift" },
  { id: "stream-stopped", label: "Auto Loader stops", fault: "The stream fails on the unknown field", clock: STORY.streamStopped, station: "dock", restoredBy: "evolve-schema", lesson: "auto-loader" },
  { id: "retries-out", label: "Retries run out", fault: "ingest_landing fails its retry; downstream tasks are upstream failed", clock: STORY.retriesOut, station: "tower", restoredBy: "repair-run", lesson: "repair-runs" },
  { id: "gold-stale", label: "Gold stops refreshing", fault: `${GOLD_ID} is stale; the dashboard shows ${STORY.staleSince}`, clock: STORY.staleSince, station: "counter", restoredBy: "skew-fix", lesson: "st-vs-mv" },
  { id: "backfill-skew", label: "The backfill crawls", fault: `One task holds the stage: ${STORY.hotKey}`, clock: "02:40", station: "line", restoredBy: "skew-fix", revealedBy: "repair-run", lesson: "data-skew" },
  { id: "idle-cluster", label: "An idle cluster bills", fault: `${STORY.idleCluster} left running`, clock: "02:20", station: "tower", restoredBy: "stop-cluster", revealedBy: "skew-fix", lesson: "job-compute" },
];

export const CHAIN_EDGES: ReadonlyArray<readonly [ChainNodeId, ChainNodeId]> = [
  ["schema-change", "stream-stopped"],
  ["stream-stopped", "retries-out"],
  ["retries-out", "gold-stale"],
  ["gold-stale", "backfill-skew"],
  ["backfill-skew", "idle-cluster"],
];

export const nodeOf = (id: ChainNodeId): ChainNode => CHAIN_NODES.find((n) => n.id === id) ?? CHAIN_NODES[0];

export interface Fix {
  id: FixId;
  step: number;
  label: string;
  steps: readonly string[];
  restores: readonly ChainNodeId[];
  /** What comes back in the factory. */
  result: string;
}

export const FIXES: Readonly<Record<FixId, Fix>> = {
  "evolve-schema": {
    id: "evolve-schema",
    step: 5,
    label: "Evolve the schema and restart the stream",
    steps: [`Let ${STORY.newColumn} in (addNewColumns evolution or mergeSchema)`, "Restart the stream from its checkpoint: it picks up the new schema"],
    restores: ["schema-change", "stream-stopped"],
    result: "Files flow into bronze again.",
  },
  "repair-run": {
    id: "repair-run",
    step: 5,
    label: "Repair the failed run",
    steps: ["Repair run: re-run ingest_landing and the tasks after it; the tasks that succeeded keep their results"],
    restores: ["retries-out"],
    result: "The tower's tasks run again: silver and the backfill start.",
  },
  "skew-fix": {
    id: "skew-fix",
    step: 8,
    label: "Fix the skewed key in the backfill",
    steps: ["Enable AQE skew join, or handle the NULL key and customer 777 on their own path", "Check the longest task in the Spark UI"],
    restores: ["backfill-skew", "gold-stale"],
    result: "The backfill finishes, gold refreshes and the dashboard is current.",
  },
  "stop-cluster": {
    id: "stop-cluster",
    step: 9,
    label: "Stop the idle cluster and set auto-termination",
    steps: ["Terminate the all-purpose cluster", "Set auto-termination (and a cluster policy that requires it)"],
    restores: ["idle-cluster"],
    result: "The bill stops climbing.",
  },
};

/** State of every chain node given the fixes applied so far (a node is `unseen` until the fix that reveals it is applied). */
export function chainState(fixed: readonly FixId[]): Record<ChainNodeId, NodeState> {
  const done = new Set(fixed);
  return Object.fromEntries(CHAIN_NODES.map((n) => [n.id, n.revealedBy && !done.has(n.revealedBy) ? "unseen" : done.has(n.restoredBy) ? "restored" : "failed"])) as Record<ChainNodeId, NodeState>;
}

export type StationStatus = "failed" | "ok";
export interface FactoryState {
  dock: StationStatus;
  line: StationStatus;
  tower: StationStatus;
  counter: StationStatus;
  /** The dashboard's data: stale until the backfill is fixed. */
  dashboard: "stale" | "current";
  /** The bill: a spike until the idle cluster is stopped. */
  bill: "spike" | "normal";
}

/** The factory strip's state: each fix lights part of it again. The line and the counter stay failed (the stale gold) until the skew fix. */
export function factoryState(fixed: readonly FixId[]): FactoryState {
  const has = (f: FixId) => fixed.includes(f);
  return {
    dock: has("evolve-schema") ? "ok" : "failed",
    tower: has("repair-run") ? "ok" : "failed",
    line: has("skew-fix") ? "ok" : "failed",
    counter: has("skew-fix") ? "ok" : "failed",
    dashboard: has("skew-fix") ? "current" : "stale",
    bill: has("stop-cluster") ? "normal" : "spike",
  };
}

/** The tables and views downstream of the broken table (lineage, `system.access.table_lineage`): what needs the missing window reloaded, nearest first. */
export function backfillScope(from: string = "t_bronze_orders"): Array<{ id: string; label: string; full?: string; objectId: string }> {
  const seen = new Set<string>([from]);
  const out: string[] = [];
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift() as string;
    for (const e of LINEAGE_FLOW) {
      if (e.from === cur && !seen.has(e.to)) {
        seen.add(e.to);
        out.push(e.to);
        queue.push(e.to);
      }
    }
  }
  return out.map((id) => {
    const n = lineageNode(id);
    return { id, label: n?.label ?? id, full: n?.full, objectId: n?.objectId ?? "table-bay" };
  });
}

export type RcaFieldId = "detect" | "diagnose" | "fix" | "prevent";

export interface RcaField {
  id: RcaFieldId;
  label: string;
  /** The lines of the filled card. */
  lines: readonly string[];
  /** The field fills in once this fix is applied (detect is filled from the start). */
  filledAfter: FixId | null;
}

/** The RCA card (detect, diagnose, fix, prevent) of the incident: the lesson's final answer. */
export const RCA_FIELDS: readonly RcaField[] = [
  { id: "detect", label: "Detect", filledAfter: null, lines: [`${STORY.page}: paged. The ${STORY.dashboard} dashboard has shown data from ${STORY.staleSince}.`, "Gap: the failure at 01:00 raised no alert before the dashboard went stale."] },
  {
    id: "diagnose",
    label: "Diagnose",
    filledAfter: "evolve-schema",
    lines: [`${STORY.schemaChange}: the source added ${STORY.newColumn}; Auto Loader stopped at ${STORY.streamStopped}.`, `${STORY.retriesOut}: ingest_landing ran out of retries; gold never refreshed.`, `The backfill hit a skewed key (${STORY.hotKey}); an all-purpose cluster was left running.`],
  },
  { id: "fix", label: "Fix", filledAfter: "skew-fix", lines: ["Evolved the schema and restarted the stream; repaired the run.", "Skew join enabled for the backfill; gold refreshed.", "Idle cluster terminated."] },
  {
    id: "prevent",
    label: "Prevent",
    filledAfter: "stop-cluster",
    lines: ["Alert on the first failed task of the nightly job, not on the dashboard.", "Plan for schema changes: an evolution mode and a notification for new columns.", "Auto-termination on all-purpose compute, set by a cluster policy.", "Keep AQE skew join on for backfills."],
  },
];

/** Which RCA fields are filled given the fixes so far. */
export function rcaProgress(fixed: readonly FixId[]): Record<RcaFieldId, "empty" | "filled"> {
  return Object.fromEntries(RCA_FIELDS.map((f) => [f.id, f.filledAfter === null || fixed.includes(f.filledAfter) ? "filled" : "empty"])) as Record<RcaFieldId, "empty" | "filled">;
}

/** Documented behaviour the copy may state (read the source before you print one). */
export const FACTS = {
  gcRed: "The Spark UI shows GC time in red when it exceeds 10% of task time (Spark monitoring docs).",
  skewFactor: "AQE treats a partition as skewed above 5× the median size and above the byte threshold (spark.sql.adaptive.skewJoin.* defaults).",
  maxFailures: "A task is retried up to 4 attempts by default (spark.task.maxFailures).",
  unified: "Spark's unified memory: execution may evict cached blocks down to the protected region; storage never evicts execution.",
} as const;
