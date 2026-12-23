import type { PanelSpec } from "../kit";
import { answerOf, fmtMs, JOBS, STAGES, sum } from "../repair-bay";
import { AQE_FACTS, DATA_NOTE, MODELLED_NOTE, PROVENANCE, ROWS_RATIO, TIME_RATIO, x1 } from "./model";

/*
 * Lesson 14.01 · Spark UI & Query Profile: the teaching-panel copy (Depth 1: one or two short paragraphs per step, at most one "Real name" note). Mirrors docs/learning-map.md (entry 14.01);
 * the Synapse bridge card is generated from the learning map, not written here. The demo query is the REAL captured skewed join of 11.04 (open-source Spark local mode on a laptop, via the
 * Repair Bay kit): ratios, never seconds. Job id 6, the four-executor table and the time per operator are illustrative or modelled and say so on screen. Docs facts used: Spark UI tabs and
 * the Jobs > Stages > Tasks drill-down (Azure Databricks "Debugging with the Spark UI"), the query profile page (query history, Top operators, Time spent / Memory peak / Rows, Open in Spark UI).
 */

const slowest = answerOf("slowest-stage");
const biggestRead = answerOf("largest-shuffle-read");
const job = JOBS[0];
const tasksAll = sum(STAGES.map((s) => s.tasks));

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", `The Spark UI is the plan you met in lesson 03.03, drawn as tables. A **job** is one action, a **stage** is a run of work between shuffles, a **task** is one slice of work on one partition. Here one query ran as ${JOBS.length} job with ${STAGES.length} stages and ${tasksAll} tasks. Click a stage on the screen and its line lights up on the floor.`],
      ["para", `The numbers were ${PROVENANCE}. ${DATA_NOTE}. ${MODELLED_NOTE}`],
      ["note", "Real name", "The Spark UI tabs are Jobs, Stages, Storage, Environment, Executors and SQL / DataFrame. On Azure Databricks, open your compute on the Compute page and click its **Spark UI** tab."],
    ],
    log: ["● The query ran as one job, four stages", "● Stage rows on the screen match the lines on the floor", "✓ The UI is the plan as tables"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Start wide and go narrow. The **Jobs** tab has one row per job. Click a job to see its stages, and a stage to see its tasks. At every level ask the same question: which row is the longest or the biggest?"],
      ["para", "Your first mission: find the slowest stage. A stage lasts until its last task finishes, so one slow task sets the stage's time. A correct click flies the factory to that line."],
      ["note", "Real name", `Jobs tab, then a job's Description, then a stage's Description opens its Tasks list. A grey stage in a job's graph is **skipped**, not failed: in a second real run (AQE off, then on) the same kind of join showed ${AQE_FACTS.jobsOff} jobs, then ${AQE_FACTS.jobsOn} jobs with ${AQE_FACTS.skipped} skipped stages.`],
    ],
    log: ["● Jobs tab: one job", "● Click the job: its stages", "✓ Click a stage: its tasks"],
  },
  3: {
    kind: "Inspect",
    blocks: [
      ["para", `A stage's page summarises its tasks as **Summary Metrics**: the minimum, 25th percentile, median, 75th percentile and maximum of each metric. Compare Max with Median. In a healthy stage they are close. Here the slowest task took **${x1(TIME_RATIO)}** the median time and read **${x1(ROWS_RATIO)}** the median rows: one task is holding the stage up. This is **skew**.`],
      ["para", `This is the join stage of the captured run: ${PROVENANCE}. GC time is modelled. The laptop was loaded: read the ratios, not the seconds. Switch on **Flag the outliers** to paint the Max column and raise the slow pallet.`],
      ["note", "Real name", "**Summary Metrics for N Completed Tasks** on the stage page, with the columns Min, 25th percentile, Median, 75th percentile and Max."],
    ],
    log: ["● Stage 17 finished: summary metrics are in", `▲ Max is ${x1(TIME_RATIO)} the median task time`, "✓ A long tail means skew"],
  },
  4: {
    kind: "Inspect",
    blocks: [
      ["para", "Three columns say what a stage cost. **Shuffle Read** is data fetched from other tasks' output. **Shuffle Write** is data a stage hands to the next one. **Spill** is data pushed from memory to disk because a task ran out of room (a Memory and a Disk figure)."],
      ["para", `Two missions: find the stage with the largest shuffle read, then the task that spilled. Shuffle Write on this screen is derived from the captured reads. The rest is ${PROVENANCE}.`],
      ["note", "Real name", "**Shuffle Read**, **Shuffle Write**, **Spill (Memory)** and **Spill (Disk)** in the Stages and Tasks tables."],
    ],
    log: ["● Stages tab: compare Shuffle Read", "● Tasks tab: compare Spill", "✓ One stage read the most; one task spilled"],
  },
  5: {
    kind: "Inspect",
    blocks: [
      ["para", "The **SQL / DataFrame** tab draws the physical plan you met in track 04, with the metrics each operator reported. It ties a slow stage to the operator inside it. Click an operator and its stage lights up on the floor."],
      ["para", `Mission: find the operator with the most time. In this plan the Exchange and join lines are captured, the rest is the standard shape of the query, and the time per operator is a **modelled** share of each stage's real duration.`],
      ["note", "Real name", AQE_FACTS.sortMetrics.length ? `In a second real capture the **Sort** node reported ${AQE_FACTS.sortMetrics.map((m) => `\`${m}\``).join(", ")}: the operator-level view of memory and spill.` : "Each operator card carries its own metrics: rows, time, spill."],
    ],
    log: ["● SQL tab: the plan, one card per operator", "● Click an operator: its stage lights up", "✓ The operator with the most time found"],
  },
  6: {
    kind: "Inspect",
    blocks: [
      ["para", "On a **SQL warehouse** or **serverless compute** you read the **query profile**. Open a query from Query History to see its status, wall-clock duration, aggregated task time and I/O, then a graph of operators with Time spent, Memory peak and Rows. **Top operators** lists the longest-running ones."],
      ["para", "Mission: find the top operator again, now in the profile. Same query, same answer. Shape from the Azure Databricks docs; the values come from the captured run or are modelled, and some labels on this screen are simplified: your workspace's may differ."],
      ["note", "Real name", "Query History, then the query, then **See query profile**. A query served from the query cache has no profile. For Databricks SQL queries the kebab menu has **Open in Spark UI**."],
    ],
    log: ["● Query profile: the receipt of one query", "● Operators sorted by time spent", "✓ The same operator comes out on top"],
  },
  7: {
    kind: "Predict",
    blocks: [
      ["para", "A teammate says the pipeline is late because \"stage 4 is slow\". You know the stage. You need to know **why**. Decide which view to open before the screen shows it."],
      [
        "predict",
        "Which view answers \"Why is stage 4 slow?\"",
        [
          "The Jobs tab: it lists how long every job took.",
          "The stage's own page: Summary Metrics and the task table.",
          "The Executors tab: it shows which machine is busy.",
          "The Environment tab: it lists the Spark settings.",
        ],
      ],
      [
        "reveal",
        `The stage's own page. Its Summary Metrics and task table show whether one task is far longer than the median (skew), whether tasks spilled, and how much each task read from the shuffle. The Jobs tab only tells you **that** a stage is slow. The Executors tab sums up machines, not one stage. In our run the stage page shows a ${x1(TIME_RATIO)} max-to-median gap and one spilled task.`,
      ],
      ["note", "Watch for", "The slowest stage tells you where to look, not what is wrong. The cause is on the stage's page."],
    ],
    log: ["● Stage 4 is slow: which view says why?", "● The stage page opens", "✓ Max ÷ median and spill: the cause"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", `Start from the slowest stage, not from a request ID. Find it by Duration, open its tasks, then read the columns and the plan to see what cost the time. In our run the slowest stage was ${slowest.stageId} (${slowest.value})${biggestRead.stageId === slowest.stageId ? ", and it also read the most from the shuffle" : ""}.`],
      ["recap", "Drop each idea on the part of the control room it describes."],
      ["note", "Note", "Lesson 14.02 turns this into a decision tree: waiting, scanning, shuffling, skewed or spilling."],
    ],
    log: ["● Recap: the wall and the floor", `✓ ${fmtMs(job.durationMs)} job: start from the slowest stage`],
  },
};

/** Step 7's text after the answer is locked in. */
export const STEP7_AFTER = "Open each view and see what it tells you about the slow stage.";

/** The Technical View chips per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Spark UI", "job", "stage", "task"],
  2: ["Jobs tab", "Stages tab", "Tasks table", "skipped stage"],
  3: ["Summary Metrics", "Duration", "max ÷ median", "skew"],
  4: ["Shuffle Read", "Shuffle Write", "Spill (Memory)", "Spill (Disk)"],
  5: ["SQL / DataFrame", "physical plan", "Exchange", "SortMergeJoin"],
  6: ["query profile", "Top operators", "Time spent", "Memory peak"],
  7: ["stage page", "Summary Metrics", "task table", "Executors tab"],
  8: ["slowest stage", "Tasks table", "SQL tab", "query profile"],
};
