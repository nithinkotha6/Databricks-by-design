import { LANDING } from "../receiving-docks/estate";
import { BRONZE_ID, GOLD_ID, PIPELINE, SILVER_ID } from "../pipeline-line/estate";

/*
 * Dispatch Tower estate: the ONE data truth of Track 10 (10.01 jobs-dag, 10.02 job-compute, 10.03 job-triggers, 10.04 repair-runs). Typed constants and PURE
 * functions; nothing here touches React. Anything invented is labelled "illustrative" or "modelled" wherever it is shown (see ILLUSTRATIVE, MODELLED, SHAPE_NOTE).
 * Facts (run-if option names, task statuses, retries, repair behaviour, trigger options, system-table columns) come from the Azure Databricks docs.
 *
 * TASKS AND THE DAG
 *   TASK_TYPES (notebook, sql, pipeline, dbt, wheel + the API field of each) · CONTROL_TASKS (if-else, for-each) · RUN_IF / RUN_IF_ORDER (the six docs options with API
 *   value, rule, and what an unmet condition marks the task: "Upstream failed" or "Excluded") · TASK_STATUS (docs status names → ticket state) ·
 *   JobDef / JobTask / Dep (a dependency may carry an if/else outcome "true" | "false") · topoOrder(job) · layersOf(job) · descendantsOf(job, key) · taskOf(job, key)
 *   Jobs (all `JobDef`):  NIGHTLY (contoso-nightly: ingest_landing → bronze_to_silver → dq_check → check_rejects (if/else on the task value rows_rejected)
 *     → quarantine_review (true) | silver_to_gold (for each over REGIONS, false) → refresh_views → notify) · PREDICT_JOB (10.01 predict: A..H, task B fails; one task per
 *     run-if condition; PREDICT_OUTCOMES) · REPAIR_JOB (10.04: ten tasks, task 6 = gold_revenue fails) · COMPUTE_JOB (10.02: notebook/wheel tasks only, with a parallel branch)
 *   Control flow: evalCondition(cond, values) · resolveRef("{{tasks.dq_check.values.rows_rejected}}", values) · REGIONS · TASK_VALUE_CODE (dbutils snippets) · DYNAMIC_REFS
 *   Where tasks run (JobTask.runsOn): notebook / wheel tasks use JOB COMPUTE (10.02's choices); SQL (and dbt) tasks run on a SQL WAREHOUSE; pipeline tasks use the
 *   PIPELINE's own compute. So NIGHTLY is about orchestration; COMPUTE_JOB is the job the compute lesson times. Serverless compute for jobs supports notebook, Python script,
 *   dbt, Python wheel and JAR tasks (docs), not SQL tasks.
 *
 * RUNNING A JOB (pure)
 *   runDag(job, outcomes?, repairOf?) -> RunResult {tasks: Record<key, TaskRun>, order, endSec, status, values}; per task: status (docs names), start/end seconds,
 *     attempts (retries with the minimum interval), why (a sentence), iterations (for each), branch (if/else), kept (a repair run keeps it)
 *   TaskOutcome {failAttempts?: n attempts fail before success (FAILS = always) · timesOut? · durationSec? · value? · failedInputs?}: everything defaults to success
 *   statusAt(run, key, t) / runStatusAt(run, t) -> the status over time (pending → running → waiting_for_retry → final) · ticketOf(status) -> TicketState
 *   repairPlan(run, job) -> {rerun, kept, reasons, keptWrites, rerunWrites, savedSec}: unsuccessful tasks + their dependents re-run; successful independent tasks keep their outputs
 *   RetryPolicy {maxRetries, minRetryIntervalMs, retryOnTimeout?} (docs: NO backoff for task retries; the interval is the minimum between the START of the failed
 *     attempt and the next attempt) · a timeout applies to each attempt
 *   Idempotency (10.04): WRITE_MODES · rowsAfterReruns(mode, batchRows, runs) · IDEMPOTENT_NOTE
 *   Notifications: NOTIFY_EVENTS · NOTIFY_TARGETS (illustrative addresses) · notifiedTargets(run)
 *
 * COMPUTE (10.02; every number MODELLED, never a price)
 *   COMPUTE: Record<"job-cluster" | "serverless" | "all-purpose", ComputeModel> (start-up, relative DBU rate, billed while, isolation, sku, summary) · CLUSTER
 *   simulateCompute(job, kind, opts?) -> ComputeSim {spans, clusters, startupSec, makespanSec, billedSec, idleBilledSec, dbuUnits, costUnits, slowdown, profile}
 *     opts {share (one cluster for all tasks; default true), autoscale ({min, max} | false), neighbours (all-purpose only), idleAfterSec, workers}; use COMPUTE_JOB
 *   Cluster policy: ClusterPolicy / PolicyRule · JOB_POLICY · checkPolicy(policy, request) -> {allowed, violations} · OK_REQUEST · OVERSIZED_REQUEST
 *   Shapes: BILLING_ROWS (system.billing.usage placeholders) · billingRowOf(kind, quantity?) · USAGE_COLUMNS
 *
 * TRIGGERS (10.03; arrivals and run times MODELLED)
 *   TRIGGERS (the four kinds, API field names, settings) · arrivals(pattern, seed?, files?) (steady | early-batch | late-upstream | bursty: files landing 1-5 a.m.)
 *   upstreamCommits(arrivals) · simulateTrigger(cfg, arrivals, {maxConcurrent?, queue?}) -> TriggerSim {runs, wastedRuns, computeMin, busyMin, idleMin, lags, lagMin,
 *   doneByMin, meetsDeadline, leftOver} · defaultTrigger(kind) · compareTriggers(arrivals) · applyConcurrency(requests, maxConcurrent, queue) -> per request ran | queued | skipped
 *   DEADLINE_MIN (480 = the 8 a.m. reports) · clock(min) -> "HH:MM"
 *   Quartz cron: parseQuartz · firingMinutes(expr) (minute-of-day list) · describeQuartz(expr) · QUARTZ_EXAMPLES · SCHEDULE (the job's schedule block)
 *
 * SHAPES FROM THE DOCS (placeholders; say "shape from the Azure Databricks docs; values are placeholders"): jobsApiRun(run, repair?) · repairRequest(plan) ·
 *   TIMELINE_COLUMNS / timelineRowsOf(run) (system.lakeflow.job_task_run_timeline) · JOB_RUN_TIMELINE_COLUMNS · USAGE_COLUMNS
 */

export const MODELLED = "modelled";
export const ILLUSTRATIVE = "illustrative";
export const SHAPE_NOTE = "shape from the Azure Databricks docs; values are placeholders";
export const MODEL_NOTE = "Modelled: relative units for comparison, not prices and not measured start-up times.";

/* ── Task types, run-if options and statuses ──────────────────────────────────────────────── */

export type TaskType = "notebook" | "sql" | "pipeline" | "dbt" | "wheel";
export type TaskKind = TaskType | "if-else" | "for-each";
export type RunsOn = "job-compute" | "sql-warehouse" | "pipeline-compute";

export interface TaskTypeInfo {
  id: TaskType;
  label: string;
  real: string;
  apiField: string;
  runsOn: RunsOn;
  runs: string;
}

export const TASK_TYPES: Record<TaskType, TaskTypeInfo> = {
  notebook: { id: "notebook", label: "Notebook", real: "Notebook task", apiField: "notebook_task", runsOn: "job-compute", runs: "A notebook: Python, SQL, Scala or R cells" },
  sql: { id: "sql", label: "SQL", real: "SQL task", apiField: "sql_task", runsOn: "sql-warehouse", runs: "A SQL file, query, alert or dashboard, on a SQL warehouse" },
  pipeline: { id: "pipeline", label: "Pipeline", real: "Pipeline task", apiField: "pipeline_task", runsOn: "pipeline-compute", runs: "An update of a declarative pipeline (Track 09)" },
  dbt: { id: "dbt", label: "dbt", real: "dbt task", apiField: "dbt_task", runsOn: "sql-warehouse", runs: "A dbt project: dbt commands against a SQL warehouse" },
  wheel: { id: "wheel", label: "Python wheel", real: "Python wheel task", apiField: "python_wheel_task", runsOn: "job-compute", runs: "An entry point of a packaged Python wheel" },
};
export const TASK_TYPE_ORDER: readonly TaskType[] = ["notebook", "sql", "pipeline", "dbt", "wheel"];

export const CONTROL_TASKS = {
  "if-else": { label: "If/else condition", real: "If/else condition task", apiField: "condition_task", runs: "Routes the run on a boolean expression: two outcomes, true and false" },
  "for-each": { label: "For each", real: "For each task", apiField: "for_each_task", runs: "Runs one nested task once per input item, optionally in parallel" },
} as const;

export type RunIf = "ALL_SUCCESS" | "AT_LEAST_ONE_SUCCESS" | "NONE_FAILED" | "ALL_DONE" | "AT_LEAST_ONE_FAILED" | "ALL_FAILED";

export interface RunIfInfo {
  id: RunIf;
  /** The option name in the Jobs UI (docs). */
  label: string;
  rule: string;
  /** What the task is marked when the condition is NOT met. */
  unmet: "upstream_failed" | "excluded" | null;
}

export const RUN_IF: Record<RunIf, RunIfInfo> = {
  ALL_SUCCESS: { id: "ALL_SUCCESS", label: "All succeeded", rule: "All dependencies have run and succeeded (the default)", unmet: "upstream_failed" },
  AT_LEAST_ONE_SUCCESS: { id: "AT_LEAST_ONE_SUCCESS", label: "At least one succeeded", rule: "At least one dependency has succeeded", unmet: "upstream_failed" },
  NONE_FAILED: { id: "NONE_FAILED", label: "None failed", rule: "None of the dependencies failed, and at least one dependency was run", unmet: "upstream_failed" },
  ALL_DONE: { id: "ALL_DONE", label: "All done", rule: "Runs after all its dependencies have run, whatever their outcome", unmet: null },
  AT_LEAST_ONE_FAILED: { id: "AT_LEAST_ONE_FAILED", label: "At least one failed", rule: "At least one dependency failed", unmet: "excluded" },
  ALL_FAILED: { id: "ALL_FAILED", label: "All failed", rule: "All dependencies have failed", unmet: "excluded" },
};
export const RUN_IF_ORDER: readonly RunIf[] = ["ALL_SUCCESS", "AT_LEAST_ONE_SUCCESS", "NONE_FAILED", "ALL_DONE", "AT_LEAST_ONE_FAILED", "ALL_FAILED"];

