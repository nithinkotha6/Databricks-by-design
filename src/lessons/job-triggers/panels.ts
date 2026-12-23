import type { PanelSpec } from "../kit";

/*
 * Lesson 10.03 · Triggers: Time, Files & Tables: the teaching-panel copy. Mirrors docs/learning-map.md (entry 10.03). Trigger behaviour is from the Azure Databricks docs
 * (jobs/triggers, jobs/scheduled, jobs/file-arrival-triggers, jobs/trigger-table-update, jobs/continuous, jobs/configure-job: queueing and max concurrent runs, jobs/trigger-sql-conditions).
 * The files, the table, the run lengths and the waits are an illustrative, modelled scenario. The Synapse Bridge card is generated from the learning map, not written here.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A Lakeflow job does not start itself: a **trigger** tells it when. Four triggers are worth comparing: a **schedule** (a clock), a **file arrival** (a doorbell at the landing zone), a **table update** (a ledger watcher) and a **continuous** job (a belt that never stops)."],
      ["para", "Choose when the data lands, then watch the four handle the same twelve files. Compare when each run starts, how many runs find nothing new, and how long a file waits. Arrivals and run times are modelled."],
      ["note", "Real name", "The Jobs UI trigger types include **Scheduled**, **File arrival**, **Table update** and **Continuous**, among others."],
    ],
    log: ["● Twelve change files head for the landing zone", "● Four triggers watch the same night", "✓ The reports are read at 8:00"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **scheduled trigger** starts a run at the times a cron expression gives, whether or not there is new data. Databricks takes Quartz cron syntax: seconds, minutes, hours, day of month, month, day of week. `0 0 3 * * ?` means 03:00 every day. Our nightly job has to be done before the reports are read at 8 a.m., ahead of the 4 to 8 a.m. peak."],
      ["para", "Pick the **time zone** too: the hours are read in it. A zone with daylight saving time can skip or shift an hour when the clocks change; UTC does not. Try each schedule, then switch the zone to UTC."],
      ["note", "Real name", "`quartz_cron_expression` and `timezone_id` in the Jobs API. The UI also has a Simple schedule (every N hours, days or weeks)."],
    ],
    log: ["● Schedule 0 0 3 * * ? in America/Chicago", "● The clock reaches 03:00: a run starts", "✓ Early files are picked up"],
  },
  3: {
    kind: "Break it",
    blocks: [
      ["para", "Tonight the upstream job is late and its files land after 4 a.m. The 3 a.m. schedule does not know. It starts on time, finds nothing new and finishes **green**. At 8 a.m. the reports show yesterday's data, and no alert fires because nothing failed."],
      ["para", "Switch the upstream between on time and late, and run the night again. The files that land after the run wait for the next night's schedule."],
      ["note", "Watch for", "A green run is not a fresh run: a schedule knows the time, not the data. A SQL condition (Beta) can hold a trigger back until a query says the data is ready."],
    ],
    log: ["● 03:00: the schedule fires", "✕ The run finds no new files: stale data", "● 04:10 onward: files land after the run", "▲ Reports at 8:00 read yesterday's data"],
  },
  4: {
    kind: "Fix it",
    blocks: [
      ["para", "Start the run from the data. A **file arrival trigger** watches a Unity Catalog external location or volume, here the landing zone, and starts a run when new files appear. A **table update trigger** watches tables and starts a run when one is updated, for example `contoso.bronze.orders` after the upstream job commits."],
      ["para", "Both have two settings. **Wait after last change** waits for a quiet gap after the newest file or update, so a batch becomes one run. **Minimum time between triggers** holds the next run until that time has passed after the previous run completes. Try the wait with the late upstream and with bursts."],
      ["note", "Real name", "File arrival needs `READ` on the storage location, and the docs recommend enabling file events on the external location. Table update needs `SELECT` on each monitored table for the job's run-as identity."],
    ],
    log: ["● The upstream is late again: files land after 4 a.m.", "● The trigger sees new data and waits for a quiet gap", "✓ A run starts on the data, not on the clock"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **continuous job** keeps one run going: when a run ends or fails, the next one starts, after a delay of less than a minute. Nothing waits for a clock or an event, so the wait for new data is the shortest of the four. The price is that compute never stops: the belt runs all day."],
      ["para", "Only one run of a continuous job is active at a time. A failed run restarts with exponential backoff, and the docs list limits, such as no task dependencies in a continuous job. It suits always-on streaming, where nothing should wait."],
      ["note", "Real name", "`continuous { pause_status }` in the Jobs API. Pause stops it, Resume starts it again, and Restart run picks up a new configuration."],
    ],
    log: ["● The belt is always running", "● A file lands: it is picked up within about a minute", "▲ Compute runs all day, files or not"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "By default a job allows **one run at a time**: its max concurrent runs is 1. When a trigger fires while a run is still going, the extra run either **waits in the queue** or is **skipped**. With queueing on, a waiting run is held for up to 48 hours. With it off, most trigger types skip a run that finds the limit reached."],
      ["para", "Illustrative: a trigger fires every 10 minutes and each run takes 24 minutes (modelled). Change the limit and the queue, and watch runs wait, overlap or be skipped."],
      ["note", "Real name", "**Max concurrent runs** and the **Queue** toggle sit under Advanced settings. Queueing is a property of each job, on by default for jobs created in the UI after April 15, 2024."],
    ],
    log: ["● A run is requested every 10 minutes", "● The limit is reached: the next request waits or is skipped", "✓ A slot frees up: the next run starts"],
  },
  7: {
    kind: "Predict",
    blocks: [
      ["para", "The upstream files land at random times between 1 and 5 a.m., and the reports are read at 8. You pick a trigger, then watch all four handle the same night. Arrivals and run times are modelled."],
      [
        "predict",
        "Files land anytime between 1 and 5 a.m. Which trigger gets them into the reports by 8 a.m. with the least waste?",
        ["A daily schedule at 3 a.m.", "A schedule every 15 minutes, all day", "A file arrival trigger with a wait after last change", "A continuous job"],
      ],
      [
        "reveal",
        "A file arrival trigger. It starts a run after files land and a quiet gap passes, and starts none when nothing arrives. A daily 3 a.m. schedule leaves every file that lands after 3 a.m. for the next night. A schedule every 15 minutes closes that gap but starts about 96 runs a day, nearly all with nothing new. A continuous job has the shortest wait but keeps compute running all day for files that arrive in four hours. If the files arrived through an upstream Delta table instead, a table update trigger would be the same idea.",
      ],
      ["note", "Watch for", "Pick by how the data arrives: irregular files fit file arrival, a batch at a known time fits a schedule, an endless stream fits continuous."],
    ],
    log: ["● Twelve files land between 1 and 5 a.m.", "● All four triggers run the same night", "✓ Compare runs, empty runs and the wait"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Trigger on data, not on hope. A schedule asks the clock, a file arrival asks the landing zone, a table update asks the ledger, and a continuous job never asks."],
      ["recap", "Drop each idea on the trigger or part of the lot it describes."],
      ["note", "Note", "Whichever trigger starts it, the job's max concurrent runs decides whether an extra run waits or is skipped. Make every task safe to rerun."],
    ],
    log: ["● Recap: four triggers and a run limit", "✓ Trigger on data, not on hope · 8 of 8 steps"],
  },
};

/** Step 7's closing paragraph: it appears after the learner locks in an answer. */
export const STEP7_AFTER = "Try the what-if: change when the files land, and see which trigger keeps up.";

/** The Technical View chips per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Scheduled", "File arrival", "Table update", "Continuous"],
  2: ["quartz_cron_expression", "timezone_id", "Quartz cron syntax"],
  3: ["Scheduled trigger", "SQL condition (Beta)"],
  4: ["trigger.file_arrival", "trigger.table_update", "wait_after_last_change_seconds", "min_time_between_triggers_seconds"],
  5: ["continuous", "pause_status", "Restart run"],
  6: ["max_concurrent_runs", "queue", "skipped run"],
  7: ["File arrival trigger", "wait after last change", "Continuous"],
  8: ["trigger", "max concurrent runs", "queue"],
};
