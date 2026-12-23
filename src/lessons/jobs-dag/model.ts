import {
  FAILS,
  NIGHTLY,
  PREDICT_JOB,
  PREDICT_OUTCOMES,
  runDag,
  runStatusAt,
  START_EPOCH_MS,
  taskOf,
  TASK_TYPES,
  timelineRowsOf,
  type ApiState,
  type ApiTaskRun,
  type JobDef,
  type JobsApiRun,
  type JobTask,
  type RunResult,
  type TaskOutcome,
  type TaskStatus,
  type TaskType,
} from "../dispatch-tower";

/*
 * Lesson 10.01 model (pure). Everything comes from the Dispatch Tower estate (`runDag`, `NIGHTLY`, `PREDICT_JOB`, the docs' statuses); the only local data is the job variants below.
 * Durations, rejected-row counts, regions and the run history are MODELLED or ILLUSTRATIVE and say so wherever they are shown.
 */

/** `contoso-nightly` is the kit's NIGHTLY plus one notebook task with no arrow to `ingest_landing`, so the job has two branches that run side by side (illustrative). */
const EXTRACT_API: JobTask = {
  key: "extract_api",
  type: "notebook",
  dependsOn: [],
  runIf: "ALL_SUCCESS",
  runs: "Pulls the API extract into landing (illustrative)",
  runsOn: "job-compute",
  durationSec: 180,
  workers: 2,
};

export const NIGHT: JobDef = {
  ...NIGHTLY,
  note: "Illustrative: the nightly Synapse ETL as one Lakeflow job, with one parallel notebook task added",
  tasks: [NIGHTLY.tasks[0], EXTRACT_API, ...NIGHTLY.tasks.slice(1).map((t) => (t.key === "bronze_to_silver" ? { ...t, dependsOn: [...t.dependsOn, { task: "extract_api" }] } : t))],
};

export const NIGHT_KEYS = NIGHT.tasks.map((t) => t.key);

/** The same job with the for each's concurrency set (the docs' default is 1; the nightly job sets 4). */
export const nightJob = (concurrency: number): JobDef => ({ ...NIGHT, tasks: NIGHT.tasks.map((t) => (t.forEach ? { ...t, forEach: { ...t.forEach, concurrency } } : t)) });

/** `rows_rejected` is the task value `dq_check` sets (illustrative counts). */
export type Rejected = "0" | "1284";
export const REJECTED_LABEL: Record<Rejected, string> = { "0": "0", "1284": "1,284" };

export const runNight = (rejected: Rejected, concurrency = 4): RunResult => runDag(nightJob(concurrency), { dq_check: { value: Number(rejected) } });

/* ── Step 1: one notebook versus a task graph ─────────────────────────────────────────────── */

export const GRAPH_RUN = runNight("0");
/** MODELLED: every step of the night run one after another in one notebook, the for each's iterations too. */
export const SERIAL_SEC = GRAPH_RUN.order
  .filter((k) => GRAPH_RUN.tasks[k].status === "succeeded")
  .reduce((n, k) => {
    const t = taskOf(NIGHT, k);
    return n + t.durationSec * (t.forEach ? t.forEach.inputs.length : 1);
  }, 0);

export const ONE_NOTEBOOK: JobDef = {
  name: "contoso-nightly",
  maxConcurrentRuns: 1,
  tasks: [{ key: "nightly_etl", type: "notebook", dependsOn: [], runIf: "ALL_SUCCESS", runs: "One long notebook: every step of the night in cells, top to bottom", runsOn: "job-compute", durationSec: SERIAL_SEC }],
};
export const NOTEBOOK_RUN = runDag(ONE_NOTEBOOK);

/* ── Step 2: one task of each type ────────────────────────────────────────────────────────── */

const link = (key: string, type: TaskType, runs: string, dep: string | null, sec: number): JobTask => ({
  key,
  type,
  dependsOn: dep ? [{ task: dep }] : [],
  runIf: "ALL_SUCCESS",
  runs,
  runsOn: TASK_TYPES[type].runsOn,
  durationSec: sec,
});

export const TYPES_JOB: JobDef = {
  name: "five-task-types",
  maxConcurrentRuns: 1,
  note: "Illustrative: one task of each type",
  tasks: [
    link("ingest_landing", "pipeline", "An update of the landing pipeline", null, 60),
    link("bronze_to_silver", "sql", "A SQL file that merges bronze into silver", "ingest_landing", 60),
    link("dq_check", "notebook", "A notebook that counts rejected rows", "bronze_to_silver", 60),
    link("silver_to_gold", "dbt", "A dbt project that builds the gold models", "dq_check", 60),
    link("publish_extract", "wheel", "An entry point of a packaged Python wheel", "silver_to_gold", 60),
  ],
};

export interface TypeFacts {
  label: string;
  /** Where the task runs, in words (docs). */
  on: string;
  factory: [string, string];
  technical: [string, string];
}