/** Task run statuses, with the names the docs and the Jobs UI use. */
export type TaskStatus = "pending" | "running" | "waiting_for_retry" | "succeeded" | "failed" | "timed_out" | "upstream_failed" | "excluded" | "skipped";

/** The six ticket states of the Visual Bible plus the retry wait (`retrying`). */
export type TicketState = "waiting" | "running" | "retrying" | "succeeded" | "failed" | "upstream-failed" | "skipped";

export const TASK_STATUS: Record<TaskStatus, { label: string; ticket: TicketState; note: string }> = {
  pending: { label: "Pending", ticket: "waiting", note: "Not started: waiting for its dependencies or for compute" },
  running: { label: "Running", ticket: "running", note: "An attempt is running" },
  waiting_for_retry: { label: "Waiting for retry", ticket: "retrying", note: "An attempt failed; the next one starts after the minimum retry interval" },
  succeeded: { label: "Succeeded", ticket: "succeeded", note: "The task ran and finished without error" },
  failed: { label: "Failed", ticket: "failed", note: "The task ran and failed (after its retries, if any)" },
  timed_out: { label: "Timed out", ticket: "failed", note: "The task was stopped after reaching its timeout" },
  upstream_failed: { label: "Upstream failed", ticket: "upstream-failed", note: "Never ran: its Run if condition was not met because a dependency failed" },
  excluded: { label: "Excluded", ticket: "skipped", note: "Never ran: the condition for handling failures was not met, or the branch was not taken" },
  skipped: { label: "Skipped", ticket: "skipped", note: "Never ran" },
};

export const ticketOf = (s: TaskStatus): TicketState => TASK_STATUS[s].ticket;
export const statusLabel = (s: TaskStatus): string => TASK_STATUS[s].label;

/* ── Jobs and tasks ───────────────────────────────────────────────────────────────────────── */

export type Value = string | number | boolean;
export type CompareOp = "EQUAL_TO" | "NOT_EQUAL" | "GREATER_THAN" | "GREATER_THAN_OR_EQUAL" | "LESS_THAN" | "LESS_THAN_OR_EQUAL";
export const OP_SYMBOL: Record<CompareOp, string> = { EQUAL_TO: "==", NOT_EQUAL: "!=", GREATER_THAN: ">", GREATER_THAN_OR_EQUAL: ">=", LESS_THAN: "<", LESS_THAN_OR_EQUAL: "<=" };

export interface ConditionSpec {
  left: string;
  op: CompareOp;
  right: string;
}

/** A dependency on a task; on an if/else task it names the outcome the dependent task waits for. */
export interface Dep {
  task: string;
  outcome?: "true" | "false";
}

/** Docs: `max_retries`, `min_retry_interval_millis`, `retry_on_timeout`. Task retries have NO exponential backoff. */
export interface RetryPolicy {
  maxRetries: number;
  minRetryIntervalMs: number;
  retryOnTimeout?: boolean;
}

export interface JobTask {
  key: string;
  type: TaskKind;
  /** The type of the nested task of a for each. */
  inner?: TaskType;
  dependsOn: readonly Dep[];
  runIf: RunIf;
  /** One line: what the task runs (illustrative). */
  runs: string;
  /** Where the task runs (a for each takes its nested task's; an if/else runs nowhere). */
  runsOn: RunsOn | "none";
  /** MODELLED duration of one attempt, in seconds (a for each: of ONE iteration). */
  durationSec: number;
  /** MODELLED workers the task needs on job compute (10.02). */
  workers?: number;
  retry?: RetryPolicy;
  timeoutSeconds?: number;
  /** Tables the task writes (what a repair keeps). */
  writes?: readonly string[];
  /** The task value this task sets (`dbutils.jobs.taskValues.set`). */
  setsValue?: string;
  condition?: ConditionSpec;
  forEach?: { inputs: readonly string[]; concurrency: number; inputRef: string };
}

export interface JobDef {
  name: string;
  /** In topological order (dependencies first). */
  tasks: readonly JobTask[];
  maxConcurrentRuns: number;
  note?: string;
}

/** The regions of the for each (ILLUSTRATIVE; `region` is an illustrative column of the orders feed). */
export const REGIONS: readonly string[] = ["gulf-coast", "midcontinent", "west-coast", "southeast"];

type TaskExtras = Partial<Omit<JobTask, "key" | "type" | "dependsOn" | "runs" | "durationSec">>;

const T = (key: string, type: TaskKind, runs: string, durationSec: number, dependsOn: readonly (string | Dep)[] = [], more: TaskExtras = {}): JobTask => {
  const kind: TaskType | null = type === "if-else" ? null : type === "for-each" ? (more.inner ?? null) : type;
  return {
    key,
    type,
    dependsOn: dependsOn.map((d) => (typeof d === "string" ? { task: d } : d)),
    runIf: "ALL_SUCCESS",
    runs,
    runsOn: kind ? TASK_TYPES[kind].runsOn : "none",
    durationSec,
    ...more,
  };
};

const RETRY_ONCE: RetryPolicy = { maxRetries: 1, minRetryIntervalMs: 120_000 };

/** The nightly job of the estate: `contoso-nightly` (the 8 a.m. reports need it done). Durations MODELLED; task names illustrative. */
export const NIGHTLY: JobDef = {
  name: "contoso-nightly",
  maxConcurrentRuns: 1,
  note: "Illustrative: the nightly Synapse ETL as one Lakeflow job",
  tasks: [
    T("ingest_landing", "pipeline", `Pipeline ${PIPELINE.name}: Auto Loader reads ${LANDING.url}`, 420, [], { writes: [BRONZE_ID], retry: RETRY_ONCE }),
    T("bronze_to_silver", "sql", `MERGE INTO ${SILVER_ID} USING ${BRONZE_ID}`, 540, ["ingest_landing"], { writes: [SILVER_ID], retry: RETRY_ONCE }),
    T("dq_check", "notebook", "Counts rejected rows and sets the task value rows_rejected", 180, ["bronze_to_silver"], { setsValue: "rows_rejected", workers: 2 }),
    T("check_rejects", "if-else", "Is rows_rejected greater than 0?", 1, ["dq_check"], { condition: { left: "{{tasks.dq_check.values.rows_rejected}}", op: "GREATER_THAN", right: "0" } }),
    T("quarantine_review", "notebook", "Writes the rejected rows to a review table (true branch)", 240, [{ task: "check_rejects", outcome: "true" }], { writes: ["contoso.silver.orders_rejects"], workers: 2 }),
    T("silver_to_gold", "for-each", `For each region: INSERT OVERWRITE ${GOLD_ID} for that region (false branch)`, 300, [{ task: "check_rejects", outcome: "false" }], {
      inner: "sql",
      writes: [GOLD_ID],
      forEach: { inputs: REGIONS, concurrency: 4, inputRef: JSON.stringify(REGIONS) },
    }),
    T("refresh_views", "sql", "CREATE OR REPLACE VIEW contoso.gold.v_revenue_daily (the views Power BI reads)", 120, ["silver_to_gold"], { writes: ["contoso.gold.v_revenue_daily"] }),
    T("notify", "notebook", "Posts \"reports are ready\" (runs after either branch)", 30, ["refresh_views", "quarantine_review"], { runIf: "NONE_FAILED", workers: 1 }),
  ],
};

/** 10.01 Predict: eight tasks, B fails (PREDICT_OUTCOMES); one task per run-if condition. The answer is `runDag(PREDICT_JOB, PREDICT_OUTCOMES)`. */
export const PREDICT_JOB: JobDef = {
  name: "predict-job",
  maxConcurrentRuns: 1,
  note: "Illustrative: task names A to H",
  tasks: [
    T("A", "notebook", "Extract", 120),
    T("B", "sql", "Transform (fails in the predict)", 240, ["A"]),
    T("C", "notebook", "Enrich", 180, ["A"]),
    T("D", "sql", "Load: needs B and C (default run-if)", 120, ["B", "C"]),
    T("E", "notebook", "Publish what is ready", 90, ["B", "C"], { runIf: "AT_LEAST_ONE_SUCCESS" }),
    T("F", "notebook", "Clean up after a failure", 60, ["B"], { runIf: "AT_LEAST_ONE_FAILED" }),
    T("G", "sql", "Only when C failed", 60, ["C"], { runIf: "AT_LEAST_ONE_FAILED" }),
    T("H", "notebook", "Report whatever happened", 30, ["D", "G"], { runIf: "ALL_DONE" }),
  ],
};

