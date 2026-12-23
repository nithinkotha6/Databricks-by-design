import type { PanelSpec } from "../kit";

/*
 * Lesson 10.02 · Choosing Job Compute: the teaching-panel copy. Mirrors docs/learning-map.md (entry 10.02). Facts come from the Azure Databricks docs (Configure compute for jobs;
 * Run Lakeflow Jobs with serverless compute; Choose a performance mode; Serverless compute limitations; Configure classic compute for Lakeflow Jobs; compute policies; the billable
 * usage system table). Every start-up time, DBU rate, slow-down, idle timeout and cost in the scenes is MODELLED and labelled so; cost is an index, never a price. The Synapse
 * Bridge card is generated from the learning map, not written here.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A Lakeflow job is a set of tasks, and every task needs **compute** to run on: a crew of machines with one driver and several workers. Tonight's job has five tasks: an API extract, two cleaners, an enricher and a packaged wheel."],
      ["para", "There are three ways to staff it. A **job cluster** is hired for this run and released after it. **Serverless compute** is handed out by Databricks from a pool that is already warm. An **all-purpose cluster** stays on the payroll for people working in notebooks. Pick a crew and run the night."],
      ["para", "Only notebook and wheel tasks use this kind of compute. SQL tasks run on a SQL warehouse and pipeline tasks use the pipeline's own compute. So the Synapse SQL scripts and stored procedures of the Contoso estate would become SQL tasks on a warehouse, and this lesson times the notebook and wheel tasks."],
      ["note", "Real name", "The crews are **job compute** (a job cluster or serverless compute for jobs) and an **all-purpose cluster**. Start-up times, DBU rates and costs in this lesson are modelled, not measured."],
    ],
    log: ["● The night starts: five tasks wait for a crew", "● Crew chosen", "● The crew is ready", "✓ All five tasks have run"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **job cluster** is created when a run starts and terminated when it ends. Press **Run the night**: the boot bar fills while the machines start. No task can begin before the crew is up."],
      ["para", "After the last task the cluster terminates and lifts off. Nothing stays on, so nothing is billed. The next run hires a new crew: a job cluster belongs to one run."],
      ["para", "You choose how many workers to hire. With too few, the heavy tasks take longer. With too many, workers stand idle and you pay for them."],
      ["note", "Real name", "**Job cluster** (jobs compute): the Jobs scheduler creates it for the run and terminates it when the run finishes. The 4 min 30 s start-up is modelled."],
    ],
    log: ["● The run starts: a job cluster is hired", "● The boot bar fills while the machines start", "● The crew is ready: tasks begin", "✓ The last task ends: the cluster terminates"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Serverless compute for jobs** has no cluster for you to create. Databricks manages the compute and keeps a pool of warm machines, so a run is handed a crew instead of waiting for one to start."],
      ["para", "It scales for you: autoscaling is on automatically, so the crew grows for a heavy task and shrinks after it. In this model the meter runs only while tasks run."],
      ["para", "The **performance mode** sets the trade. **Performance-optimized** (the default) typically starts in under a minute. **Standard** typically starts in 4 to 6 minutes and uses fewer DBUs, which suits a nightly batch that can wait. Switch the mode and compare."],
      ["note", "Real name", "Serverless needs Unity Catalog and supports notebook, Python script, dbt, Python wheel and JAR tasks. No init scripts, no Maven coordinates, no R. Start-up (30 s and 5 min) and the DBU factor are modelled inside the docs' ranges."],
    ],
    log: ["● The run starts: a crew is handed out of the warm pool", "● The crew is ready: tasks begin", "● The crew grows and shrinks with each task", "✓ The last task ends: the crew returns to the pool"],
  },
  4: {
    kind: "Break it",
    blocks: [
      ["para", "The nightly job now runs on the team's **all-purpose cluster**, the one people use for notebooks. It is already running, so there is no start-up. That looks like a win."],
      ["para", "Add notebook users. They share the same cores, so the job slows down: jobs on all-purpose compute often wait on competing work. And when the job ends nobody switches the cluster off. It stays up, and billed, until the idle timer runs out."],
      ["para", "Azure Databricks also bills all-purpose compute at a different rate than jobs compute, and the usage rows of a job on all-purpose compute carry no job id. Switch production back to a job cluster and compare."],
      ["note", "Watch for", "Databricks recommends against all-purpose compute for production jobs. Fair uses are developing a job and short jobs that run often. The slow-down per user, the idle timeout and the rate are modelled."],
    ],
    log: ["● The nightly job starts on the shared cluster: no start-up", "● Notebook users compete for the same cores", "● The job ends but the cluster stays up", "▲ Idle time is still billed"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "The tasks of a job can **share one cluster**. The first task starts it and the last one ends it. You wait for one start-up, and every later task starts straight away."],
      ["para", "Or give **each task its own cluster**. Every task then waits for its own start-up and pays for it. Flip the switch and watch the boot bar fill again and again."],
      ["para", "Sharing has a cost too: the cluster stays on while tasks that do not use it run, and the tasks share one driver. If tasks need isolation from each other, give them separate compute."],
      ["note", "Real name", "A **shared job cluster** is scoped to one run: other jobs, and other runs of the same job, cannot use it. Libraries cannot be declared in its configuration: use the task's dependent libraries or a job environment."],
    ],
    log: ["● The run starts", "● The first task waits for the cluster to start", "● Later tasks start at once on a shared cluster", "✓ The last task ends: the cluster terminates"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Autoscaling** lets the cluster add workers in the heavy phases of a job and remove them when they are no longer needed. You set a minimum and a maximum, and Databricks chooses the number in between. Switch it on and watch the crew breathe."],
      ["para", "A **cluster policy** limits what a user may ask for: allowed VM types, a range for the number of workers, tags that must be set. Request an oversized cluster with the policy off and it starts. Turn the policy on and the request is blocked."],
      ["para", "Without autoscaling you size for the heaviest task and pay for that size all night."],
      ["note", "Real name", "Policies need the Premium plan. Rule types include fixed, allowlist, range and forbidden. The policy `contoso-etl-jobs`, its limits and the 8x cost of the larger VM are illustrative and modelled."],
    ],
    log: ["● A cluster request arrives", "● The policy checks each setting", "● The cluster starts at its minimum size", "✓ Workers are added for heavy tasks and removed after"],
  },
  7: {
    kind: "Inspect",
    blocks: [
      ["para", "Every DBU you use is recorded in the **billable usage** system table, `system.billing.usage`. Group it by job run to see what one night cost."],
      ["para", "Pick a row. `usage_metadata.job_id` and `job_run_id` name the job and the run for job compute and serverless jobs. For a job on all-purpose compute they are empty, so its cost cannot be tied to the run here."],
      ["para", "This is the table's shape from the Azure Databricks docs. The values are placeholders from the model, not a bill. SKU names differ by tier and compute type, so read yours from your own table."],
      ["note", "Real name", "`usage_quantity` is measured in `usage_unit` DBU. `billing_origin_product` says which product billed it (`JOBS`, `ALL_PURPOSE`). Records usually arrive within 12 hours."],
    ],
    log: ["● The night ended: usage rows are written to the table", "● One row for each compute type", "✓ Shape from the Azure Databricks docs; values are placeholders"],
  },
  8: {
    kind: "Trade-off",
    blocks: [
      ["para", "The cheapest crew is not the whole choice. Serverless takes the machines out of your hands: you do not choose the VM type, you cannot run init scripts and Maven coordinates are not supported. A job cluster gives you all of that, and you manage its start-up."],
      ["para", "Say what the job needs. Each need rules out some crews. Then choose what to optimise: cost per run or start-up wait. The scene recommends the cheapest or the quickest production crew that meets the needs."],
      ["para", "On serverless you install packages through the environment. On a job cluster use dependent libraries, or a policy that installs them. Databricks recommends built-in features over init scripts."],
      ["note", "Note", "Costs are an index (job cluster, shared = 100) built from invented DBU rates, not prices. The pricing page decides the real gap."],
    ],
    log: ["● Needs: none yet", "● A need rules out the serverless crews", "● The scene picks the best production crew left"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "Match the need to the crew. A **job cluster** fits a run that needs its own VM type, init script or libraries, or tasks that share one start-up. **Serverless** fits a job with no cluster to manage and a quick start. An **all-purpose cluster** is for people exploring in notebooks and for developing a job. A **cluster policy** keeps requests in bounds."],
      ["para", "Production jobs belong on job compute or serverless."],
      ["recap", "Drop each idea on the crew or plate it describes."],
      ["note", "Note", "SQL tasks run on a SQL warehouse and pipeline tasks on their pipeline's compute (step 1). This lesson is about notebook and wheel tasks."],
    ],
    log: ["● Recap: three crews and one policy", "✓ The right crew for the job · 9 of 9 steps"],
  },
};

/** The Technical View chips per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["job compute", "notebook task", "Python wheel task", "SQL warehouse"],
  2: ["job cluster", "jobs compute", "driver", "workers"],
  3: ["serverless compute for jobs", "performance-optimized", "standard mode", "Unity Catalog"],
  4: ["all-purpose cluster", "auto-termination", "DBU rate", "not for production"],
  5: ["shared job cluster", "job_clusters", "job_cluster_key", "dependent libraries"],
  6: ["autoscale", "min_workers", "max_workers", "cluster policy"],
  7: ["system.billing.usage", "usage_metadata.job_id", "usage_metadata.job_run_id", "usage_quantity", "sku_name"],
  8: ["node_type_id", "init scripts", "Maven coordinates", "serverless environment"],
  9: ["job cluster", "serverless", "all-purpose", "cluster policy"],
};