export const TYPE_FACTS: Record<TaskType, TypeFacts> = {
  notebook: { label: "Notebook", on: "Job compute", factory: ["NOTEBOOK TASK", "RUNS ON JOB COMPUTE"], technical: ["notebook_task", "serverless jobs or a classic job cluster"] },
  sql: { label: "SQL", on: "SQL warehouse", factory: ["SQL TASK", "RUNS ON A SQL WAREHOUSE"], technical: ["sql_task", "serverless or pro SQL warehouse"] },
  pipeline: { label: "Pipeline", on: "The pipeline's own compute", factory: ["PIPELINE TASK", "RUNS ON THE PIPELINE'S COMPUTE"], technical: ["pipeline_task", "serverless or classic pipeline compute"] },
  dbt: { label: "dbt", on: "SQL warehouse", factory: ["DBT TASK", "RUNS ON A SQL WAREHOUSE"], technical: ["dbt_task", "serverless or pro SQL warehouse"] },
  wheel: { label: "Python wheel", on: "Job compute", factory: ["PYTHON WHEEL TASK", "RUNS ON JOB COMPUTE"], technical: ["python_wheel_task", "serverless jobs or a classic job cluster"] },
};

export const TYPE_ORDER: readonly TaskType[] = ["pipeline", "sql", "notebook", "dbt", "wheel"];
export const TYPE_KEY: Record<TaskType, string> = { pipeline: "ingest_landing", sql: "bronze_to_silver", notebook: "dq_check", dbt: "silver_to_gold", wheel: "publish_extract" };

/* ── Step 6: Predict ──────────────────────────────────────────────────────────────────────── */

export type FailPick = "B" | "C" | "A";

export const predictRun = (fail: FailPick): RunResult => runDag(PREDICT_JOB, fail === "B" ? PREDICT_OUTCOMES : ({ [fail]: { failAttempts: FAILS } } as Record<string, TaskOutcome>));

export interface Tally {
  ran: number;
  failed: number;
  upstream: number;
  excluded: number;
}

export const tally = (run: RunResult): Tally => {
  const s = Object.values(run.tasks).map((t) => t.status);
  return {
    ran: s.filter((x) => x === "succeeded").length,
    failed: s.filter((x) => x === "failed" || x === "timed_out").length,
    upstream: s.filter((x) => x === "upstream_failed").length,
    excluded: s.filter((x) => x === "excluded" || x === "skipped").length,
  };
};

export const keysWith = (run: RunResult, status: TaskStatus): string => {
  const k = run.order.filter((x) => run.tasks[x].status === status);
  return k.length ? k.join(", ") : "none";
};

/* ── Step 7: the run history (illustrative) ───────────────────────────────────────────────── */

/** Today's run: `bronze_to_silver` fails once and its retry succeeds (MODELLED). */
export const THIS_RUN = runDag(NIGHT, { dq_check: { value: 0 }, bronze_to_silver: { failAttempts: 1 } });

const past = (label: string, run: RunResult) => ({ label, status: runStatusAt(run, run.endSec + 1) });

export const HISTORY = [
  past("Dec 2", runNight("0")),
  past("Dec 3", runNight("1284")),
  past("Dec 4", runDag(NIGHT, { dq_check: { value: 0 }, bronze_to_silver: { failAttempts: FAILS } })),
  past("Dec 5", THIS_RUN),
];

const API_RESULT: Partial<Record<TaskStatus, string>> = { succeeded: "SUCCESS", failed: "FAILED", timed_out: "TIMEDOUT", upstream_failed: "UPSTREAM_FAILED", excluded: "EXCLUDED", skipped: "EXCLUDED" };
const apiState = (status: TaskStatus): ApiState => ({ life_cycle_state: "TERMINATED", result_state: API_RESULT[status], state_message: "", user_cancelled_or_timedout: status === "timed_out" });

/** The Jobs API run object for a run of `contoso-nightly`, trimmed to the fields the lesson shows (the kit's `jobsApiRun` looks the job up by name and does not know the variant). Ids and times are placeholders. */
function runObject(run: RunResult, t0 = START_EPOCH_MS): JobsApiRun {
  const id = (i: number) => 8_000_000_000 + i;
  const tasks: ApiTaskRun[] = run.order.map((key, i) => {
    const tr = run.tasks[key];
    return {
      run_id: id(i),
      task_key: key,
      attempt_number: Math.max(0, tr.attempts.length - 1),
      state: apiState(tr.status),
      start_time: t0 + tr.startSec * 1000,
      end_time: t0 + tr.endSec * 1000,
      depends_on: taskOf(NIGHT, key).dependsOn.map((d) => ({ task_key: d.task, ...(d.outcome ? { outcome: d.outcome } : {}) })),
    };
  });
  const state: ApiState = { life_cycle_state: "TERMINATED", result_state: run.status === "succeeded" ? "SUCCESS" : "FAILED", state_message: "", user_cancelled_or_timedout: false };
  return {
    job_id: 123456789012345,
    run_id: 8_100_000_000,
    number_in_job: 8_100_000_000,
    run_name: run.job,
    state,
    trigger: "PERIODIC",
    start_time: t0,
    end_time: t0 + run.endSec * 1000,
    tasks,
    repair_history: [{ type: "ORIGINAL", start_time: t0, end_time: t0 + run.endSec * 1000, state, task_run_ids: tasks.map((x) => x.run_id) }],
  };
}

export const RUN_JSON = JSON.stringify(runObject(THIS_RUN), null, 2);
export const TIMELINE_ROWS = timelineRowsOf(THIS_RUN);