/** 10.04: ten tasks, task 6 (`gold_revenue`) fails. A repair re-runs 6 and its dependents 8 and 10; 1 to 5, 7 and 9 keep their outputs. */
export const REPAIR_JOB: JobDef = {
  name: "contoso-nightly-ten",
  maxConcurrentRuns: 1,
  note: "Illustrative: a ten-task night, numbered in the order the lesson counts them",
  tasks: [
    T("ingest_orders", "pipeline", `Pipeline ${PIPELINE.name}`, 360, [], { writes: [BRONZE_ID], retry: { maxRetries: 2, minRetryIntervalMs: 120_000 } }),
    T("ingest_customers", "notebook", "Reads the customers CSV drop", 240, [], { writes: ["contoso.bronze.customers"], workers: 2 }),
    T("orders_to_silver", "sql", `MERGE INTO ${SILVER_ID}`, 480, ["ingest_orders"], { writes: [SILVER_ID] }),
    T("customers_to_silver", "sql", "MERGE INTO contoso.silver.customers", 300, ["ingest_customers"], { writes: ["contoso.silver.customers"] }),
    T("dq_check", "notebook", "Checks both silver tables", 150, ["orders_to_silver", "customers_to_silver"], { workers: 2 }),
    T("gold_revenue", "sql", `INSERT OVERWRITE ${GOLD_ID}`, 360, ["dq_check"], { writes: [GOLD_ID], retry: { maxRetries: 2, minRetryIntervalMs: 120_000 }, timeoutSeconds: 1800 }),
    T("gold_shipments", "sql", "INSERT OVERWRITE contoso.gold.fact_shipments", 330, ["dq_check"], { writes: ["contoso.gold.fact_shipments"] }),
    T("refresh_views", "sql", "CREATE OR REPLACE VIEW contoso.gold.v_revenue_daily", 90, ["gold_revenue", "gold_shipments"], { writes: ["contoso.gold.v_revenue_daily"] }),
    T("publish_extract", "wheel", "Packaged wheel: writes the shipments extract", 120, ["gold_shipments"], { workers: 1 }),
    T("notify", "notebook", "Posts \"reports are ready\"", 30, ["refresh_views", "publish_extract"], { workers: 1 }),
  ],
};

/** 10.02: the job the compute lesson times: notebook and wheel tasks only (they are the ones that choose job compute). MODELLED durations and workers. */
export const COMPUTE_JOB: JobDef = {
  name: "contoso-nightly-notebooks",
  maxConcurrentRuns: 1,
  note: "Illustrative: the notebook tasks of the night, with a parallel branch",
  tasks: [
    T("extract_api", "notebook", "Pulls the API extract into landing", 180, [], { workers: 2 }),
    T("clean_orders", "notebook", "Cleans the orders feed", 420, ["extract_api"], { workers: 4 }),
    T("clean_customers", "notebook", "Cleans the customers feed", 300, ["extract_api"], { workers: 2 }),
    T("enrich_orders", "notebook", "Joins orders with customers", 360, ["clean_orders", "clean_customers"], { workers: 4 }),
    T("publish_extract", "wheel", "Packaged wheel writes the extract", 120, ["enrich_orders"], { workers: 1 }),
  ],
};

export const JOBS: Record<string, JobDef> = { NIGHTLY, PREDICT_JOB, REPAIR_JOB, COMPUTE_JOB };

export const taskOf = (job: JobDef, key: string): JobTask => {
  const t = job.tasks.find((x) => x.key === key);
  if (!t) throw new Error(`No task ${key} in ${job.name}`);
  return t;
};

/** Task keys in a valid run order (dependencies first), stable with the definition order. Throws on a cycle or an unknown dependency. */
export function topoOrder(job: JobDef): string[] {
  const done = new Set<string>();
  const out: string[] = [];
  const rest = [...job.tasks];
  while (rest.length) {
    const i = rest.findIndex((t) => t.dependsOn.every((d) => done.has(d.task)));
    if (i < 0) throw new Error(`Cycle or unknown dependency in ${job.name}`);
    const [t] = rest.splice(i, 1);
    done.add(t.key);
    out.push(t.key);
  }
  return out;
}

/** The longest-path layer of each task (roots are layer 0): the columns of the dispatch board. */
export function layersOf(job: JobDef): Record<string, number> {
  const layer: Record<string, number> = {};
  for (const key of topoOrder(job)) {
    const t = taskOf(job, key);
    layer[key] = t.dependsOn.length ? Math.max(...t.dependsOn.map((d) => layer[d.task])) + 1 : 0;
  }
  return layer;
}

/** Every task that depends on `key`, directly or not, in run order. */
export function descendantsOf(job: JobDef, key: string): string[] {
  const out = new Set<string>();
  const walk = (k: string) => {
    for (const t of job.tasks) {
      if (t.dependsOn.some((d) => d.task === k) && !out.has(t.key)) {
        out.add(t.key);
        walk(t.key);
      }
    }
  };
  walk(key);
  return topoOrder(job).filter((k) => out.has(k));
}

/* ── Task values and conditions ───────────────────────────────────────────────────────────── */

/** `{{tasks.<task>.values.<key>}}` is the dynamic value reference of a task value. */
export const DYNAMIC_REFS = [
  { ref: "{{tasks.<task_key>.values.<key>}}", means: "A value another task set with dbutils.jobs.taskValues.set" },
  { ref: "{{job.parameters.<name>}}", means: "A job parameter" },
  { ref: "{{job.run_id}}", means: "The id of this job run" },
  { ref: "{{tasks.<task_key>.result_state}}", means: "The result state of another task run" },
] as const;

export const TASK_VALUE_CODE = {
  set: "dbutils.jobs.taskValues.set(key=\"rows_rejected\", value=rejected)",
  get: "dbutils.jobs.taskValues.get(taskKey=\"dq_check\", key=\"rows_rejected\", default=0, debugValue=0)",
} as const;

/** Task values are stored under "<task>.<key>". */
export const valueKey = (task: string, key: string): string => `${task}.${key}`;

/** Resolves `{{tasks.<task>.values.<key>}}` against the values map; any other text is returned as is. */
export function resolveRef(text: string, values: Readonly<Record<string, Value>>): Value {
  const m = /^\{\{tasks\.([\w-]+)\.values\.([\w-]+)\}\}$/.exec(text.trim());
  if (!m) return text;
  const v = values[valueKey(m[1], m[2])];
  return v === undefined ? "" : v;
}

export function evalCondition(c: ConditionSpec, values: Readonly<Record<string, Value>>): boolean {
  const a = resolveRef(c.left, values);
  const b = resolveRef(c.right, values);
  const numeric = a !== "" && b !== "" && !Number.isNaN(Number(a)) && !Number.isNaN(Number(b));
  const [x, y] = numeric ? [Number(a), Number(b)] : [String(a), String(b)];
  switch (c.op) {
    case "EQUAL_TO":
      return x === y;
    case "NOT_EQUAL":
      return x !== y;
    case "GREATER_THAN":
      return x > y;
    case "GREATER_THAN_OR_EQUAL":
      return x >= y;
    case "LESS_THAN":
      return x < y;
    case "LESS_THAN_OR_EQUAL":
      return x <= y;
  }
}

/* ── Running a job ────────────────────────────────────────────────────────────────────────── */

/** `failAttempts: FAILS` makes every attempt fail. */
export const FAILS = Number.POSITIVE_INFINITY;

export interface TaskOutcome {
  /** How many attempts fail before one succeeds (default 0; FAILS = all of them). */
  failAttempts?: number;
  /** The failed attempts hit the task's timeout (status Timed out instead of Failed). */
  timesOut?: boolean;
  /** Override the modelled duration of a successful attempt. */
  durationSec?: number;
  /** The task value the task sets (default 0 for a task with `setsValue`). */
  value?: Value;
  /** For each: the inputs whose iteration fails. */
  failedInputs?: readonly string[];
}

export const PREDICT_OUTCOMES: Readonly<Record<string, TaskOutcome>> = { B: { failAttempts: FAILS } };

export interface AttemptRun {
  n: number;
  startSec: number;
  endSec: number;
  status: "succeeded" | "failed" | "timed_out";
}

export interface TaskRun {
  key: string;
  status: TaskStatus;
  /** Seconds from the start of THIS run (a not-run task starts and ends when its dependencies are done). */
  startSec: number;
  endSec: number;
  attempts: AttemptRun[];
  /** One sentence: why the task has this status. */
  why: string;
  kept?: boolean;
  iterations?: { input: string; status: "succeeded" | "failed" }[];
  /** If/else: the outcome that was taken. */
  branch?: "true" | "false";
}

export interface RunResult {
  job: string;
  kind: "original" | "repair";
  order: string[];
  tasks: Record<string, TaskRun>;
  endSec: number;
  status: "succeeded" | "failed";
  /** Task values set during the run (keys "<task>.<key>"); a repair starts from the original run's values. */
  values: Record<string, Value>;
}

type DepClass = "ok" | "failed" | "excluded";
const classOf = (s: TaskStatus): DepClass => (s === "succeeded" ? "ok" : s === "excluded" || s === "skipped" ? "excluded" : "failed");

/** The Run if rule (docs): does the task run, and if not what is it marked? Excluded dependencies count as successful; all dependencies excluded excludes the task. */
export function evalRunIf(runIf: RunIf, deps: readonly DepClass[]): { run: boolean; otherwise: "upstream_failed" | "excluded" } {
  if (!deps.length) return { run: true, otherwise: "excluded" };
  if (deps.every((d) => d === "excluded")) return { run: false, otherwise: "excluded" };
  const ok = deps.filter((d) => d === "ok").length;
  const failed = deps.filter((d) => d === "failed").length;
  const excl = deps.length - ok - failed;
  switch (runIf) {
    case "ALL_SUCCESS":
      return { run: failed === 0, otherwise: "upstream_failed" };
    case "AT_LEAST_ONE_SUCCESS":
      return { run: ok + excl >= 1, otherwise: "upstream_failed" };
    case "NONE_FAILED":
      return { run: failed === 0 && ok >= 1, otherwise: "upstream_failed" };
    case "ALL_DONE":
      return { run: true, otherwise: "excluded" };
    case "AT_LEAST_ONE_FAILED":
      return { run: failed >= 1, otherwise: "excluded" };
    case "ALL_FAILED":
      return { run: failed === deps.length, otherwise: "excluded" };
  }
}

const reasonOf = (t: JobTask, deps: readonly { task: string; cls: DepClass; status: TaskStatus }[], run: boolean, otherwise: "upstream_failed" | "excluded"): string => {
  if (!deps.length) return "No dependencies: it starts with the run.";
  const rule = RUN_IF[t.runIf];
  const list = deps.map((d) => `${d.task} ${statusLabel(d.status).toLowerCase()}`).join(", ");
  if (deps.every((d) => d.cls === "excluded")) return `Every dependency was excluded (${list}), so it is excluded too.`;
  if (run) return `Run if "${rule.label}" is met (${list}).`;
  return `Run if "${rule.label}" is not met (${list}): marked ${statusLabel(otherwise)}.`;
};

