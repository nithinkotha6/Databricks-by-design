import type { PanelSpec } from "../kit";
import { STORY } from "../repair-bay";

/*
 * Lesson 14.05 · The 2 a.m. incident drill (capstone, Depth 1): the teaching-panel copy. The Synapse Bridge card comes from the learning map (not written here).
 * REAL: the schema-mismatch error text (../repair-artifacts: Delta Lake 4.0.0 on Spark 4.0.1, local mode) and the skew numbers (../tuning-artifacts, the 11.04 run).
 * DOCUMENTED SHAPE, placeholder values: the job run history, the pipeline event log, the lineage rows, `system.billing.usage`. ILLUSTRATIVE: every name, time, DBU figure and count.
 */

const COL = `\`${STORY.newColumn}\``;

export const CORRECT_3 = "1";

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", `It is ${STORY.page} and you are on call. The page says the gold sales dashboard has been stale since ${STORY.staleSince}. Everything else looks green: the trouble is somewhere behind the dashboard.`],
      ["para", "This drill replays one night. The clues are spread across the job run history, the pipeline event log, the Spark UI, lineage and the system tables. Each fix lights part of the factory again, and at the end you write the incident's root-cause analysis (RCA)."],
      ["note", "Real name", `The dashboard is **Revenue overview**, reading the view \`contoso.gold.v_revenue_daily\`. Names, times and counts are illustrative; the error text and the skew numbers come from real runs and are labelled where they appear.`],
    ],
    log: ["● The page arrives: the gold dashboard is stale", "▲ The report screen still shows data from 01:10", "● Everything else on the strip looks green"],
  },
  2: {
    kind: "Inspect",
    blocks: [
      ["para", "Start at the first failure, not the loudest one. Open the job run history and the pipeline event log and pick the first failed row in each. The rows after it are only what it caused."],
      ["para", "The run history shows tasks marked Upstream failed: they never started. The event log's earliest error names what the stream could not read. Both tables show the documented shape with placeholder values; the third tab holds a real captured error text."],
      ["note", "Real name", "The run history is **Jobs → contoso-nightly → Runs**. The pipeline **event log** has `timestamp`, `event_type`, `level`, `message` and `error`. Shape from the Azure Databricks docs; values are placeholders."],
    ],
    log: ["● The strip looks green except the dashboard", "● Pick the first failed task in the run history", "● Pick the earliest error in the event log"],
  },
  3: {
    kind: "Predict",
    blocks: [
      ["para", "The earliest error names a field the stream did not expect. Four things could stop ingestion in the night. The files that landed are on the belt."],
      ["predict", "Which upstream change stopped ingestion?", ["The storage account key expired", "The source added a new column", "A column's type changed", "The cluster ran out of memory"]],
      ["reveal", `The source added a column. The error names the field, ${COL}, which the stream's schema did not have. A type change would name a type, an expired key would be a permission error, and out of memory would name an executor. The files before 00:42 matched the schema; the first file with the column stopped the stream.`],
      ["note", "Real name", "With `cloudFiles.schemaEvolutionMode` = `addNewColumns`, Auto Loader stops the stream when a new column appears, saves the new schema, and a restart picks it up (lesson 07.03)."],
    ],
    log: ["● Five files landed between 00:10 and 00:50", "● You choose the upstream change", `✓ The source added ${STORY.newColumn} at ${STORY.schemaChange}`, "▲ The stream stopped at the first file with the column"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", `One change, a chain of failures. The source added a column at ${STORY.schemaChange}. Auto Loader stopped the stream at ${STORY.streamStopped}. The job retried, but the write into bronze was refused each time, so the retries ran out at ${STORY.retriesOut}. The tasks after it never ran, gold was not refreshed, and the dashboard went stale at ${STORY.staleSince}.`],
      ["para", "Fixing the last link changes nothing: you fix the first one, and the chain can restart. Two more faults hide behind these: you will meet them as you go."],
      ["note", "Real name", "A task whose dependency fails ends as **Upstream failed** and never starts (lesson 10.04). A materialized view that is not refreshed keeps serving its last result (lesson 09.02)."],
    ],
    log: [`✕ ${STORY.schemaChange} The source adds a column`, `✕ ${STORY.streamStopped} Auto Loader stops the stream`, `✕ ${STORY.retriesOut} The retries run out; the tasks after it never start`, `✕ ${STORY.staleSince} Gold is not refreshed: the dashboard is stale`],
  },
  5: {
    kind: "Fix it",
    blocks: [
      ["para", `Three actions, in order. Evolve the schema, so bronze accepts ${COL} and the older rows read NULL for it. Restart the stream from its checkpoint, so it picks up the new schema. Then repair the run: it re-runs the failed task and the tasks after it, and keeps what already succeeded.`],
      ["para", "Try them out of order and watch what happens: a restart or a repair while the cause is still there fails again. Lessons 07.03, 06.02 and 10.04 explain each part."],
      ["note", "Real name", "`mergeSchema` on a Delta write (or `ALTER TABLE ... ADD COLUMN`). **Repair run** re-runs unsuccessful tasks and, with `rerun_dependent_tasks`, the tasks that depend on them."],
    ],
    log: ["● The chain is on the board: the cause comes first", "● Evolve the schema", "● Restart the stream", "● Repair the run"],
  },
  6: {
    kind: "Inspect",
    blocks: [
      ["para", "The window the stream missed has to be loaded again, in every table downstream of bronze. Lineage lists them as rows. A table holds data, so it needs the backfill. A view holds none and the dashboard reads the view, so they follow once gold is right."],
      ["para", "Mark the rows that need a backfill. Each one lights its thread on the genealogy board."],
      ["note", "Real name", "`system.access.table_lineage`: one row per read or write, with `source_table_full_name` and `target_table_full_name`. Power BI reports are outside automatic lineage: check them by hand (lesson 05.06). Shape from the docs; values are placeholders."],
    ],
    log: ["● Bronze is the broken table", "● Mark the tables that need the missing window loaded again", "● Views and the dashboard follow by themselves"],
  },
  7: {
    kind: "Break it",
    blocks: [
      ["para", "The backfill runs, and it crawls. The Spark UI's task summary shows why: one task runs far longer than the rest and holds the whole stage open. It is the skewed key of lesson 11.04: a hot key sends most of the rows to one task."],
      ["para", "The numbers are from the captured 11.04 run on invented orders, not measured on the Contoso estate. Read the ratios, not the seconds."],
      ["note", "Real name", "Spark UI → Stages → a stage → **Summary Metrics** (Min, 25th percentile, Median, 75th percentile, Max) and the **Tasks** table. Lesson 14.01 reads this screen."],
    ],
    log: ["● The backfill starts: stages 15 and 16 finish", "● Stage 17 runs: 31 tasks finish quickly", "▲ One task keeps running: it holds the stage open", "✕ The longest task is about 11 times the median"],
  },
  8: {
    kind: "Fix it",
    blocks: [
      ["para", "Pick a fix, apply it, then confirm in the Spark UI: the stage page must show no task far above the median. AQE's skew join splits the big partition. Splitting the NULL keys helps only the NULL half. More workers add machines, not partitions."],
      ["para", "In the capture the stage as a whole was not faster on a 4-core laptop: the win is that no single task holds it. Lesson 14.01 shows how to read the page."],
      ["note", "Real name", "`spark.sql.adaptive.skewJoin.enabled`. The capture lowered the skew thresholds (factor 2, 1 MB) so a laptop-sized table would trigger it; the defaults are higher (lesson 11.04)."],
    ],
    log: ["● Choose a fix for the skewed key", "● Apply it and run the backfill again", "● Read the stage page in the Spark UI"],
  },
  9: {
    kind: "Inspect",
    blocks: [
      ["para", "The bill spiked too. `system.billing.usage` shows who and what: one all-purpose cluster bills every hour with no job id, since Friday afternoon. An investigation cluster that nobody stopped."],
      ["para", "Two parts to the fix: stop it now, and make auto-termination the rule so it cannot happen again (lesson 10.02). Open the table, then stop the cluster."],
      ["note", "Real name", "`system.billing.usage`: `usage_date`, `sku_name`, `billing_origin_product`, `usage_quantity`, `usage_unit` and `usage_metadata` (`cluster_id`, `job_id`). Shape from the Azure Databricks docs; values are placeholders."],
    ],
    log: ["● The power meter reads high: nobody is running anything", "▲ One all-purpose cluster bills every hour with no job id", "● Stop it, and require auto-termination"],
  },
  10: {
    kind: "Recap",
    blocks: [
      ["para", "The RCA has four fields: how the incident was detected (and what should have caught it sooner), what caused it and how it spread, what you did, and what changes so it does not repeat."],
      ["para", "In Synapse this hunt meant querying the dedicated pool's DMVs and the monitoring hub. Here every clue was a screen or a table: run history, event log, Spark UI, lineage and system tables."],
      ["recap", "Drop each line onto the RCA field it belongs to."],
      ["note", "Note", "The drill used lessons 05.06, 07.03, 10.02, 10.04, 11.04 and 14.01. Names, times and counts are illustrative."],
    ],
    log: ["● Recap: detect, diagnose, fix, prevent", "✓ The RCA is filed: the incident is closed"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Revenue overview", "contoso.gold.v_revenue_daily", "alert"],
  2: ["Runs", "event_log", "Upstream failed", "UNKNOWN_FIELD_EXCEPTION"],
  3: ["schemaEvolutionMode", "addNewColumns", "UnknownFieldException", "_schemas"],
  4: ["Upstream failed", "materialized view", "retries"],
  5: ["mergeSchema", "checkpoint", "Repair run", "rerun_dependent_tasks"],
  6: ["system.access.table_lineage", "source_table_full_name", "target_table_full_name"],
  7: ["Summary Metrics", "Tasks table", "skewed partition"],
  8: ["spark.sql.adaptive.skewJoin.enabled", "AQE skew join", "Summary Metrics"],
  9: ["system.billing.usage", "usage_metadata.cluster_id", "auto_termination_minutes", "cluster policy"],
  10: ["RCA", "detect", "diagnose", "fix", "prevent"],
};
