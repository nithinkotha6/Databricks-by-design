import type { PanelSpec } from "../kit";
import { fmtInt, fmtMB } from "../ledger-room/artifacts";
import { ORDERS_BYTES, ORDERS_FILES, ORDERS_PARTS, PREDICT_JOB, SHUFFLE_PARTS, SLOTS } from "./plan";

/*
 * Lesson 03.03 · Lazy Plans → Jobs, Stages & Tasks: the teaching-panel copy (Depth 2). Spark facts are from the
 * Spark docs (RDD guide, Web UI, DAGScheduler and Dependency sources) and the Databricks docs (PySpark basics,
 * adaptive query execution, Spark UI). Numbers are filled in from the model, so the text and the scene agree.
 * There is no Synapse bridge for this lesson.
 */

const PARTS = ORDERS_PARTS.length;
const FILES = ORDERS_FILES.length;
const [S0, S1, S2, S3] = PREDICT_JOB.stages;
const WAVES_EXTRA = PARTS - SLOTS;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A Spark query is written as a chain of steps: read a table, keep some rows, pick some columns. It reads like work being done. It is not: Spark has not touched a single row."],
      ["para", "Watch the floor while the notebook gets its first three lines. The booth draws a **blueprint** with one node per line. Nothing else changes: no pallet leaves the yard, no worker starts, the hub stays idle. That is **lazy evaluation**: a line of code describes work, it does not do it."],
      ["para", "Write another line, then compare the blueprint with the floor."],
      ["note", "Real name", "The blueprint is Spark's **query plan**. Each line is a **transformation**. Spark waits for an **action** before it runs any of them."],
    ],
    log: ["● Notebook cell opened", "● Line 1: read orders added to the blueprint", "● Line 2: filter added", "● Line 3: select added", "✓ Blueprint has 3 nodes · 0 tasks run"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Every step you chain is a **transformation**: `filter`, `select`, `join`, `groupBy`. Each one returns a new DataFrame and adds one node to the blueprint. None of them reads data."],
      ["para", "Because Spark sees the whole plan before it runs any of it, it can choose a cheaper way to run it. That is why it waits."],
      ["para", "Chain a few steps. Watch the blueprint grow and the floor stay still."],
      ["note", "Watch for", "A chain costs nothing until an action runs it. The cost of every step you add arrives together, in the next step."],
    ],
    log: ["● Blueprint opened: read orders"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "An **action** asks for a result: `count()` returns a number, `write` saves a table. An action is the moment Spark acts: it releases the blueprint as a **job**."],
      ["para", "Press `count`. The booth cuts the blueprint into stages, deals one task per partition to the free slots, and the answer comes back. Then press `write` on the same plan: that is a second job, and it runs the whole plan again, from the files."],
      ["para", "Look at the last stage of the `count` job: one task adds up the counts of all the others. A `write` needs no such step."],
      ["note", "Real name", "One action, one **job**: `count` and `saveAsTable` each get their own row in the Spark UI. In a production pipeline the write is usually the only action, because every extra action is another run of the plan."],
    ],
    log: ["● Blueprint on the desk: nothing has run", "● Action pressed: blueprint released as a job", "● Booth cut the plan into stages", "● Stages ran, one after another", "✓ Job finished"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "Spark cuts the data into **partitions**, the pallets, and a task works on one partition at a time. Some steps never need to look at another pallet."],
      ["para", "A **narrow** step: each output partition comes from one input partition. `filter` and `select` are narrow. The pallet stays at its workstation and its load gets lighter."],
      ["para", "A **wide** step: an output partition needs rows from every input partition. `groupBy` must bring all the rows of one region to one place, `orderBy` must place every row in the overall order, and a `join` of two large tables must bring matching keys together. The rows travel through the sorting hub: a **shuffle**."],
      ["para", "Pick a step and watch where the pallets go."],
      ["note", "Real name", "These are Spark's two **dependency** types: narrow and wide (a shuffle dependency). `repartition` is wide too. Narrow steps can be pipelined one after another; a wide step is a barrier."],
    ],
    log: ["● Four input partitions, one on each pad", "● Tasks started: one per partition", "● Tasks finished", "✓ Done"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "The floor manager cuts a job at every shuffle. Narrow steps are **fused** into one **stage**: a line segment where each task runs all of them, one after another, on its own pallet. A wide step ends a stage. Its tasks hand their rows to the sorting hub, and the next stage starts after it. The red line is the cut."],
      [
        "para",
        `Each stage runs one **task** per partition. The first stage reads the files: the orders table's ${FILES} files (${fmtMB(ORDERS_BYTES, 0)}) are planned as ${PARTS} input partitions, so ${PARTS} tasks, and on ${SLOTS} slots the last ${WAVES_EXTRA === 1 ? "one waits" : `${WAVES_EXTRA} wait`} for a second round. After a shuffle the partition count is \`spark.sql.shuffle.partitions\`, ${SHUFFLE_PARTS} by default, so those stages have ${SHUFFLE_PARTS} tasks.`,
      ],
      ["para", "Pick a plan and an action, then count: **stages = shuffles + 1**. A `join` of two large tables shuffles both sides, and a `count` adds a shuffle of its own."],
      ["note", "Watch for", `On Databricks, adaptive query execution (AQE) can merge small shuffle partitions while the job runs, so a real stage may have fewer than ${SHUFFLE_PARTS} tasks. The lesson uses the default. It also runs the stages one after another: Spark can run independent stages, like the two scans of a join, side by side when slots are free.`],
    ],
    log: ["● Blueprint released as a job", "● Booth cut the plan at every shuffle", "● Stages ran, one after another", "✓ Job finished"],
  },
  6: {
    kind: "Predict",
    blocks: [
      ["para", "A query is about to be released as a job. Before it runs, work out how the floor manager will cut it."],
      [
        "predict",
        "How many stages will this job have? orders → filter(region = 'West') → join(customers, customer_id) → groupBy(region).sum(price) → write. Both tables are large, so the join shuffles both sides.",
        ["1 stage: it is one query, so one job and one stage.", "3 stages: two wide steps, plus one.", "4 stages.", "5 stages: one per step in the query."],
      ],
      [
        "reveal",
        `Option 3: ${PREDICT_JOB.stages.length} stages. The join shuffles both of its inputs and the groupBy shuffles once: ${PREDICT_JOB.shuffles} shuffles, and stages = shuffles + 1. Stage 0 reads orders and filters (${S0.tasks} tasks), stage 1 reads customers (${S1.tasks} tasks), stage 2 joins and starts the groupBy (${S2.tasks} tasks), and stage 3 finishes the groupBy and writes (${S3.tasks} tasks). The filter added no stage, and the write added none.`,
      ],
      ["note", "Watch for", "Count the shuffles, not the steps. A join of two large tables is two shuffles, one per input."],
    ],
    log: [
      "● Job released: write at the end of the plan",
      `● Plan cut into ${PREDICT_JOB.stages.length} stages`,
      "● Stage 0 and stage 1 wrote their rows to the hub",
      `● Stage 2: ${fmtInt(S2.tasks)} tasks`,
      `✓ Job finished · ${PREDICT_JOB.tasks} tasks in ${PREDICT_JOB.stages.length} stages`,
    ],
  },
  7: {
    kind: "Inspect",
    blocks: [
      ["para", "Everything you saw has a home in the **Spark UI**. The **Jobs** tab lists the jobs your actions started. Open a job and its **stages** are listed with their task counts and the bytes they read. Open a stage and its **tasks** are listed one by one, with the executor that ran each."],
      ["para", "Open the Spark UI and follow the job from step 6: first the timeline, then the stages, then the tasks of one stage. Pick a stage row and its line segment lights up on the floor."],
      ["note", "Real name", "On Databricks, open your compute's **Spark UI** tab: Jobs, Stages and Executors are there. This drawer is a simplified copy of those pages, with illustrative timings."],
    ],
    log: [`● Job 0 finished: ${PREDICT_JOB.stages.length} stages, ${PREDICT_JOB.tasks} tasks`, "● Spark UI opened on the Jobs tab"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "One action releases one **job**. The job is cut at every shuffle into **stages**, and each stage runs one **task** per partition. Narrow steps are fused into a stage; each wide step ends one."],
      ["recap", "Drop each idea onto the part of the floor it describes."],
      ["note", "Note", "Next: what happens inside the sorting hub, and why a shuffle costs so much."],
    ],
    log: ["● Recap: the job from step 6, finished", "✓ Floor tidy · 8 of 8 steps"],
  },
};

/** Step 6's extra paragraph after the answer is locked in. */
export const STEP6_AFTER = "The two tables each shuffle once for the join, then the groupBy shuffles again: three cuts make four stages.";

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["lazy evaluation", "query plan", "transformation"],
  2: ["DataFrame", "transformation", "query plan"],
  3: ["action", "job", "count()", "saveAsTable"],
  4: ["narrow dependency", "wide dependency", "shuffle"],
  5: ["stage", "task", "spark.sql.shuffle.partitions", "AQE"],
  6: ["stage", "shuffle", "ShuffleMapStage", "ResultStage"],
  7: ["Spark UI", "Jobs tab", "Stages tab", "event timeline"],
  8: ["job", "stage", "task", "shuffle"],
};