/**
 * Runs a job on a modelled clock. `outcomes` says which tasks misbehave (everything else succeeds). With `repairOf` (a failed RunResult) it plays the REPAIR run:
 * the tasks `repairPlan` keeps carry over untouched (status as before, `kept: true`); the others re-run from second 0 of the repair with the current settings.
 */
export function runDag(job: JobDef, outcomes: Readonly<Record<string, TaskOutcome>> = {}, repairOf?: RunResult): RunResult {
  const order = topoOrder(job);
  const rerun = repairOf ? new Set(repairPlan(repairOf, job).rerun) : null;
  const tasks: Record<string, TaskRun> = {};
  const values: Record<string, Value> = repairOf ? { ...repairOf.values } : {};
  for (const key of order) {
    const t = taskOf(job, key);
    if (repairOf && rerun && !rerun.has(key)) {
      tasks[key] = { ...repairOf.tasks[key], kept: true, startSec: 0, endSec: 0, attempts: [], why: "Succeeded in the original run: not re-run, its output is kept." };
      continue;
    }
    const depInfo = t.dependsOn.map((d) => {
      const up = tasks[d.task];
      // a dependency on the branch that was not taken counts as excluded even though the if/else task itself succeeded
      const notTaken = !!d.outcome && up.branch !== undefined && up.branch !== d.outcome;
      const status: TaskStatus = notTaken ? "excluded" : up.status;
      return { task: d.task, cls: classOf(status), status, endSec: up.kept ? 0 : up.endSec };
    });
    const ready = depInfo.length ? Math.max(...depInfo.map((d) => d.endSec)) : 0;
    const verdict = evalRunIf(t.runIf, depInfo.map((d) => d.cls));
    if (!verdict.run) {
      tasks[key] = { key, status: verdict.otherwise, startSec: ready, endSec: ready, attempts: [], why: reasonOf(t, depInfo, false, verdict.otherwise) };
      continue;
    }
    tasks[key] = execute(t, outcomes[key] ?? {}, ready, values, reasonOf(t, depInfo, true, "excluded"));
    if (t.setsValue && tasks[key].status === "succeeded") values[valueKey(key, t.setsValue)] = outcomes[key]?.value ?? 0;
  }
  const ran = Object.values(tasks).filter((x) => !x.kept);
  const endSec = ran.length ? Math.max(...ran.map((x) => x.endSec)) : 0;
  const bad = Object.values(tasks).some((x) => x.status === "failed" || x.status === "timed_out" || x.status === "upstream_failed");
  return { job: job.name, kind: repairOf ? "repair" : "original", order, tasks, endSec, status: bad ? "failed" : "succeeded", values };
}

function execute(t: JobTask, o: TaskOutcome, start: number, values: Readonly<Record<string, Value>>, why: string): TaskRun {
  if (t.type === "if-else" && t.condition) {
    const branch = evalCondition(t.condition, values) ? "true" : "false";
    const end = start + t.durationSec;
    return { key: t.key, status: "succeeded", startSec: start, endSec: end, attempts: [{ n: 1, startSec: start, endSec: end, status: "succeeded" }], why: `${why} It evaluated to ${branch}.`, branch };
  }
  const maxAttempts = 1 + (t.retry?.maxRetries ?? 0);
  const failedInputs = o.failedInputs ?? [];
  const failAttempts = failedInputs.length ? FAILS : (o.failAttempts ?? 0);
  const dur = o.durationSec ?? t.durationSec;
  const batches = t.forEach ? Math.ceil(t.forEach.inputs.length / Math.max(1, t.forEach.concurrency)) : 1;
  const okSec = dur * batches;
  const attempts: AttemptRun[] = [];
  let at = start;
  for (let i = 0; i < maxAttempts; i++) {
    const fails = i < failAttempts;
    const len = fails ? (o.timesOut && t.timeoutSeconds ? t.timeoutSeconds : Math.max(5, Math.round(okSec * 0.15))) : okSec;
    attempts.push({ n: i + 1, startSec: at, endSec: at + len, status: fails ? (o.timesOut ? "timed_out" : "failed") : "succeeded" });
    if (!fails) break;
    if (o.timesOut && !t.retry?.retryOnTimeout) break;
    // docs: the interval runs from the START of the failed attempt to the start of the retry
    at = Math.max(at + len, at + (t.retry?.minRetryIntervalMs ?? 0) / 1000);
  }
  const last = attempts[attempts.length - 1];
  const run: TaskRun = { key: t.key, status: last.status, startSec: start, endSec: last.endSec, attempts, why };
  if (t.forEach) {
    run.iterations = t.forEach.inputs.map((input) => ({ input, status: failedInputs.includes(input) || last.status !== "succeeded" ? "failed" : "succeeded" }));
  }
  return run;
}

/** The status of a task at second `t` of a run: pending, then running per attempt, waiting for retry between attempts, then final. */
export function statusAt(run: RunResult, key: string, t: number): TaskStatus {
  const tr = run.tasks[key];
  if (tr.kept) return "succeeded";
  if (!tr.attempts.length) return t >= tr.endSec ? tr.status : "pending";
  if (t < tr.startSec) return "pending";
  for (let i = 0; i < tr.attempts.length; i++) {
    if (t < tr.attempts[i].endSec) return "running";
    const next = tr.attempts[i + 1];
    if (next && t < next.startSec) return "waiting_for_retry";
  }
  return tr.status;
}

export function runStatusAt(run: RunResult, t: number): Record<string, TaskStatus> {
  return Object.fromEntries(run.order.map((k) => [k, statusAt(run, k, t)]));
}

export interface RepairPlan {
  /** In run order: the unsuccessful tasks and everything that depends on them. */
  rerun: string[];
  /** Not re-run: they succeeded (or were excluded) and do not depend on a failure. */
  kept: string[];
  reasons: Record<string, "failed" | "upstream-failed" | "dependent" | "kept">;
  keptWrites: string[];
  rerunWrites: string[];
  /** MODELLED seconds of task time a repair does not spend again. */
  savedSec: number;
}

/** Docs: a repair re-runs the unsuccessful tasks and any dependent tasks; successful tasks and the tasks that depend only on them are not re-run. */
export function repairPlan(run: RunResult, job: JobDef): RepairPlan {
  const bad = run.order.filter((k) => {
    const s = run.tasks[k].status;
    return s === "failed" || s === "timed_out" || s === "upstream_failed";
  });
  const set = new Set(bad);
  for (const k of bad) for (const d of descendantsOf(job, k)) set.add(d);
  const rerun = run.order.filter((k) => set.has(k));
  const kept = run.order.filter((k) => !set.has(k));
  const reasons: RepairPlan["reasons"] = {};
  for (const k of run.order) {
    const s = run.tasks[k].status;
    reasons[k] = !set.has(k) ? "kept" : s === "failed" || s === "timed_out" ? "failed" : s === "upstream_failed" ? "upstream-failed" : "dependent";
  }
  const writes = (keys: string[]) => keys.flatMap((k) => taskOf(job, k).writes ?? []);
  const secs = (keys: string[]) => keys.reduce((n, k) => n + taskOf(job, k).durationSec, 0);
  return { rerun, kept, reasons, keptWrites: writes(kept), rerunWrites: writes(rerun), savedSec: secs(kept) };
}

/* ── Idempotency (10.04) ──────────────────────────────────────────────────────────────────── */

export type WriteMode = "append" | "merge" | "replace-where" | "txn-id";

export const WRITE_MODES: Record<WriteMode, { label: string; real: string; idempotent: boolean; sql: string; why: string }> = {
  append: { label: "Blind append", real: "INSERT INTO / mode(\"append\")", idempotent: false, sql: "INSERT INTO contoso.silver.orders SELECT * FROM batch", why: "Every re-run adds the same rows again" },
  merge: {
    label: "MERGE on the key",
    real: "MERGE INTO",
    idempotent: true,
    sql: "MERGE INTO contoso.silver.orders t USING batch s ON t.order_id = s.order_id WHEN MATCHED THEN UPDATE SET * WHEN NOT MATCHED THEN INSERT *",
    why: "The same key is updated, not added twice",
  },
  "replace-where": { label: "replaceWhere", real: "replaceWhere (selective overwrite)", idempotent: true, sql: "df.write.mode(\"overwrite\").option(\"replaceWhere\", \"order_date = '2026-12-05'\")", why: "The slice is replaced, so a re-run rewrites the same slice" },
  "txn-id": { label: "Transaction IDs", real: "txnAppId / txnVersion (idempotent Delta writes)", idempotent: true, sql: "df.write.option(\"txnAppId\", app).option(\"txnVersion\", run_id)", why: "Delta ignores a write whose application id and version it already committed" },
};
export const IDEMPOTENT_NOTE = "A repair re-runs a task from the beginning. Lakeflow Jobs does not make tasks idempotent: the task's own write decides whether a re-run is safe.";

/** Rows in the table after the task has run `runs` times with a batch of `batchRows` distinct rows (the table started empty). */
export const rowsAfterReruns = (mode: WriteMode, batchRows: number, runs: number): number => (WRITE_MODES[mode].idempotent ? (runs > 0 ? batchRows : 0) : batchRows * runs);

/* ── Notifications ────────────────────────────────────────────────────────────────────────── */

export type NotifyEvent = "on_start" | "on_success" | "on_failure" | "on_duration_warning_threshold_exceeded";

export const NOTIFY_EVENTS: readonly { id: NotifyEvent; label: string }[] = [
  { id: "on_start", label: "Start" },
  { id: "on_success", label: "Success" },
  { id: "on_failure", label: "Failure" },
  { id: "on_duration_warning_threshold_exceeded", label: "Duration warning" },
];

