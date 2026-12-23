import { engine, memory, spillRun, type Attempt, type ExecutorRow, type SpillRun, type SpillRunKey, type StageDetail } from "../repair-artifacts";
import { fmtIB, GC_RED_SHARE } from "../repair-bay";

/*
 * The REAL numbers and texts of lesson 14.03, read from ../repair-artifacts (open-source Apache Spark local mode on a Windows laptop; per-task and executor metrics from the
 * Spark UI REST API). Wall-clock seconds come from that laptop and are never shown: counts, bytes and ratios only. In local mode the driver and the executor are one JVM.
 */

export { fmtIB, GC_RED_SHARE };

export const SPARK = engine().sparkVersion;
export const PROVENANCE = `captured from a real run of open-source Apache Spark ${SPARK} on a laptop; Databricks driver/executor logs and the Spark UI show more`;

const MiB = 1048576;
export const mib = (bytes: number): string => `${(bytes / MiB).toFixed(1)} MiB`;

function must<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`oom-spill: ${what} was not captured`);
  return value;
}

/* ── Step 3: spill ─────────────────────────────────────────────────────────────────────── */

export const RUN_KEYS: readonly SpillRunKey[] = ["ample", "spilling", "moreTasks"];

export interface SpillView {
  key: SpillRunKey;
  label: string;
  heapMb: number;
  memoryFraction: string;
  partitions: number;
  cores: number;
  /** The executor's unified region as the Spark UI reports it (Executors tab: Storage Memory total). */
  unified: number;
  /** Peak execution memory the executor held (OnHeapExecutionMemory). */
  executionPeak: number;
  /** The sort stage: its task count and the largest per-task peak execution memory. */
  tasks: number;
  taskPeakMax: number;
  tasksSpilled: number;
  memorySpilled: number;
  diskSpilled: number;
  /** Per task (largest): memory spilled. */
  taskSpillMax: number;
  gcMs: number;
  taskTimeMs: number;
  majorGcMs: number;
  jvmHeapPeak: number;
}

const sortStage = (run: SpillRun): StageDetail => must(run.stages.find((s) => s.taskSummary && s.numTasks > 1 && (s.taskSummary.peakExecutionMemoryBytes["1.0"] ?? 0) > 0), `the sort stage of the ${run.key} run`);

export function spillView(key: SpillRunKey): SpillView {
  const run = spillRun(key);
  const st = sortStage(run);
  const ts = must(st.taskSummary, "the task summary");
  const ex: ExecutorRow = must(run.executors[0], "the executor row");
  const peak = ex.peakMemoryMetrics;
  return {
    key,
    label: run.label,
    heapMb: run.heapMaxMb,
    memoryFraction: run.settings["spark.memory.fraction"] ?? "0.6",
    partitions: run.shufflePartitions,
    cores: run.cores,
    unified: must(ex.maxMemory, "executor maxMemory"),
    executionPeak: peak["OnHeapExecutionMemory"] ?? 0,
    tasks: st.numTasks,
    taskPeakMax: ts.peakExecutionMemoryBytes["1.0"] ?? 0,
    tasksSpilled: run.spill.tasksSpilled,
    memorySpilled: run.spill.memoryBytesSpilled,
    diskSpilled: run.spill.diskBytesSpilled,
    taskSpillMax: ts.memoryBytesSpilled["1.0"] ?? 0,
    gcMs: ex.totalGCTimeMs ?? 0,
    taskTimeMs: ex.totalDurationMs ?? 0,
    majorGcMs: peak["MajorGCTime"] ?? 0,
    jvmHeapPeak: peak["JVMHeapMemory"] ?? 0,
  };
}

export const SPILL: Readonly<Record<SpillRunKey, SpillView>> = { ample: spillView("ample"), spilling: spillView("spilling"), moreTasks: spillView("moreTasks") };

export const RUN_SHORT: Record<SpillRunKey, string> = { ample: "Ample memory", spilling: "Little memory", moreTasks: "More partitions" };
export const gcShare = (v: SpillView): number => (v.taskTimeMs > 0 ? v.gcMs / v.taskTimeMs : 0);

/* ── Step 4: executor OOM ──────────────────────────────────────────────────────────────── */

const eo = must(memory().executorOom, "the executor OOM run");
export const EXEC_OOM = {
  heapMb: must(eo.meta.heapMaxMb, "the heap of the OOM run"),
  cores: eo.meta.settings?.["spark.master"] ?? "local[2]",
  maxFailures: eo.meta.settings?.["spark.task.maxFailures"] ?? "1",
  failed: eo.oversizedPartition as Attempt,
  message: must(eo.oversizedPartition.error, "the OOM error").message,
  code: eo.oversizedPartition.code ?? "",
  jvmAlive: eo.jvmAliveAfterFailure ?? false,
  spreadOk: eo.spreadOverManyKeys?.ok ?? false,
  /** The biggest group of the 5,000-group run (the result of `max(size(rows))`). */
  spreadLargest: Number(eo.spreadOverManyKeys?.result ?? 0),
  spreadCode: eo.spreadOverManyKeys?.code ?? "",
  rows: 6_000_000,
  groups: 5000,
};

/* ── Step 5: driver OOM ────────────────────────────────────────────────────────────────── */

