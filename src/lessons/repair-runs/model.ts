import {
  FAILS,
  NOTIFY_TARGETS,
  REPAIR_JOB,
  repairPlan,
  rowsAfterReruns,
  runDag,
  statusAt,
  type JobDef,
  type JobTask,
  type RunIf,
  type RunResult,
  type TaskOutcome,
  type TaskStatus,
  type WriteMode,
} from "../dispatch-tower";

/*
 * Lesson 10.04 model: pure functions over the kit's estate (REPAIR_JOB, runDag, repairPlan, rowsAfterReruns). Everything is MODELLED or ILLUSTRATIVE:
 * run times come from the kit's modelled durations, the 1,200-row batch is invented, addresses are placeholders. What comes from the docs: task retries
 * (`max_retries`, `min_retry_interval_millis`: a fixed minimum from the START of the failed attempt, no backoff), the timeout per attempt, `retry_on_timeout`,
 * Run if / Upstream failed / Excluded, job results (Succeeded with failures = some task failed but every leaf task succeeded), notifications, repair runs.
 * The Jobs API request of a repair is built here (`repairBody`) from the docs' fields, not with the kit's `repairRequest`.
 */

/** Playhead milliseconds per modelled second of a run (a 24-minute run plays in about ten seconds). */
export const K = 7;

export const JOB = REPAIR_JOB;
export const FAILED = "gold_revenue";
export const KEYS: readonly string[] = JOB.tasks.map((t) => t.key);
/** Tasks are numbered 1 to 10 in the order of the job definition: task 6 is `gold_revenue`. */
export const num = (key: string): number => KEYS.indexOf(key) + 1;
export const keyOf = (n: number): string => KEYS[n - 1];

/* ── Jobs and runs ─────────────────────────────────────────────────────────────────────────── */

export interface JobOpts {
  /** Task 6's maximum retries (default 2, as in REPAIR_JOB; 0 = no retry). */
  retries?: number;
  retryOnTimeout?: boolean;
  /** Task 6's timeout per attempt, seconds (illustrative). */
  timeoutSec?: number;
  /** Task 10's Run if. */
  notifyRunIf?: RunIf;
}

export const RETRY_GAP_SEC = 120;

/** REPAIR_JOB with the learner's settings on task 6 (retries, timeout) and task 10 (Run if). */
export function jobOf(o: JobOpts = {}): JobDef {
  return {
    ...JOB,
    tasks: JOB.tasks.map((t) => {
      if (t.key === FAILED) {
        const next: JobTask = { ...t, timeoutSeconds: o.timeoutSec ?? t.timeoutSeconds };
        const retries = o.retries ?? 2;
        if (retries > 0) next.retry = { maxRetries: retries, minRetryIntervalMs: RETRY_GAP_SEC * 1000, retryOnTimeout: o.retryOnTimeout };
        else delete next.retry;
        return next;
      }
      if (t.key === "notify" && o.notifyRunIf) return { ...t, runIf: o.notifyRunIf };
      return t;
    }),
  };
}

export type Failure = "blip" | "lasting" | "hangs";

/** What task 6 does: a blip fails once and then works; lasting fails every attempt; hangs runs into its timeout every attempt. */
export const outcomeOf = (f: Failure): Record<string, TaskOutcome> => ({
  [FAILED]: f === "blip" ? { failAttempts: 1 } : f === "lasting" ? { failAttempts: FAILS } : { failAttempts: FAILS, timesOut: true },
});

export const OUT_LASTING = outcomeOf("lasting");

/** The night of the lesson: task 6 fails on every attempt (2 retries), so the run fails. */
export const ORIGINAL: RunResult = runDag(JOB, OUT_LASTING);
export const PLAN = repairPlan(ORIGINAL, JOB);
/** The repair run when the cause is fixed, and when it is not. */
export const REPAIR_OK: RunResult = runDag(JOB, {}, ORIGINAL);
export const REPAIR_BAD: RunResult = runDag(JOB, OUT_LASTING, ORIGINAL);

export const bad = (s: TaskStatus): boolean => s === "failed" || s === "timed_out" || s === "upstream_failed";

export type JobResult = "Succeeded" | "Succeeded with failures" | "Failed";

/** Docs: Failed = one or more leaf tasks failed; Succeeded with failures = some tasks failed but every leaf task succeeded. */
export function jobResult(run: RunResult, job: JobDef): JobResult {
  const dependedOn = new Set(job.tasks.flatMap((t) => t.dependsOn.map((d) => d.task)));
  const leaves = job.tasks.filter((t) => !dependedOn.has(t.key));
  if (leaves.some((l) => bad(run.tasks[l.key].status))) return "Failed";
  return job.tasks.some((t) => bad(run.tasks[t.key].status)) ? "Succeeded with failures" : "Succeeded";
}