export interface NotifyTarget {
  id: string;
  kind: "email" | "chat" | "pager" | "webhook";
  label: string;
  /** ILLUSTRATIVE address or destination name. */
  address: string;
  events: readonly NotifyEvent[];
}

export const NOTIFY_TARGETS: readonly NotifyTarget[] = [
  { id: "email", kind: "email", label: "Email", address: "data-engineering@contoso.example", events: ["on_failure", "on_success"] },
  { id: "chat", kind: "chat", label: "Team chat", address: "destination: #data-alerts", events: ["on_failure"] },
  { id: "pager", kind: "pager", label: "Pager", address: "destination: oncall-data", events: ["on_failure", "on_duration_warning_threshold_exceeded"] },
  { id: "webhook", kind: "webhook", label: "Webhook", address: "destination: ops-webhook", events: ["on_failure"] },
];

/** The targets that fire for a finished run (job level: success or failure). */
export const notifiedTargets = (run: RunResult, targets: readonly NotifyTarget[] = NOTIFY_TARGETS): NotifyTarget[] => targets.filter((t) => t.events.includes(run.status === "succeeded" ? "on_success" : "on_failure"));

/* ── Compute (10.02): every number MODELLED ───────────────────────────────────────────────── */

export type ComputeKind = "job-cluster" | "serverless" | "all-purpose";

export interface ComputeModel {
  kind: ComputeKind;
  label: string;
  real: string;
  objectId: string;
  /** MODELLED seconds from "run starts" to "first task can start". */
  startupSec: number;
  /** MODELLED relative price of one DBU (job cluster = 1.0). Not a price list. */
  rateMult: number;
  billedWhile: "tasks" | "cluster-up" | "always-on";
  isolation: string;
  sku: string;
  summary: string;
}

export const COMPUTE: Record<ComputeKind, ComputeModel> = {
  "job-cluster": {
    kind: "job-cluster",
    label: "Hired per run",
    real: "Job cluster (jobs compute)",
    objectId: "cluster-hall",
    startupSec: 270,
    rateMult: 1,
    billedWhile: "cluster-up",
    isolation: "Dedicated to this run; created at the start and terminated at the end",
    sku: "PREMIUM_JOBS_COMPUTE",
    summary: "Created for the run, terminated when it ends: isolated, fully configurable, and you wait for it to start",
  },
  serverless: {
    kind: "serverless",
    label: "Instant crew",
    real: "Serverless compute for jobs",
    objectId: "cluster-hall",
    startupSec: 12,
    rateMult: 1.25,
    billedWhile: "tasks",
    isolation: "Managed by Databricks; no cluster to configure",
    sku: "PREMIUM_JOBS_SERVERLESS_COMPUTE",
    summary: "Compute is provided and scaled by Databricks: little start-up wait, and you give up cluster-level control",
  },
  "all-purpose": {
    kind: "all-purpose",
    label: "Standing crew",
    real: "All-purpose cluster",
    objectId: "cluster-hall",
    startupSec: 0,
    rateMult: 1.8,
    billedWhile: "always-on",
    isolation: "Shared with notebooks and other jobs on the same cluster",
    sku: "PREMIUM_ALL_PURPOSE_COMPUTE",
    summary: "Already running, shared with interactive users: no start-up, but neighbours slow it down and idle time is billed at a higher rate",
  },
};
export const COMPUTE_ORDER: readonly ComputeKind[] = ["job-cluster", "serverless", "all-purpose"];

/** The cluster the lessons use (the same workers as 01.01: `Standard_E8ds_v4`, 8 cores). DBU per node-hour is MODELLED. */
export const CLUSTER = { nodeType: "Standard_E8ds_v4", cores: 8, workers: 4, dbuPerNodeHour: 2 } as const;

export interface ComputeOpts {
  /** One job cluster for all tasks (default true) or one per task. Serverless and all-purpose ignore it. */
  share?: boolean;
  autoscale?: { min: number; max: number } | false;
  /** All-purpose only: other users on the cluster (each slows the job by 25%: MODELLED). */
  neighbours?: number;
  /** All-purpose only: idle seconds billed after the run before auto-termination (default 1800). */
  idleAfterSec?: number;
  workers?: number;
}

export interface ComputeSpan {
  key: string;
  startSec: number;
  endSec: number;
  /** Which cluster ran it (0 unless each task has its own job cluster). */
  cluster: number;
  workers: number;
}

export interface ComputeSim {
  kind: ComputeKind;
  opts: { share: boolean; neighbours: number; idleAfterSec: number; workers: number; autoscale: { min: number; max: number } | false };
  spans: ComputeSpan[];
  clusters: { id: number; startSec: number; endSec: number }[];
  startupSec: number;
  makespanSec: number;
  billedSec: number;
  idleBilledSec: number;
  dbuUnits: number;
  /** DBU units × the MODELLED relative rate. */
  costUnits: number;
  slowdown: number;
  /** Workers over time (the shared / standing cluster, or the serverless crew). */
  profile: { t0: number; t1: number; workers: number }[];
}

export const SLOWDOWN_PER_NEIGHBOUR = 0.25;

const unionSec = (spans: readonly { startSec: number; endSec: number }[]): number => {
  let total = 0;
  let end = Number.NEGATIVE_INFINITY;
  for (const s of [...spans].sort((a, b) => a.startSec - b.startSec)) {
    const from = Math.max(s.startSec, end);
    if (s.endSec > from) total += s.endSec - from;
    end = Math.max(end, s.endSec);
  }
  return total;
};

/** Models the job's cluster-bound tasks on one staffing model. Pure; use COMPUTE_JOB. */
export function simulateCompute(job: JobDef, kind: ComputeKind, o: ComputeOpts = {}): ComputeSim {
  const model = COMPUTE[kind];
  const opts = { share: o.share ?? true, neighbours: o.neighbours ?? 0, idleAfterSec: o.idleAfterSec ?? 1800, workers: o.workers ?? CLUSTER.workers, autoscale: o.autoscale ?? (false as const) };
  const slowdown = kind === "all-purpose" ? 1 + SLOWDOWN_PER_NEIGHBOUR * opts.neighbours : 1;
  const startup = model.startupSec;
  const perTask = kind === "job-cluster" && !opts.share;
  const cap = opts.autoscale ? opts.autoscale.max : opts.workers;
  const end = new Map<string, number>();
  const spans: ComputeSpan[] = [];
  for (const t of job.tasks.filter((x) => x.runsOn === "job-compute")) {
    const want = t.workers ?? 2;
    const deps = t.dependsOn.filter((d) => end.has(d.task)).map((d) => end.get(d.task) ?? 0);
    const ready = deps.length ? Math.max(...deps) : 0;
    const start = perTask ? ready + startup : ready === 0 ? startup : ready;
    const stop = start + Math.round(t.durationSec * slowdown * Math.max(1, want / cap));
    end.set(t.key, stop);
    const workers = opts.autoscale ? Math.min(opts.autoscale.max, Math.max(opts.autoscale.min, want)) : opts.workers;
    spans.push({ key: t.key, startSec: start, endSec: stop, cluster: perTask ? spans.length : 0, workers });
  }
  const makespanSec = spans.length ? Math.max(...spans.map((s) => s.endSec)) : 0;
  const hours = (s: number) => s / 3600;
  const nodeHours = (workers: number, sec: number) => (1 + workers) * CLUSTER.dbuPerNodeHour * hours(sec);
  const clusters: ComputeSim["clusters"] = [];
  const profile: ComputeSim["profile"] = [];
  let dbu = 0;
  let billed = 0;
  let idle = 0;
  if (perTask) {
    for (const s of spans) {
      const alive = startup + (s.endSec - s.startSec);
      clusters.push({ id: s.cluster, startSec: s.startSec - startup, endSec: s.endSec });
      billed += alive;
      dbu += nodeHours(s.workers, alive);
      profile.push({ t0: s.startSec, t1: s.endSec, workers: s.workers });
    }
  } else if (kind === "serverless") {
    clusters.push({ id: 0, startSec: 0, endSec: makespanSec });
    for (const s of spans) {
      billed += s.endSec - s.startSec;
      dbu += nodeHours(s.workers, s.endSec - s.startSec);
      profile.push({ t0: s.startSec, t1: s.endSec, workers: s.workers });
    }
  } else {
    const up = kind === "all-purpose" ? makespanSec + opts.idleAfterSec : makespanSec;
    clusters.push({ id: 0, startSec: 0, endSec: up });
    const floor = opts.autoscale ? opts.autoscale.min : opts.workers;
    const edges = [...new Set([0, ...spans.flatMap((s) => [s.startSec, s.endSec]), up])].sort((a, b) => a - b);
    for (let i = 0; i + 1 < edges.length; i++) {
      const [a, b] = [edges[i], edges[i + 1]];
      const live = spans.filter((s) => s.startSec < b && s.endSec > a);
      const workers = opts.autoscale ? Math.max(floor, ...live.map((s) => s.workers)) : opts.workers;
      profile.push({ t0: a, t1: b, workers });
      dbu += nodeHours(workers, b - a);
    }
    billed = up;
    idle = up - unionSec(spans);
  }
  return {
    kind,
    opts,
    spans,
    clusters,
    startupSec: startup,
    makespanSec,
    billedSec: Math.round(billed),
    idleBilledSec: Math.round(idle),
    dbuUnits: Math.round(dbu * 1000) / 1000,
    costUnits: Math.round(dbu * model.rateMult * 1000) / 1000,
    slowdown,
    profile,
  };
}

/* ── Cluster policies ─────────────────────────────────────────────────────────────────────── */

export type PolicyRule =
  | { type: "fixed"; value: string | number | boolean; hidden?: boolean }
  | { type: "allowlist"; values: readonly (string | number)[]; defaultValue?: string | number }
  | { type: "range"; minValue?: number; maxValue?: number; defaultValue?: number }
  | { type: "unlimited"; defaultValue?: string | number | boolean }
  | { type: "forbidden" };

