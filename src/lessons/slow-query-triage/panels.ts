import type { PanelSpec } from "../kit";

/*
 * Lesson 14.02 · Slow Query Triage: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 14.02); the Synapse bridge card is generated from the learning map, not written here.
 * Field names come from the Azure Databricks docs: `system.query.history` (`waiting_at_capacity_duration_ms`, `waiting_for_compute_duration_ms`, `compilation_duration_ms`, `execution_duration_ms`,
 * `read_files`, `pruned_files`, `read_bytes`, `shuffle_read_bytes`, `spilled_local_bytes`) and the query profile (time spent, memory peak, rows per operator; a breakdown of scheduling, optimization and
 * execution time). The decision tree's thresholds are the COURSE's rules of thumb (the skew factor 5 is the default of `spark.sql.adaptive.skewJoin.skewedPartitionFactor`). Profiles are modelled except where
 * the scene says captured (small files 11.01, skew 11.04, spill 14.03 evidence).
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "The revenue dashboard took 74 seconds on Monday at 08:00. On Friday it felt quick, and nobody changed the query. A slow query is only a symptom, and the fix depends on the cause. So find the cause first."],
      ["para", "Every slow query is in one of five classes: **waiting**, **scan-bound**, **shuffle-bound**, **skewed** or **spilling**. The query profile holds the numbers that tell them apart. Pick a query and ask the questions in turn: the first yes is the diagnosis. The tree asks the cheap questions first: waiting, then the task numbers, then the operators."],
      ["note", "Real name", "The **query profile** and **Query History** show where the time went. `system.query.history` keeps the same fields as columns, for example `waiting_at_capacity_duration_ms`, `compilation_duration_ms`, `read_files`, `shuffle_read_bytes` and `spilled_local_bytes`. Two of the five profiles here are captured; the rest are modelled, and each card says which."],
    ],
    log: [],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Before a query does any work it may wait. It can **queue**, because every slot of the running clusters is busy. It can wait for a stopped warehouse to **start**. And it is **compiled** (planned) before the first task runs. None of this touches your data."],
      ["para", "Switch the warehouse and the queue, and run it again. The work itself takes about 16 seconds (modelled). The rest of the 74 seconds is waiting. When waiting is a large share of the wall-clock time (the course's rule of thumb: 40% or more), tuning the data cannot help. More capacity, or a warehouse that is already running, can."],
      ["note", "Real name", "In the query history, `waiting_at_capacity_duration_ms` is the time in the queue, `waiting_for_compute_duration_ms` the time waiting for compute to be provisioned, and `compilation_duration_ms` the time loading metadata and optimizing. Lesson 12.02 shows how a warehouse adds clusters."],
    ],
    log: [],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "A scan-bound query spends its time reading files. There are two causes. It opens **too many files**: each open costs a round trip, so thousands of tiny files are slow even when the bytes are few. Or it opens **files it did not need**, because nothing lets it skip them."],
      ["para", "Pick a cause and apply its fix. Compacting small files into a few right-sized ones removes the opens. Laying the table out by the filter column lets the file statistics rule files out, so a one-day query opens one file instead of all of them. The tables here are illustrative; the latency is modelled."],
      ["note", "Real name", "`read_files` and `pruned_files` in `system.query.history`: many read and few pruned is the sign. The fixes are `OPTIMIZE`, liquid clustering (`CLUSTER BY`) and file statistics: lessons 11.01 to 11.03."],
    ],
    log: [],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "A shuffle moves rows between machines so that matching keys meet. It writes to disk and sends data over the network, so it is one of the most expensive steps. A shuffle-bound query spends most of its time in **Exchange** operators, and its shuffle sizes are large."],
      ["para", "If one side of a join is small, copy it to every executor instead: a **broadcast join**. The big side stays where it is. Spark does this by itself when the small side is under `spark.sql.autoBroadcastJoinThreshold` (10 MB by default). A bigger one needs a hint. Try the 40 MB table: it is over the threshold."],
      ["note", "Real name", "`Exchange` in the plan, `shuffle_read_bytes` in the query history, `BroadcastHashJoin` when the small side is copied. The hint is `BROADCAST(table)` in SQL or `broadcast(df)` in the DataFrame API. AQE can also coalesce many tiny shuffle partitions (lessons 03.04, 03.05, 04.03)."],
    ],
    log: [],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "A stage ends when its last task ends. If one task holds far more data than the others, 31 of 32 tasks finish together and their slots sit idle while one runs on. This is **data skew**. The signal is in the task numbers: the longest task is many times the median."],
      ["para", "This is a real captured run: the join of lesson 11.04 on open-source Spark on a laptop, so read the ratios, not the seconds. Switch AQE's skew join on: it splits the hot partition into several tasks, and the straggler shrinks. On the laptop the stage itself was not faster; only the longest task was."],
      ["note", "Real name", "The stage page's **Summary Metrics** list the minimum, quartiles, median and maximum of the task durations. AQE's skew join is `spark.sql.adaptive.skewJoin.enabled`. Lesson 11.04 shows salting and the other fixes."],
    ],
    log: [],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "A task keeps its data in memory while it sorts, joins or aggregates. When the data does not fit in the memory the task may use, Spark writes the rest to local disk and reads it back. That is **spill**. Nothing fails, but each spilled task is slower, and when many tasks spill the whole query is."],
      ["para", "The tasks on an executor share its memory, so each may hold only a slice. Here 8 tasks share an 8 GB executor (illustrative), and each partition is bigger than a task's slice. Give each task less data (more shuffle partitions) or more memory (a node with more memory per core) and the spill goes away. A captured run shows the same effect."],
      ["note", "Real name", "`spilled_local_bytes` in the query history; `Spill (Memory)` and `Spill (Disk)` in the Spark UI. `spark.sql.shuffle.partitions` sets the number of shuffle partitions. Lesson 14.03 covers executor memory in detail."],
    ],
    log: [],
  },
  7: {
    kind: "Predict",
    blocks: [
      ["para", "Three more slow queries, three profile cards. Read each card: its fields are the ones the tree reads. Then pick the class. The answers are graded by the decision tree of this lesson, so a close call goes to the first question that says yes."],
      ["note", "Note", "The thresholds are the course's rules of thumb, not Databricks settings: waiting is 40% of the time or more, the longest task is 5× the median or more, 10% of the tasks spill or more, shuffle is 40% of the time or more. Anything else is read as scan-bound."],
    ],
    log: [],
  },
  8: {
    kind: "Fix it",
    blocks: [
      ["para", "Each class has a lever that fits it. Pick a slow query and a lever, then apply it. The right lever cuts the biggest bucket of time. A wrong lever touches a small bucket, and the query stays slow. That is why you diagnose first."],
      ["para", "The before and after bars are modelled by simple rules, and say so. Where a captured run of the same lever exists, its numbers sit under the bars. They come from open-source Spark on a laptop, so read the ratios, not the seconds. Waiting has no captured run."],
      ["note", "Real name", "Levers: a warehouse with more clusters, or a running one; `OPTIMIZE` and `CLUSTER BY`; a `BROADCAST` hint; AQE's skew join or salting; more shuffle partitions or a node with more memory per core."],
    ],
    log: [],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "Slow is a symptom. Rule out waiting first: a queued or starting query needs capacity, not a data fix. Then read the task numbers (skew, spill) and the operators (shuffle, scan). Each class has its own lever."],
      ["recap", "Drop each fix on the question it answers."],
      ["note", "Note", "The tree is a rule of thumb for the first diagnosis. Lesson 14.03 goes deeper into memory and spill."],
    ],
    log: ["● Recap: waiting first, then skew, spill, shuffle and scan", "✓ Five classes, five levers · 9 of 9 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["query profile", "Query History", "system.query.history", "wall-clock duration"],
  2: ["waiting_at_capacity_duration_ms", "waiting_for_compute_duration_ms", "compilation_duration_ms", "queue"],
  3: ["read_files", "pruned_files", "OPTIMIZE", "data skipping"],
  4: ["Exchange", "shuffle_read_bytes", "BroadcastHashJoin", "autoBroadcastJoinThreshold"],
  5: ["Summary Metrics", "skewJoin.enabled", "max ÷ median", "straggler task"],
  6: ["Spill (Memory)", "Spill (Disk)", "spilled_local_bytes", "spark.sql.shuffle.partitions"],
  7: ["query profile", "decision tree", "waiting", "skew"],
  8: ["OPTIMIZE", "BROADCAST hint", "AQE skew join", "max clusters"],
  9: ["waiting", "scan-bound", "shuffle-bound", "skewed", "spilling"],
};