/** Every second at which something changes in a run (attempt starts and ends, not-run tasks settling): the playhead snaps to these. */
export function eventSecs(run: RunResult): number[] {
  const s = new Set<number>();
  for (const k of run.order) {
    const tr = run.tasks[k];
    if (tr.kept) continue;
    s.add(tr.startSec);
    s.add(tr.endSec);
    for (const a of tr.attempts) {
      s.add(a.startSec);
      s.add(a.endSec);
    }
  }
  return [...s].sort((a, b) => a - b);
}

export const ms = (t0: number, sec: number): number => t0 + sec * K;

export interface Counts {
  succeeded: number;
  failed: number;
  /** Upstream failed. */
  upstream: number;
  excluded: number;
  running: number;
  pending: number;
}

/** How many tasks of a run are in each state at second `sec`. */
export function countsAt(run: RunResult, sec: number): Counts {
  const c: Counts = { succeeded: 0, failed: 0, upstream: 0, excluded: 0, running: 0, pending: 0 };
  for (const k of run.order) {
    const s = statusAt(run, k, sec);
    if (s === "succeeded") c.succeeded++;
    else if (s === "failed" || s === "timed_out") c.failed++;
    else if (s === "upstream_failed") c.upstream++;
    else if (s === "excluded" || s === "skipped") c.excluded++;
    else if (s === "pending") c.pending++;
    else c.running++;
  }
  return c;
}

/** `mm:ss` of a modelled second count. */
export const mmss = (sec: number): string => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.round(sec % 60)).padStart(2, "0")}`;

/* ── Notifications (step 4) ────────────────────────────────────────────────────────────────── */

export type NotifyLevel = "job" | "task";
export type NotifyOn = "failure" | "success";

/** Modelled seconds at which the bell rings for the original run. A job-level failure waits for the end of the run; a task-level one fires on each failed attempt. */
export function ringsOf(level: NotifyLevel, on: NotifyOn, run: RunResult = ORIGINAL): number[] {
  const result = jobResult(run, JOB);
  if (level === "job") return on === "failure" ? (result === "Failed" ? [run.endSec] : []) : result === "Succeeded" ? [run.endSec] : [];
  if (on === "failure") return run.order.flatMap((k) => run.tasks[k].attempts.filter((a) => a.status !== "succeeded").map((a) => a.endSec));
  return run.order.filter((k) => run.tasks[k].status === "succeeded" && !run.tasks[k].kept).map((k) => run.tasks[k].endSec);
}

/** The stalls (0 email, 1 team chat, 2 pager, 3 webhook) told for an event: the destinations whose events include it (illustrative wiring). */
export const stallsFor = (on: NotifyOn): number[] =>
  NOTIFY_TARGETS.flatMap((t, i) => (t.events.includes(on === "failure" ? "on_failure" : "on_success") ? [i] : []));

/** The webhook body of a failure, as the docs show it (placeholders). */
export const WEBHOOK_BODY = {
  event_type: "jobs.on_failure",
  workspace_id: "1234567890123456",
  run: { run_id: "8000000000" },
  job: { job_id: "1001", name: JOB.name },
} as const;

/* ── The repair request (step 6) ───────────────────────────────────────────────────────────── */

export interface RepairBody {
  run_id: number;
  rerun_tasks: string[];
  rerun_dependent_tasks: boolean;
}

/** `POST /api/2.2/jobs/runs/repair`: name the failed task and ask for the tasks that depend on it too (`rerun_dependent_tasks`, documented, default false). */
export const repairBody = (runId = 8000000000): RepairBody => ({ run_id: runId, rerun_tasks: [FAILED], rerun_dependent_tasks: true });

export const REPAIR_RESPONSE = { repair_id: 9100000000 } as const;

/* ── Idempotent writes (steps 7 and 8) ─────────────────────────────────────────────────────── */

export const BATCH_ROWS = 1200;
export const TABLE = "contoso.gold.revenue";

export const WRITE_ORDER: readonly WriteMode[] = ["append", "merge", "replace-where", "txn-id"];

/** What each write of the task does to the table: the first write adds the batch; a re-write is added again (append), matched (merge), swapped in (replace-where) or ignored (txn-id). */
export type WriteFate = "added" | "matched" | "swapped" | "ignored";

export const fateOf = (mode: WriteMode, writeIndex: number): WriteFate =>
  writeIndex === 0 ? "added" : mode === "append" ? "added" : mode === "merge" ? "matched" : mode === "replace-where" ? "swapped" : "ignored";

/** The writes of the task: the first try plus `reruns` re-runs. */
export const writesOf = (mode: WriteMode, reruns: number): WriteFate[] => Array.from({ length: 1 + reruns }, (_, i) => fateOf(mode, i));

export const rowsAfter = (mode: WriteMode, reruns: number): number => rowsAfterReruns(mode, BATCH_ROWS, 1 + reruns);
/** Rows in the table once `writes` batches have arrived. */
export const rowsAfterNow = (mode: WriteMode, writes: number): number => rowsAfterReruns(mode, BATCH_ROWS, writes);
export const dupRows = (mode: WriteMode, reruns: number): number => rowsAfter(mode, reruns) - BATCH_ROWS;