export interface ClusterPolicy {
  name: string;
  definition: Readonly<Record<string, PolicyRule>>;
}

/** A job-cluster policy in the policy-definition format (rule types from the docs: fixed, allowlist, range, unlimited, forbidden). Name and limits ILLUSTRATIVE. */
export const JOB_POLICY: ClusterPolicy = {
  name: "contoso-etl-jobs",
  definition: {
    spark_version: { type: "unlimited", defaultValue: "auto:latest-lts" },
    node_type_id: { type: "allowlist", values: ["Standard_E8ds_v4", "Standard_E16ds_v4"], defaultValue: "Standard_E8ds_v4" },
    "autoscale.min_workers": { type: "range", minValue: 1, maxValue: 4, defaultValue: 2 },
    "autoscale.max_workers": { type: "range", minValue: 2, maxValue: 8, defaultValue: 4 },
    "custom_tags.team": { type: "fixed", value: "data-engineering" },
  },
};

export type ClusterRequest = Readonly<Record<string, string | number | boolean>>;
export const OK_REQUEST: ClusterRequest = { spark_version: "auto:latest-lts", node_type_id: "Standard_E8ds_v4", "autoscale.min_workers": 2, "autoscale.max_workers": 6, "custom_tags.team": "data-engineering" };
export const OVERSIZED_REQUEST: ClusterRequest = { spark_version: "auto:latest-lts", node_type_id: "Standard_E64ds_v4", "autoscale.min_workers": 2, "autoscale.max_workers": 40, "custom_tags.team": "data-engineering" };

export interface PolicyViolation {
  attribute: string;
  rule: string;
  requested: string;
}

export function checkPolicy(policy: ClusterPolicy, request: ClusterRequest): { allowed: boolean; violations: PolicyViolation[] } {
  const violations: PolicyViolation[] = [];
  for (const [attribute, rule] of Object.entries(policy.definition)) {
    const v = request[attribute];
    const requested = v === undefined ? "(not set)" : String(v);
    if (rule.type === "fixed" && v !== undefined && v !== rule.value) violations.push({ attribute, rule: `fixed: ${String(rule.value)}`, requested });
    if (rule.type === "allowlist" && v !== undefined && !rule.values.includes(v as string | number)) violations.push({ attribute, rule: `allowlist: ${rule.values.join(", ")}`, requested });
    if (rule.type === "range" && typeof v === "number" && ((rule.maxValue !== undefined && v > rule.maxValue) || (rule.minValue !== undefined && v < rule.minValue))) {
      violations.push({ attribute, rule: `range: ${rule.minValue ?? "…"} to ${rule.maxValue ?? "…"}`, requested });
    }
    if (rule.type === "forbidden" && v !== undefined) violations.push({ attribute, rule: "forbidden", requested });
  }
  return { allowed: violations.length === 0, violations };
}

/* ── system.billing.usage (shape from the docs; values placeholders) ──────────────────────── */

export const USAGE_COLUMNS = ["record_id", "workspace_id", "sku_name", "usage_start_time", "usage_end_time", "usage_date", "usage_unit", "usage_quantity", "usage_metadata", "identity_metadata", "billing_origin_product", "record_type"] as const;

export interface UsageRow {
  record_id: string;
  workspace_id: string;
  sku_name: string;
  usage_date: string;
  usage_unit: "DBU";
  /** PLACEHOLDER (modelled) quantity. */
  usage_quantity: number;
  usage_metadata: { cluster_id: string | null; job_id: string | null; job_run_id: string | null; node_type: string | null };
  billing_origin_product: "JOBS" | "ALL_PURPOSE";
  record_type: "ORIGINAL";
}

const JOB_ID = "1081233456789012";
const RUN_ID = "420001230045678";
const CLUSTER_ID = "1205-030012-abcd1234";

/** One placeholder usage row per compute type for the same nightly run: only job compute and serverless carry job_id and job_run_id (docs: not populated for all-purpose compute). */
export function billingRowOf(kind: ComputeKind, quantity = 0): UsageRow {
  const base = { record_id: `00000000-0000-0000-0000-00000000000${COMPUTE_ORDER.indexOf(kind) + 1}`, workspace_id: "1234567890123456", usage_date: "2026-12-05", usage_unit: "DBU" as const, usage_quantity: quantity, record_type: "ORIGINAL" as const, sku_name: COMPUTE[kind].sku };
  if (kind === "job-cluster") return { ...base, usage_metadata: { cluster_id: CLUSTER_ID, job_id: JOB_ID, job_run_id: RUN_ID, node_type: CLUSTER.nodeType }, billing_origin_product: "JOBS" };
  if (kind === "serverless") return { ...base, usage_metadata: { cluster_id: null, job_id: JOB_ID, job_run_id: RUN_ID, node_type: null }, billing_origin_product: "JOBS" };
  return { ...base, usage_metadata: { cluster_id: CLUSTER_ID, job_id: null, job_run_id: null, node_type: CLUSTER.nodeType }, billing_origin_product: "ALL_PURPOSE" };
}
export const BILLING_ROWS: readonly UsageRow[] = COMPUTE_ORDER.map((k) => billingRowOf(k));

/* ── Triggers (10.03) ─────────────────────────────────────────────────────────────────────── */

export type TriggerKind = "scheduled" | "file-arrival" | "table-update" | "continuous";
export const TRIGGER_ORDER: readonly TriggerKind[] = ["scheduled", "file-arrival", "table-update", "continuous"];

export const TRIGGERS: Record<TriggerKind, { label: string; real: string; objectId: string; apiField: string; settings: readonly string[]; blurb: string }> = {
  scheduled: {
    label: "Clock tower",
    real: "Scheduled trigger (cron)",
    objectId: "clock-tower",
    apiField: "schedule { quartz_cron_expression, timezone_id, pause_status }",
    settings: ["Quartz cron expression", "Timezone"],
    blurb: "Starts a run at the times the cron expression says, whether or not there is new data",
  },
  "file-arrival": {
    label: "Doorbell",
    real: "File arrival trigger",
    objectId: "doorbell",
    apiField: "trigger.file_arrival { url, min_time_between_triggers_seconds, wait_after_last_change_seconds }",
    settings: ["Storage location (external location or volume)", "Minimum time between triggers", "Wait after last change"],
    blurb: "Starts a run when new files arrive in a Unity Catalog volume or external location",
  },
  "table-update": {
    label: "Ledger watcher",
    real: "Table update trigger",
    objectId: "ledger-watcher",
    apiField: "trigger.table_update { table_names, condition, min_time_between_triggers_seconds, wait_after_last_change_seconds }",
    settings: ["Tables", "Any or all tables updated", "Minimum time between triggers", "Wait after last change"],
    blurb: "Starts a run when a monitored table is updated",
  },
  continuous: {
    label: "Loop sign",
    real: "Continuous trigger",
    objectId: "loop-sign",
    apiField: "continuous { pause_status }",
    settings: ["Task retry mode"],
    blurb: "Keeps one run going: when it ends a new one starts (a delay of less than 60 seconds)",
  },
};

/** The job's schedule block (ILLUSTRATIVE values; field names from the Jobs API). */
export const SCHEDULE = { quartz_cron_expression: "0 0 3 * * ?", timezone_id: "America/Chicago", pause_status: "UNPAUSED" } as const;

/** 8:00 a.m., when the reports are read. */
export const DEADLINE_MIN = 480;
export const DAY_MIN = 1440;
/** MODELLED: a run costs this many minutes of compute on top of the files it processes. */
export const RUN_BASE_MIN = 8;
export const RUN_PER_FILE_MIN = 0.5;
/** Docs: file arrival triggers make a best effort to check for new files every minute. */
export const CHECK_MIN = 1;
/** MODELLED: a continuous job's delay from arrival to processed. */
export const CONTINUOUS_LAG_MIN = 1.5;

export const runMinutes = (files: number): number => RUN_BASE_MIN + RUN_PER_FILE_MIN * files;

export type ArrivalPatternId = "steady" | "early-batch" | "late-upstream" | "bursty";
export const ARRIVAL_PATTERNS: Record<ArrivalPatternId, { label: string; blurb: string }> = {
  steady: { label: "Steady", blurb: "Files trickle in between 1 and 5 a.m." },
  "early-batch": { label: "Early batch", blurb: "Everything lands by about 2 a.m." },
  "late-upstream": { label: "Late upstream", blurb: "The upstream job is late: files land after 4 a.m." },
  bursty: { label: "Three bursts", blurb: "Three batches: about 1:15, 2:50 and 4:30 a.m." },
};
export const ARRIVAL_ORDER: readonly ArrivalPatternId[] = ["steady", "early-batch", "late-upstream", "bursty"];

export interface Arrival {
  id: number;
  name: string;
  /** Minutes after midnight. */
  minute: number;
}

const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** A deterministic set of file arrivals (ILLUSTRATIVE: Qlik Replicate change files landing in the landing zone). Sorted by minute. */
export function arrivals(pattern: ArrivalPatternId, seed = 7, files = 12): Arrival[] {
  const rand = rng(seed * 101 + pattern.length);
  const minutes: number[] = [];
  for (let i = 0; i < files; i++) {
    if (pattern === "steady") minutes.push(60 + ((i + rand()) / files) * 240);
    else if (pattern === "early-batch") minutes.push(62 + rand() * 58);
    else if (pattern === "late-upstream") minutes.push(250 + rand() * 40);
    else minutes.push([75, 170, 270][i % 3] + rand() * 9);
  }
  return minutes
    .map((m) => Math.round(m * 10) / 10)
    .sort((a, b) => a - b)
    .map((minute, i) => ({ id: i + 1, name: `orders_chg_${String(i + 1).padStart(4, "0")}.json`, minute }));
}

