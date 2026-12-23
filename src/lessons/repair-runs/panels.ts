import type { PanelSpec } from "../kit";
import { BATCH_ROWS, FAILED, RETRY_GAP_SEC, TABLE, num } from "./model";

/*
 * Lesson 10.04 · Retries and repair runs: the teaching-panel copy. The Synapse Bridge card comes from the learning map (not written here).
 * Documented = the Azure Databricks docs (Lakeflow Jobs: task settings, Run if, notifications, repair runs, the Jobs API reference) and the Delta Lake docs
 * (idempotent writes). Illustrative / modelled = the ten-task night, its names, the run times, the 5 a.m. failure, the 1,200-row batch and every address.
 */

const T6 = num(FAILED);

export const ANSWER_5 = `Task ${T6}, and the tasks that depend on it: 8 and 10.`;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A nightly job is a graph of job tasks, and it has to finish before the 8 a.m. reports. With ten tasks, something will fail sooner or later: a source is late, a query meets bad data, a node is lost."],
      ["para", `So the job needs a plan for failure, made before the night starts. Watch one run. Task ${T6} builds \`${TABLE}\` and fails. The tasks that need it never start, an alert goes out, and the tasks that do not need it carry on.`],
      ["para", "The lesson builds the plan in four parts: retries, alerts, repair runs, and tasks that are safe to run twice. The scene is illustrative: the 5 a.m. failure, the task names and the run times are not measured."],
      ["note", "Real name", "The graph is a **Lakeflow job**; each box is a **job task**. A run whose last tasks fail ends as **Failed**. Task names and times here are illustrative."],
    ],
    log: ["● The night starts: ten job tasks", "● Task 6 starts: it builds contoso.gold.revenue", "✕ Task 6 fails", "⦸ Task 8 never starts: upstream failed", "▲ The run ends Failed and the alert goes out"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", `A **retry** runs a failed task again. You set the maximum number of retries and the minimum interval between them. Task ${T6} here: up to 2 retries, at least ${RETRY_GAP_SEC / 60} minutes apart (illustrative values).`],
      ["para", "The interval runs from the start of the failed attempt to the start of the next one. It is a fixed minimum, not a growing delay: the docs describe no exponential backoff for task retries. Only continuous jobs back off exponentially (lesson 10.03)."],
      ["para", "A **timeout** stops an attempt that hangs and marks the task Timed out. It applies to each attempt, and a timed-out attempt is retried only if you turn on retry on timeout. Pick a failure and the settings, and read the timeline."],
      ["para", "Retries suit a short blip. They do not fix a lasting cause, and each attempt runs the task again from its first line."],
      ["note", "Real name", "`max_retries` (default 0; -1 retries indefinitely), `min_retry_interval_millis`, `retry_on_timeout` (default false) and `timeout_seconds` (0 means no timeout) in the Jobs API. In the UI: **Retries** and **Timeout** under a task's advanced settings."],
    ],
    log: ["● Task 6 attempt 1 fails", "● It waits for the minimum interval", "● Attempt 2 starts", "✓ An attempt succeeds: the task is done", "✕ The retries run out: the task fails"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", `When task ${T6} fails for good, the tasks that depend on it cannot run. They are marked **Upstream failed** and never start. Task 8 builds the views Power BI reads, so it is one of them.`],
      ["para", "Tasks that do not depend on task 6 carry on. Tasks 7 and 9 still run, and their outputs are good."],
      ["para", "A task's **Run if** setting decides what happens when a dependency fails. The default, All succeeded, gives Upstream failed. A task made to run after a failure, such as a cleanup or an alert, is marked **Excluded** (skipped) when its condition is not met. Change task 10 and watch."],
      ["para", "The job's result follows its last tasks. If they all succeed after an earlier failure, the run ends as Succeeded with failures, and notifications count that as a success."],
      ["note", "Real name", "Run if options: All succeeded (default), At least one succeeded, None failed, All done, At least one failed, All failed. In the API: `run_if`, such as `ALL_SUCCESS`. Result states: `UPSTREAM_FAILED` and `EXCLUDED`. An excluded dependency counts as successful for the tasks after it."],
    ],
    log: ["● Task 6 fails", "⦸ Task 8 is Upstream failed: it never ran", "● Tasks 7 and 9 do not depend on task 6: they run", "⦸ Task 10: Upstream failed, Excluded, or it runs, by its Run if", "▲ The run's result follows the last task"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "A failure at 5 a.m. helps only if someone hears of it. A job can notify on start, success, failure, and when a run goes over an expected duration. The alarm bell rings only when one of these events fires."],
      ["para", "A target is an email address or a system destination: Slack, Microsoft Teams, PagerDuty or any webhook. An admin sets up the system destinations. A job or a task can use up to three system destinations for each event."],
      ["para", "Job-level notifications are not sent while a failed task is retried: they wait for the end. Task-level notifications can tell you about every failed attempt, or wait for the last one. Pick a level and an event."],
      ["note", "Real name", "`email_notifications` and `webhook_notifications` in the Jobs API, with `on_start`, `on_success`, `on_failure` and `on_duration_warning_threshold_exceeded`. A webhook gets `event_type` (such as `jobs.on_failure`), `workspace_id`, `run` and `job`. For a task, `alert_on_last_attempt` mutes the alerts until the last retry. Addresses and destinations here are illustrative."],
    ],
    log: ["● The run starts: no event has fired", "▲ The first event fires: the bell rings", "● The targets for this event are told", "● Targets for other events stay quiet"],
  },
  5: {
    kind: "Predict",
    blocks: [
      ["para", `The run on the board failed. Task ${T6} failed, tasks 7 and 9 ran and succeeded, and tasks 8 and 10 never started. You press Repair run once the cause is fixed.`],
      ["predict", "Which tasks does the repair run execute?", [`Only task ${T6}`, `Task ${T6}, and the tasks that depend on it: 8 and 10`, "Tasks 6 to 10", "All ten tasks, from the start"]],
      ["reveal", `${ANSWER_5} Tasks 1 to 5, 7 and 9 succeeded and do not depend on a failure, so their outputs are kept. Three tasks run again, not ten.`],
      ["note", "Real name", "The **Repair run** button on a failed run. Its dialog lists every unsuccessful task and any dependent task that will run again, before you confirm."],
    ],
    log: ["● The failed run is on the board", "● You choose what the repair runs", `✓ The repair runs tasks ${T6}, 8 and 10`, "● Seven tasks keep their outputs"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", `A **repair run** re-runs the unsuccessful tasks and the tasks that depend on them. Tasks that succeeded are not run again, and their outputs are kept. Here that is task ${T6}, then 8 and 10: three tasks, not ten.`],
      ["para", "It is a new attempt inside the same run, not a new run. The run's history shows both, and the Runs matrix gets a new column. The run's duration counts from the first start to the end of the latest repair."],
      ["para", "A repair uses the job's current settings, so you can fix the cause first: edit the task, change the cluster, or override parameters in the dialog. If the cause is still there, the repair fails again. Choose, then press Repair run."],
      ["para", "Limits: only jobs with two or more tasks can be repaired, and a run can be repaired only once it is no longer in progress. Each task re-runs from its beginning. Open the request to see its shape."],
      ["note", "Real name", "`POST /api/2.2/jobs/runs/repair`: `run_id`, then `rerun_tasks` or `rerun_all_failed_tasks`, and `rerun_dependent_tasks` (when true, also re-runs the tasks that depend on them; default false). The response holds a `repair_id`. Shape from the Azure Databricks docs; values are placeholders."],
    ],
    log: ["● The repair dialog lists tasks 6, 8 and 10", "● Seven tasks are kept: not run again", `● Task ${T6} runs again with the current settings`, "✓ Tasks 8 and 10 run after it", "✓ The matrix gets a new column"],
  },
  7: {
    kind: "Break it",
    blocks: [
      ["para", `A retry or a repair runs a task from its first line. Suppose task ${T6} were written as \`INSERT INTO ${TABLE} SELECT ...\`: a blind append. It writes the day's rows, then fails on its last step.`],
      ["para", "Run it again and it appends the same rows a second time. The table now holds each row twice, and nothing raises an error. Choose how many times it re-runs and watch the rows."],
      ["para", "Lakeflow Jobs does not make tasks idempotent. The task's own write decides whether a re-run is safe."],
      ["note", "Real name", `**Idempotent** means running it twice leaves the same result as running it once. The docs warn that a task which wrote part of its output before failing can duplicate it when re-run. The ${BATCH_ROWS.toLocaleString("en-US")} rows a batch are illustrative.`],
    ],
    log: ["● The task appends its batch and then fails", "● It runs again from the top", "✕ The same rows are appended again", "▲ The table holds each row twice: no error"],
  },
  8: {
    kind: "Fix it",
    blocks: [
      ["para", "Make the write idempotent and a re-run changes nothing. Three ways, for three kinds of job."],
      ["list", ["**MERGE** on a key: matching rows are updated, not added again. Safe when the batch has one row per key and the update does not depend on the old value.", "**replaceWhere**: overwrite only the slice you are loading, such as one order date. A re-run rewrites the same slice.", "**Transaction IDs**: `txnAppId` and `txnVersion` on a Delta write. Delta ignores a write whose pair it has already committed."]],
      ["para", "The Delta docs describe the transaction options for writes in `foreachBatch` and for other DataFrame writes. A retry must write the same data with the same version, and a new batch needs a higher one. MERGE is the subject of lesson 08.02."],
      ["note", "Real name", "`MERGE INTO`, `replaceWhere` (selective overwrite) and `txnAppId` / `txnVersion` (idempotent writes). Read from the Delta Lake docs; the SQL and options on screen are shapes, and the row counts are illustrative."],
    ],
    log: ["● Choose how the task writes", "● The task runs again from the top", "✓ MERGE: the rows match and are updated", "✓ replaceWhere: the same slice is replaced", "⦸ Transaction ID: the repeat write is ignored"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "A failed night has a short list of tools. Retries cover a blip. Alerts tell a person. A repair run re-runs only what failed and what depends on it."],
      ["para", "None of it is safe unless each task can run twice with the same result. Ask of every task: if this ran again from the top, what would it do to its output?"],
      ["recap", "Drop each term onto the object it names."],
      ["note", "Note", "For the 5 a.m. failure before the 8 a.m. reports, the repair re-runs three tasks, not the whole night (modelled). Next: Track 11, the Tuning Shop."],
    ],
    log: ["● Recap: retries, alerts, repair, idempotent writes", "✓ Make every task safe to rerun · 9 of 9 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Lakeflow job", "job task", "run result", "Failed"],
  2: ["max_retries", "min_retry_interval_millis", "retry_on_timeout", "timeout_seconds", "Timed out"],
  3: ["Upstream failed", "Excluded", "run_if", "ALL_SUCCESS", "Succeeded with failures"],
  4: ["email_notifications", "webhook_notifications", "jobs.on_failure", "system destination", "alert_on_last_attempt"],
  5: ["Repair run", "unsuccessful tasks", "dependent tasks"],
  6: ["runs/repair", "rerun_tasks", "rerun_dependent_tasks", "repair_id", "latest_repair_id"],
  7: ["idempotent", "INSERT INTO", "append", "duplicate rows"],
  8: ["MERGE INTO", "replaceWhere", "txnAppId", "txnVersion", "foreachBatch"],
  9: ["retries", "notifications", "repair run", "idempotent write"],
};
