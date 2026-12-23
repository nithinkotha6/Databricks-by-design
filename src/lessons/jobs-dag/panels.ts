import type { PanelSpec } from "../kit";

/*
 * Lesson 10.01 · Jobs, Tasks & the DAG: the teaching-panel copy (Depth 1: one or two short paragraphs a step, at most one Real name note). Mirrors docs/learning-map.md (entry 10.01).
 * The Synapse bridge card is generated from the learning map, not written here. Names, run-if options, statuses, defaults and syntax come from the Azure Databricks docs
 * (Lakeflow Jobs: task dependencies, If/else, For each, task values, compute for jobs). Every duration, row count, region and run date in the scenes is modelled or illustrative.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A **Lakeflow job** runs **tasks**. One long notebook does a whole night's work in a single run: it has one status, and a failure late in it means finding the cell and running the notebook again from the top. Split the work into tasks and every step has its own status, its own retries and its own place in the graph."],
      ["para", "Press **Show me** to run the same night both ways. `contoso-nightly` is an **illustrative** job that stands in for our nightly Synapse ETL, and every duration is **modelled**. Tasks with no arrow between them can start together."],
      ["note", "Real name", "Lakeflow Jobs (formerly Databricks Workflows) orchestrates the work. A job's tasks and their dependencies form a directed acyclic graph, a **DAG**."],
    ],
    log: [],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Every task has a **type** that says what it runs: a **notebook**, a **SQL** file or query, a **pipeline** update, a **dbt** project, or a **Python wheel**. Click a task to see where it runs."],
      ["para", "**SQL** and **dbt** tasks run on a **SQL warehouse**. A **pipeline** task runs on the **pipeline's own compute**. **Notebook** and **Python wheel** tasks run on **job compute**: serverless is the recommended choice, and lesson 10.02 compares the options. The five tasks are **illustrative**."],
      ["note", "Real name", "In the Jobs API the five are `notebook_task`, `sql_task`, `pipeline_task`, `dbt_task` and `python_wheel_task`. There are more types, such as Python script, JAR and Run Job."],
    ],
    log: [],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "A task lists the tasks it **depends on**. Press **Add next task** to build `contoso-nightly`: each arrow means \"wait for\". Databricks runs upstream tasks first and as many tasks in parallel as it can, so `extract_api`, which has no arrow from `ingest_landing`, starts with it. Run the job to watch."],
      ["para", "A **Run if** option says when a task runs once its dependencies are done. The default is **All succeeded**; the others are **At least one succeeded**, **None failed**, **All done**, **At least one failed** and **All failed**. `notify` uses **None failed**, so it runs after either branch of the next step."],
      ["note", "Real name", "In the Jobs API the option is `run_if`: `ALL_SUCCESS`, `AT_LEAST_ONE_SUCCESS`, `NONE_FAILED`, `ALL_DONE`, `AT_LEAST_ONE_FAILED` and `ALL_FAILED`."],
    ],
    log: [],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "An **If/else condition** task routes the run on a true-or-false expression. `check_rejects` asks whether `rows_rejected` is greater than 0: **true** sends the rejects to a review task, **false** carries on to gold. The branch that is not taken is marked **Excluded**."],
      ["para", "A **For each** task runs one nested task once per item of a list: here the gold refresh runs once per region. **Concurrency** is how many iterations run at the same time; the default is 1 and this job sets 4. Change the inputs and run it again. The regions are **illustrative** and the durations **modelled**."],
      ["note", "Real name", "`condition_task` has the outcomes `true` and `false`. `for_each_task` has `inputs`, `concurrency` and one nested `task`, which cannot be another For each."],
    ],
    log: [],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "A task can hand a value to the tasks after it. The `dq_check` notebook sets the **task value** `rows_rejected`, and the if/else task reads it with a **dynamic value reference**: `{{tasks.dq_check.values.rows_rejected}}`. The reference names the task and the key."],
      ["para", "Pick a value and send it: it travels along the arrow and decides the branch. Job-level settings are read the same way, as **job parameters**: `{{job.parameters.<name>}}`. The row counts are **illustrative**."],
      ["note", "Real name", "Databricks recommends referencing a task value with the dynamic value reference in a task's parameters rather than calling `dbutils.jobs.taskValues.get` in the notebook. A task value is limited to 48 KiB of JSON."],
    ],
    log: [],
  },
  6: {
    kind: "Predict",
    blocks: [
      ["para", "Eight tasks, A to H. A feeds B and C. D and E wait for both B and C; F waits for B and G for C; H waits for D and G. The tags on the arrows are the **Run if** options: D has the default, **All succeeded**. **B fails**, with no retries. Before it runs, decide what happens to every other task."],
      [
        "predict",
        "Task B fails. Which tasks run, and how are the others marked?",
        [
          "Only A and C run. Everything that depends on B is Upstream failed.",
          "A, C, E, F and H run. D is Upstream failed and G is Excluded.",
          "A, C, F and G run. D, E and H are Upstream failed.",
          "A and C finish and the job stops: D to H never start.",
        ],
      ],
      [
        "reveal",
        "A, C, E, F and H run. D keeps the default All succeeded, so with B failed it is marked Upstream failed. E needs at least one success and C succeeded, so it runs. F handles a failure of B, so it runs. G handles a failure of C, which did not fail, so it is Excluded and never runs. H is All done, so it runs once D and G are settled, whatever their outcome.",
      ],
      ["note", "Watch for", "An **Excluded** task counts as successful for the tasks after it; an **Upstream failed** task counts as failed."],
    ],
    log: [],
  },
  7: {
    kind: "Inspect",
    blocks: [
      ["para", "Every run is recorded. The **runs matrix** has a column per run and a row per task, so you see at a glance where a night failed and what was skipped. The **timeline** shows each task's attempts on one run's clock, and the **run strip** is one run as a segment per task."],
      ["para", "Today's run is **modelled**: `bronze_to_silver` fails once and its retry succeeds. The earlier nights are **illustrative**. The drawer holds the shape of the **run object** the Jobs API returns and the task rows in `system.lakeflow`: shape from the Azure Databricks docs; values are placeholders."],
      ["note", "Real name", "`GET /api/2.2/jobs/runs/get` returns the run with a `tasks` array and a `repair_history`. `system.lakeflow.job_task_run_timeline` records task runs."],
    ],
    log: [],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "The DAG is the **contract**: which tasks exist, what each one waits for, what runs when something fails, and where the run branches or fans out. Databricks runs what the graph says, so the order is not written into the tasks."],
      ["recap", "Drop each idea on the task it describes."],
      ["note", "Note", "When a job runs, and on what compute, are the next lessons: 10.02 and 10.03."],
    ],
    log: [],
  },
};

export const STEP6_AFTER = "Try the what-if: fail A or C instead and watch the marks change.";

/** The Technical View chips per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Lakeflow job", "task", "DAG"],
  2: ["notebook_task", "sql_task", "pipeline_task", "dbt_task", "python_wheel_task"],
  3: ["depends_on", "Run if dependencies", "run_if"],
  4: ["If/else condition", "For each", "concurrency"],
  5: ["task value", "dbutils.jobs.taskValues", "dynamic value reference"],
  6: ["Upstream failed", "Excluded", "Run if"],
  7: ["runs matrix", "jobs/runs/get", "system.lakeflow"],
  8: ["DAG", "Run if", "If/else condition", "For each"],
};