/** The upstream table's commits (ILLUSTRATIVE): one commit per burst of files (a gap of more than 20 minutes starts a new one), 6 minutes after the last file. */
export function upstreamCommits(arr: readonly Arrival[], lagMin = 6): { minute: number; files: number }[] {
  const out: { minute: number; files: number }[] = [];
  let group: Arrival[] = [];
  const flush = () => {
    if (group.length) out.push({ minute: group[group.length - 1].minute + lagMin, files: group.length });
    group = [];
  };
  for (const a of arr) {
    if (group.length && a.minute - group[group.length - 1].minute > 20) flush();
    group.push(a);
  }
  flush();
  return out;
}

export interface TriggerConfig {
  kind: TriggerKind;
  /** Scheduled: a Quartz cron expression (default SCHEDULE's). */
  cron?: string;
  /** File arrival and table update. */
  waitAfterLastChangeSec?: number;
  minTimeBetweenTriggersSec?: number;
}

export interface TriggerRun {
  startMin: number;
  endMin: number;
  files: number;
  /** A run with no new data: it spent compute and produced nothing. */
  wasted: boolean;
  /** Minutes the run waited in the queue (max concurrent runs). */
  queuedMin?: number;
  skipped?: boolean;
}

export interface TriggerSim {
  kind: TriggerKind;
  runs: TriggerRun[];
  wastedRuns: number;
  usefulRuns: number;
  /** Total compute minutes (continuous: the whole day). */
  computeMin: number;
  busyMin: number;
  idleMin: number;
  /** Per file: minutes from landing to processed (a file left for the next day counts to the next firing). */
  lags: number[];
  lagMin: { avg: number; max: number };
  /** Minute of the day when the last file was processed (past 1440 = the next day). */
  doneByMin: number;
  meetsDeadline: boolean;
  /** Files that waited for the next day's run. */
  leftOver: number;
}

/** Default config per kind: the 3 a.m. schedule; file arrival and table update with a 5-minute wait after the last change; continuous. */
export const defaultTrigger = (kind: TriggerKind): TriggerConfig =>
  kind === "scheduled" ? { kind, cron: SCHEDULE.quartz_cron_expression } : kind === "continuous" ? { kind } : { kind, waitAfterLastChangeSec: 300, minTimeBetweenTriggersSec: 0 };

interface Evt {
  minute: number;
  files: number;
}

/** File arrival and table update: debounce (wait after last change) and cooldown (minimum time between triggers, after the previous run completes). */
function reactiveRuns(events: readonly Evt[], waitMin: number, gapMin: number): TriggerRun[] {
  const runs: TriggerRun[] = [];
  let prevEnd = Number.NEGATIVE_INFINITY;
  let i = 0;
  while (i < events.length) {
    const fireOf = (k: number) => Math.max(events[k].minute + CHECK_MIN + waitMin, prevEnd + gapMin);
    let j = i;
    while (j + 1 < events.length && events[j + 1].minute <= fireOf(j)) j++;
    const files = events.slice(i, j + 1).reduce((n, e) => n + e.files, 0);
    const start = fireOf(j);
    const end = start + runMinutes(files);
    runs.push({ startMin: start, endMin: end, files, wasted: false });
    prevEnd = end;
    i = j + 1;
  }
  return runs;
}

const r1 = (n: number): number => Math.round(n * 10) / 10;

export function simulateTrigger(cfg: TriggerConfig, arr: readonly Arrival[], opts: { maxConcurrent?: number; queue?: boolean } = {}): TriggerSim {
  const lags: number[] = [];
  const fire = firingMinutes(cfg.cron ?? SCHEDULE.quartz_cron_expression);
  let runs: TriggerRun[] = [];
  let leftOver = 0;
  let computeMin = 0;
  let busy = 0;
  if (cfg.kind === "continuous") {
    lags.push(...arr.map(() => CONTINUOUS_LAG_MIN));
    busy = arr.length * RUN_PER_FILE_MIN;
    computeMin = DAY_MIN;
    runs = [{ startMin: 0, endMin: DAY_MIN, files: arr.length, wasted: false }];
  } else if (cfg.kind === "scheduled") {
    let seen = 0;
    const raw = fire.map((m) => {
      const fresh = Math.max(0, arr.filter((a) => a.minute <= m).length - seen);
      seen += fresh;
      return { m, fresh };
    });
    const requests = raw.map((q) => ({ at: q.m, dur: runMinutes(q.fresh) }));
    const outcomes = applyConcurrency(requests, opts.maxConcurrent ?? 1, opts.queue ?? true);
    // a skipped run leaves its files for the next run that does start
    let carry = 0;
    raw.forEach((q, i) => {
      const o = outcomes[i];
      if (o.outcome === "skipped") {
        carry += q.fresh;
        runs.push({ startMin: q.m, endMin: q.m, files: 0, wasted: false, skipped: true });
        return;
      }
      const files = q.fresh + carry;
      carry = 0;
      const start = o.startMin ?? q.m;
      runs.push({ startMin: start, endMin: start + runMinutes(files), files, wasted: files === 0, queuedMin: o.queuedMin });
    });
    let idx = 0;
    for (const r of runs) for (let k = 0; k < r.files && idx < arr.length; k++, idx++) lags.push(r.endMin - arr[idx].minute);
    for (; idx < arr.length; idx++) {
      leftOver++;
      lags.push(DAY_MIN + (fire[0] ?? 0) + runMinutes(arr.length - idx) - arr[idx].minute);
    }
    computeMin = runs.filter((r) => !r.skipped).reduce((n, r) => n + (r.endMin - r.startMin), 0);
    busy = runs.filter((r) => !r.skipped && !r.wasted).reduce((n, r) => n + (r.endMin - r.startMin), 0);
  } else {
    const events: Evt[] = cfg.kind === "file-arrival" ? arr.map((a) => ({ minute: a.minute, files: 1 })) : upstreamCommits(arr);
    runs = reactiveRuns(events, (cfg.waitAfterLastChangeSec ?? 0) / 60, (cfg.minTimeBetweenTriggersSec ?? 0) / 60);
    let idx = 0;
    for (const r of runs) for (let k = 0; k < r.files && idx < arr.length; k++, idx++) lags.push(r.endMin - arr[idx].minute);
    computeMin = runs.reduce((n, r) => n + (r.endMin - r.startMin), 0);
    busy = computeMin;
  }
  const done = runs.filter((r) => !r.skipped && r.files > 0);
  const lastArrival = arr.length ? arr[arr.length - 1].minute : 0;
  const doneBy = cfg.kind === "continuous" ? lastArrival + CONTINUOUS_LAG_MIN : leftOver ? DAY_MIN + (fire[0] ?? 0) + runMinutes(leftOver) : done.length ? Math.max(...done.map((r) => r.endMin)) : 0;
  return {
    kind: cfg.kind,
    runs,
    wastedRuns: runs.filter((r) => r.wasted).length,
    usefulRuns: runs.filter((r) => !r.wasted && !r.skipped).length,
    computeMin: Math.round(computeMin),
    busyMin: Math.round(busy),
    idleMin: Math.round(computeMin - busy),
    lags,
    lagMin: { avg: lags.length ? r1(lags.reduce((a, b) => a + b, 0) / lags.length) : 0, max: lags.length ? r1(Math.max(...lags)) : 0 },
    doneByMin: r1(doneBy),
    meetsDeadline: doneBy <= DEADLINE_MIN,
    leftOver,
  };
}

/** The four triggers on the same arrivals (default config of each unless overridden). */
export function compareTriggers(arr: readonly Arrival[], configs: Partial<Record<TriggerKind, TriggerConfig>> = {}): Record<TriggerKind, TriggerSim> {
  return Object.fromEntries(TRIGGER_ORDER.map((k) => [k, simulateTrigger(configs[k] ?? defaultTrigger(k), arr)])) as Record<TriggerKind, TriggerSim>;
}

export interface ConcurrencyRequest {
  /** Minute the run is requested. */
  at: number;
  /** Minutes the run takes once it starts. */
  dur: number;
}

export interface ConcurrencyOutcome {
  at: number;
  outcome: "ran" | "queued" | "skipped";
  startMin: number | null;
  endMin: number | null;
  queuedMin: number;
}

/** Max concurrent runs: a request that finds the limit reached WAITS if queueing is on (the job's queue setting), otherwise it is SKIPPED. Outcomes are in request order of time. */
export function applyConcurrency(requests: readonly ConcurrencyRequest[], maxConcurrent: number, queue: boolean): ConcurrencyOutcome[] {
  const slots: number[] = Array.from({ length: Math.max(1, maxConcurrent) }, () => Number.NEGATIVE_INFINITY);
  const out: ConcurrencyOutcome[] = [];
  for (const q of [...requests].sort((a, b) => a.at - b.at)) {
    const free = slots.findIndex((end) => end <= q.at);
    if (free >= 0) {
      slots[free] = q.at + q.dur;
      out.push({ at: q.at, outcome: "ran", startMin: q.at, endMin: q.at + q.dur, queuedMin: 0 });
    } else if (queue) {
      const soonest = slots.indexOf(Math.min(...slots));
      const start = slots[soonest];
      slots[soonest] = start + q.dur;
      out.push({ at: q.at, outcome: "queued", startMin: start, endMin: start + q.dur, queuedMin: start - q.at });
    } else {
      out.push({ at: q.at, outcome: "skipped", startMin: null, endMin: null, queuedMin: 0 });
    }
  }
  return out;
}

/* ── Quartz cron ──────────────────────────────────────────────────────────────────────────── */

export const QUARTZ_FIELDS = ["seconds", "minutes", "hours", "day of month", "month", "day of week", "year (optional)"] as const;
export const QUARTZ_EXAMPLES: readonly { expr: string; says: string }[] = [
  { expr: "0 0 3 * * ?", says: "Every day at 03:00" },
  { expr: "0 0/15 * * * ?", says: "Every 15 minutes" },
  { expr: "0 30 1-5 * * ?", says: "At minute 30 of every hour from 01:00 to 05:00" },
];

export interface QuartzFields {
  sec: number[];
  min: number[];
  hour: number[];
  dom: string;
  month: string;
  dow: string;
}