const mrs = must(memory().maxResultSize, "the maxResultSize run");
const tp = must(memory().toPandas, "the toPandas run");
const bo = must(memory().broadcastOom, "the forced-broadcast run");
const bt = must(memory().broadcastTimeout, "the broadcast-timeout run");
const br = must(memory().broadcastRefused, "the broadcast-hint plans");

export const DRIVER_REAL = {
  collect: {
    rows: mrs.meta.rows ?? 0,
    partitions: mrs.meta.partitions ?? 0,
    driverMemory: mrs.meta.settings?.["spark.driver.memory"] ?? "",
    cap: mrs.meta.settings?.["spark.driver.maxResultSize"] ?? "",
    message: must(mrs.collectAll.error, "the maxResultSize error").message,
    code: mrs.collectAll.code ?? "",
    limitOk: mrs.limit.ok,
    limitCode: mrs.limit.code ?? "",
    aggregateOk: mrs.aggregateFirst.ok,
    aggregateRows: Array.isArray(mrs.aggregateFirst.result) ? mrs.aggregateFirst.result.length : 0,
    aggregateCode: mrs.aggregateFirst.code ?? "",
  },
  toPandas: {
    rows: tp.meta.rows ?? 0,
    heapMb: tp.meta.heapMaxMb ?? 0,
    code: tp.toPandasAll.code ?? "",
    pythonMessage: tp.toPandasAll.error?.message ?? "",
    pythonClass: tp.toPandasAll.error?.pythonClass ?? "",
    jvmStderr: tp.jvmStderr ?? [],
    jvmAlive: tp.jvmAliveAfterFailure ?? false,
    limitOk: tp.toPandasLimit?.ok ?? false,
    limitCode: tp.toPandasLimit?.code ?? "",
    iteratorOk: tp.toLocalIterator?.ok ?? false,
    iteratorCode: tp.toLocalIterator?.code ?? "",
  },
  broadcast: {
    heapMb: bo.meta.heapMaxMb ?? 0,
    message: must(bo.forcedBroadcastBigSide.error, "the broadcast error").message,
    code: bo.forcedBroadcastBigSide.code ?? "",
    timeoutMessage: must(bt.forcedBroadcastTimeout.error, "the broadcast timeout error").message,
    timeoutCode: bt.forcedBroadcastTimeout.code ?? "",
    leftJoinHint: br.plans.hintOnPreservedSideIgnored,
  },
} as const;

/* ── Step 6: error signatures ──────────────────────────────────────────────────────────── */

export interface Signature {
  id: "executor-oom" | "max-result-size" | "to-pandas" | "broadcast-oom" | "broadcast-timeout";
  where: "driver" | "executor";
  title: string;
  /** The text as the engine printed it. */
  text: string;
  /** Where that text was seen. */
  seen: string;
  meaning: string;
  fix: string;
}

export const SIGNATURES: readonly Signature[] = [
  {
    id: "executor-oom",
    where: "executor",
    title: "A task runs out of heap",
    text: EXEC_OOM.message,
    seen: "raised to Python by the failed job; the JVM was gone afterwards",
    meaning: "One task needed more heap than it had, and what it held could not be written to disk.",
    fix: "Break the giant value up (more groups, fix the skew), give each task more memory, or run fewer tasks per executor.",
  },
  {
    id: "max-result-size",
    where: "driver",
    title: "collect() is over the result-size cap",
    text: DRIVER_REAL.collect.message,
    seen: `raised to Python; the cap was lowered to ${DRIVER_REAL.collect.cap} for this run`,
    meaning: "The serialized results of the tasks passed spark.driver.maxResultSize, so Spark aborted the job before the driver ran out of memory.",
    fix: "Do not collect the table: aggregate, filter or limit first, or write the result to a table.",
  },
  {
    id: "to-pandas",
    where: "driver",
    title: "toPandas() fills the driver's heap",
    text: DRIVER_REAL.toPandas.jvmStderr[0] ?? "java.lang.OutOfMemoryError: Java heap space",
    seen: `only in the JVM's stderr; Python saw a lost connection (${DRIVER_REAL.toPandas.pythonClass}, empty message)`,
    meaning: "The whole table was pulled into the driver's JVM and Python process, and the heap ran out.",
    fix: "Aggregate or limit in Spark first, or read it a piece at a time.",
  },
  {
    id: "broadcast-oom",
    where: "driver",
    title: "A broadcast is too big for the driver",
    text: DRIVER_REAL.broadcast.message,
    seen: "raised to Python; the hint forced the broadcast of an 8-million-row table",
    meaning: "The driver collects a broadcast table before it sends it to the executors, and it did not fit.",
    fix: "Remove the hint so Spark can choose a sort-merge join, or filter the small side first.",
  },
  {
    id: "broadcast-timeout",
    where: "driver",
    title: "A broadcast takes too long",
    text: DRIVER_REAL.broadcast.timeoutMessage,
    seen: "raised to Python; spark.sql.broadcastTimeout was lowered to 1 second for this run",
    meaning: "Building the broadcast table was slower than the timeout. This is not memory, but it looks like a broadcast failure too.",
    fix: "Remove the hint, or broadcast a smaller table.",
  },
];