function field(text: string, lo: number, hi: number): number[] | null {
  const out = new Set<number>();
  for (const part of text.split(",")) {
    if (part === "*" || part === "?") {
      for (let v = lo; v <= hi; v++) out.add(v);
      continue;
    }
    const m = /^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/.exec(part);
    if (!m) return null;
    const start = m[1] === "*" ? lo : Number(m[1]);
    const stop = m[2] !== undefined ? Number(m[2]) : m[3] !== undefined ? hi : start;
    const step = m[3] !== undefined ? Number(m[3]) : 1;
    if (step < 1 || start < lo || stop > hi || start > stop) return null;
    for (let v = start; v <= stop; v += step) out.add(v);
  }
  return [...out].sort((a, b) => a - b);
}

/** Parses the seconds, minutes and hours of a Quartz expression (`sec min hour day-of-month month day-of-week [year]`); null if it is not understood. */
export function parseQuartz(expr: string): QuartzFields | null {
  const p = expr.trim().split(/\s+/);
  if (p.length < 6 || p.length > 7) return null;
  const sec = field(p[0], 0, 59);
  const min = field(p[1], 0, 59);
  const hour = field(p[2], 0, 23);
  if (!sec || !min || !hour) return null;
  return { sec, min, hour, dom: p[3], month: p[4], dow: p[5] };
}

/** The minutes of the day (0 to 1439) a Quartz schedule fires on a day it is due (the day-of-month, month and day-of-week fields are not evaluated). */
export function firingMinutes(expr: string): number[] {
  const f = parseQuartz(expr);
  if (!f) return [];
  const out = new Set<number>();
  for (const h of f.hour) for (const m of f.min) out.add(h * 60 + m);
  return [...out].sort((a, b) => a - b);
}

/** Minutes after midnight → `HH:MM`. */
export const clock = (m: number): string => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;

export function describeQuartz(expr: string): string {
  const f = parseQuartz(expr);
  if (!f) return "Not a Quartz expression";
  const times = firingMinutes(expr);
  const days = f.dow === "?" || f.dow === "*" ? "" : ` on ${f.dow}`;
  if (times.length === 1) return `Every day at ${clock(times[0])}${days}`;
  const gaps = new Set(times.slice(1).map((t, i) => t - times[i]));
  if (gaps.size === 1 && times.length > 2) {
    const g = [...gaps][0];
    const span = times[0] === 0 && times[times.length - 1] + g >= 1440 ? "" : ` from ${clock(times[0])} to ${clock(times[times.length - 1])}`;
    return `${g % 60 === 0 ? `Every ${g / 60} hour${g === 60 ? "" : "s"}` : `Every ${g} minutes`}${span}${days}`;
  }
  return `At ${times.slice(0, 6).map(clock).join(", ")}${times.length > 6 ? ` … (${times.length} times a day)` : ""}${days}`;
}

/* ── Shapes from the docs: Jobs API run, repair, system.lakeflow (placeholders) ───────────── */

export interface ApiState {
  life_cycle_state: string;
  result_state?: string;
  state_message: string;
  user_cancelled_or_timedout: boolean;
}

export interface ApiTaskRun {
  run_id: number;
  task_key: string;
  attempt_number: number;
  state: ApiState;
  start_time: number;
  end_time: number;
  depends_on: { task_key: string; outcome?: string }[];
}

export interface ApiRepair {
  type: "ORIGINAL" | "REPAIR";
  id?: number;
  start_time: number;
  end_time: number;
  state: ApiState;
  task_run_ids: number[];
}

export interface JobsApiRun {
  job_id: number;
  run_id: number;
  number_in_job: number;
  run_name: string;
  state: ApiState;
  trigger: string;
  start_time: number;
  end_time: number;
  tasks: ApiTaskRun[];
  repair_history: ApiRepair[];
}

const API_RESULT: Record<TaskStatus, string | undefined> = {
  pending: undefined,
  running: undefined,
  waiting_for_retry: undefined,
  succeeded: "SUCCESS",
  failed: "FAILED",
  timed_out: "TIMEDOUT",
  upstream_failed: "UPSTREAM_FAILED",
  excluded: "EXCLUDED",
  skipped: "EXCLUDED",
};

/** Placeholder epoch: 2026-12-05 03:00 America/Chicago (09:00 UTC). */
export const START_EPOCH_MS = Date.UTC(2026, 11, 5, 9, 0, 0);
const REPAIR_GAP_SEC = 300;

const apiState = (status: TaskStatus, message = ""): ApiState => ({ life_cycle_state: "TERMINATED", result_state: API_RESULT[status], state_message: message, user_cancelled_or_timedout: status === "timed_out" });

/** The run object the Jobs API returns (`GET /api/2.2/jobs/runs/get`), trimmed to the fields the lessons show; ids and times are placeholders. Pass the repair run to fill `repair_history`. */
export function jobsApiRun(run: RunResult, repair?: RunResult, t0 = START_EPOCH_MS): JobsApiRun {
  const job = Object.values(JOBS).find((j) => j.name === run.job) ?? NIGHTLY;
  const id = (i: number) => 8_000_000_000 + i;
  const repairStart = t0 + (run.endSec + REPAIR_GAP_SEC) * 1000;
  const tasks: ApiTaskRun[] = run.order.map((key, i) => {
    const rerun = repair && !repair.tasks[key].kept;
    const tr = rerun && repair ? repair.tasks[key] : run.tasks[key];
    const base = rerun ? repairStart : t0;
    return {
      run_id: id(i),
      task_key: key,
      attempt_number: Math.max(0, tr.attempts.length - 1),
      state: apiState(tr.status, tr.status === "failed" ? "Task failed (placeholder message)" : ""),
      start_time: base + tr.startSec * 1000,
      end_time: base + tr.endSec * 1000,
      depends_on: taskOf(job, key).dependsOn.map((d) => ({ task_key: d.task, ...(d.outcome ? { outcome: d.outcome } : {}) })),
    };
  });
  const history: ApiRepair[] = [{ type: "ORIGINAL", start_time: t0, end_time: t0 + run.endSec * 1000, state: apiState(run.status === "failed" ? "failed" : "succeeded"), task_run_ids: run.order.map((_, i) => id(i)) }];
  if (repair) {
    history.push({
      type: "REPAIR",
      id: 9_100_000_000,
      start_time: repairStart,
      end_time: repairStart + repair.endSec * 1000,
      state: apiState(repair.status === "failed" ? "failed" : "succeeded"),
      task_run_ids: repair.order.filter((k) => !repair.tasks[k].kept).map((k) => id(run.order.indexOf(k))),
    });
  }
  const last = repair ?? run;
  return {
    job_id: Number(JOB_ID),
    run_id: Number(RUN_ID),
    number_in_job: 1,
    run_name: run.job,
    state: { life_cycle_state: "TERMINATED", result_state: last.status === "succeeded" ? "SUCCESS" : "FAILED", state_message: "", user_cancelled_or_timedout: false },
    trigger: "PERIODIC",
    start_time: t0,
    end_time: repair ? repairStart + repair.endSec * 1000 : t0 + run.endSec * 1000,
    tasks,
    repair_history: history,
  };
}

/** The `POST /api/2.2/jobs/runs/repair` request body for a repair plan (placeholders): re-run the unsuccessful tasks, and their dependents with it. */
export function repairRequest(plan: RepairPlan, runId = Number(RUN_ID)): { run_id: number; rerun_tasks: string[]; rerun_dependent_tasks: boolean } {
  return { run_id: runId, rerun_tasks: plan.rerun.filter((k) => plan.reasons[k] === "failed" || plan.reasons[k] === "upstream-failed"), rerun_dependent_tasks: true };
}

/** Columns of `system.lakeflow.job_task_run_timeline` and `job_run_timeline` (docs). */
export const TIMELINE_COLUMNS = ["workspace_id", "job_id", "run_id", "job_run_id", "parent_run_id", "period_start_time", "period_end_time", "task_key", "compute_ids", "result_state", "termination_code"] as const;
export const JOB_RUN_TIMELINE_COLUMNS = ["workspace_id", "job_id", "run_id", "period_start_time", "period_end_time", "trigger_type", "run_type", "run_name", "compute_ids", "result_state", "termination_code", "job_parameters"] as const;

export interface TimelineRow {
  workspace_id: string;
  job_id: string;
  run_id: string;
  job_run_id: string;
  task_key: string;
  period_start_time: string;
  period_end_time: string;
  result_state: string | null;
  termination_code: string | null;
}

const RESULT_STATE: Record<TaskStatus, [string | null, string | null]> = {
  pending: [null, null],
  running: [null, null],
  waiting_for_retry: [null, null],
  succeeded: ["SUCCEEDED", "SUCCESS"],
  failed: ["FAILED", "RUN_EXECUTION_ERROR"],
  timed_out: ["TIMED_OUT", "CANCELLED"],
  upstream_failed: ["SKIPPED", "SKIPPED"],
  excluded: ["SKIPPED", "SKIPPED"],
  skipped: ["SKIPPED", "SKIPPED"],
};

/** One `job_task_run_timeline` row per task that was evaluated in this run (placeholder ids; times from the modelled clock). */
export function timelineRowsOf(run: RunResult, t0 = START_EPOCH_MS): TimelineRow[] {
  const iso = (sec: number) => new Date(t0 + sec * 1000).toISOString().replace("Z", "+00:00");
  return run.order
    .filter((k) => !run.tasks[k].kept)
    .map((k, i) => {
      const tr = run.tasks[k];
      const [result_state, termination_code] = RESULT_STATE[tr.status];
      return { workspace_id: "1234567890123456", job_id: JOB_ID, run_id: String(8_000_000_000 + i), job_run_id: RUN_ID, task_key: k, period_start_time: iso(tr.startSec), period_end_time: iso(tr.endSec), result_state, termination_code };
    });
}

export const fmtSec = (s: number): string => (s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min${Math.round(s % 60) ? ` ${Math.round(s % 60)} s` : ""}`);
