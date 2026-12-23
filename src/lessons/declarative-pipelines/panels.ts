import type { PanelSpec } from "../kit";
import { CAPTURE_NOTE } from "./captured";

/*
 * Lesson 09.01 · Declarative Pipelines: the teaching-panel copy (Depth 3). Mirrors docs/learning-map.md (entry 09.01). The Synapse bridge card is
 * generated from the learning map, not written here (step 1 carries one short sentence the brief allows). Names, states, retry defaults and mode
 * facts come from the Azure Databricks docs as recorded in ../pipeline-line/estate.ts; the captured lines come from ../delta-pipeline-artifacts.
 * Every duration, count, compute hour, freshness and row figure in the scenes is modelled or illustrative and says so on screen.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "An **imperative** pipeline is a list of steps you write and put in order yourself. For these three tables that means starting the compute, loading the new files, keeping each streaming table's checkpoint, saying silver runs after bronze and gold after silver, writing a retry rule and stopping the compute. A Synapse pipeline of activities works this way."],
      ["para", "Press **Wire the next step** to write the runbook one step at a time. Every step is yours to write, test and keep correct, and the order lives in your wiring, not in the data. Nothing in the runbook knows that silver reads bronze: you told it."],
      ["para", "The count of eight steps is **illustrative**: it is the runbook on the card, not a measurement. Hold on to it: the next step does the same job from three definitions."],
      ["note", "Real name", "Imperative means you describe how: the steps and their order. Lakeflow Spark Declarative Pipelines (formerly Delta Live Tables, DLT) lets you describe what each dataset is. The landing zone and the three tables are an illustrative scenario."],
    ],
    log: ["● The line stands; nothing runs it yet", "● Each step you wire is yours to maintain", "✓ Eight hand-written steps for three tables (illustrative)"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "In a **declarative** pipeline you write only what each dataset is: a query. Drop the three definitions on the spec sheet, in any order. When a query reads another table, as silver does with `FROM STREAM(contoso.bronze.orders)`, the platform sees the reference and draws the dependency arrow. You wire nothing."],
      ["para", "From the arrows the pipeline puts the datasets in an order where each one comes after what it reads, and it takes over the checkpoints of the streaming tables and the compute for the update. Drop gold first and you get the same graph and the same order."],
      ["para", "Before and after, **modelled**: step 1 wrote eight steps; here you wrote three definitions and no wiring step."],
      ["note", "Real name", "The pipeline's source code is the dataset definitions, in SQL (`CREATE OR REFRESH STREAMING TABLE`, `CREATE OR REFRESH MATERIALIZED VIEW`) or Python. `STREAM read_files(...)` is Auto Loader. Bronze reading files that Qlik Replicate writes to the landing zone is an illustrative scenario."],
    ],
    log: ["● Definitions dropped on the spec sheet", "● Arrows drawn from the table references", "✓ Order worked out; checkpoints and compute left to the platform"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **flow** reads from a source, applies your logic and writes to a target. Defining a dataset defines its flow, named after the dataset. What the dataset is decides how its target behaves."],
      ["para", "A **streaming table** processes each input row once, so it suits ingestion and append flows. A **materialized view** keeps its results equal to its query over the current inputs and refreshes incrementally when it can. A **view** is a saved query: it holds no data and, in a pipeline, cannot be a streaming query, a streaming source or carry expectations. Pick a dataset to see its flow, its SQL and its place on the line."],
      ["para", "In the Contoso estate bronze and silver are streaming tables, gold is a materialized view, and the view over gold is the kind of object Power BI reads (its name is illustrative)."],
      ["note", "Real name", "The event log's `flow_definition` event records each flow's inputs, output and `flow_type`: APPEND for a streaming table, MATERIALIZED_VIEW and VIEW for the others. These are the edges of the graph."],
    ],
    log: ["● Every dataset has a flow named after it", "● Streaming table: each row once · Materialized view: equal to its query", "✓ A view holds no data"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "An **update** is one run of the pipeline, and it moves through states. **Initializing** starts the compute, finds every table and view in the source code and checks for errors such as invalid column names and missing dependencies. **Setting up tables** prepares the tables and views the flows write to. **Running** runs the flows in dependency order. The update ends **Completed**, or **Failed**."],
      ["para", "Press **Start update**. The strip above the line shows the state and the event roll beside it prints one row per event. Each flow starts when what it reads has finished: bronze, then silver, then gold. The durations and the row values are **modelled** and **placeholders**; the real captured lines come in the next step."],
      ["note", "Real name", "The state is the `state` of an `update_progress` event: INITIALIZING, SETTING_UP_TABLES, RUNNING, COMPLETED, FAILED. The docs list more: QUEUED, CREATED, WAITING_FOR_RESOURCES, RESETTING, STOPPING, CANCELED."],
    ],
    log: [],
  },
  5: {
    kind: "Inspect",
    blocks: [
      ["para", `The platform records what an update does. Two artifacts are open in the drawer. **Captured**: the lines a real run printed, ${CAPTURE_NOTE}. **Documented**: the shape of the Databricks event-log row, from the Azure Databricks docs, with placeholder values.`],
      ["para", "Pick a dataset in the captured graph to follow its flow on the line. The captured pipeline is a laptop example with its own names (`bronze_orders`, `silver_orders`, two gold views), not the Contoso estate; the engine read its table references and drew the same kind of graph."],
      ["para", "The open-source engine prints one text line per event. Databricks stores one row per event, with columns such as `timestamp`, `event_type`, `level`, `message` and a JSON `details`."],
      ["note", "Real name", "In Databricks the event log is a table you can query. Its `details` JSON carries `flow_progress`, `update_progress` and `flow_definition` content: the words in the captured lines (QUEUED, STARTING, RUNNING, COMPLETED) are flow statuses."],
    ],
    log: [],
  },
  6: {
    kind: "Break it",
    blocks: [
      ["para", "Make the silver flow fail. In the captured run a file with a negative price made silver's query raise an error (a deliberate test). The engine **retried** the flow: it printed FAILED, started silver again, and after the third failure printed that it **has FAILED more than 2 times and will not be restarted**. The documented default is `pipelines.maxFlowRetryAttempts` = 2: three attempts, counting the first."],
      ["para", "Gold reads silver, so the engine printed that the gold flow was **SKIPPED due to upstream failure(s)**. The failure stayed contained: `bronze_orders` and `gold_customer_sales` also ended COMPLETED in this capture, and the docs say that in a triggered pipeline one failing flow does not make parallel flows fail. The independent flow in the scene is illustrative. **Once** is a modelled run where the retry succeeds."],
      ["para", "The local engine printed COMPLETED just before each FAILED for silver: read the FAILED and SKIPPED lines, and do not expect that quirk on Databricks."],
      ["note", "Real name", "`pipelines.maxFlowRetryAttempts` bounds retries of a flow (default 2). `pipelines.numUpdateRetryAttempts` bounds retries of the whole update: five for triggered pipelines, unlimited for continuous ones. After a failed update, **Refresh failed tables** updates only the failed tables and what depends on them."],
    ],
    log: [],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "A pipeline runs **triggered** or **continuous**. A triggered update runs once, processes the data available when it starts and stops on its own: the cluster runs only long enough to update the pipeline, and the docs call it best for updates every 10 minutes, hourly or daily. Continuous runs until you stop it and processes data as it arrives: best for updates between every 10 seconds and a few minutes, on an always-running cluster that costs more."],
      ["para", "Move the controls: how often a triggered pipeline runs, and whether the gold materialized view refreshes **incrementally** (only what changed) or **fully** (everything). The meters are **modelled**: 6-minute updates, a 30-second continuous interval and 240 new rows among 12,480 are all illustrative. Databricks decides whether an incremental refresh is possible; the result is the same either way."],
      ["para", "For a streaming table a **full refresh** clears the table and its checkpoints and reprocesses every record the source still holds: rows the source no longer holds are lost. Use it on purpose, not as a retry."],
      ["note", "Real name", "Triggered mode uses the `AvailableNow` trigger; continuous mode uses a processing-time trigger, `pipelines.trigger.interval`. A materialized view's incremental refresh depends on the query shape and on serverless compute; the `planning_information` event says why a refresh was incremental or full."],
    ],
    log: [],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Three definitions replaced a runbook. The platform read the table references and built the **graph**, ordered the flows, ran the **update** through its states, kept the **checkpoints**, provisioned the **compute**, retried a failing flow, skipped what depended on it and logged every step in the **event log**."],
      ["para", "You still own what each dataset means and the choice between triggered and continuous. Write what each table is, not the steps that build it: the platform owns orchestration, state and compute."],
      ["recap", "Drop each idea on the part of the line it describes."],
      ["note", "Note", "Next: lesson 09.02 compares streaming tables and materialized views."],
    ],
    log: ["● Recap: the platform owns orchestration, state and compute", "✓ Definitions in, a running line out · 8 of 8 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["imperative", "Spark Declarative Pipelines", "DLT", "checkpoint"],
  2: ["declarative", "STREAM(...)", "read_files", "dependency graph", "CREATE OR REFRESH"],
  3: ["flow", "streaming table", "materialized view", "view", "flow_type"],
  4: ["update", "update_progress", "INITIALIZING", "SETTING_UP_TABLES", "RUNNING"],
  5: ["event log", "flow_progress", "details", "event_type", "QUEUED"],
  6: ["maxFlowRetryAttempts", "SKIPPED", "numUpdateRetryAttempts", "Refresh failed tables"],
  7: ["triggered", "continuous", "AvailableNow", "full refresh", "incremental refresh"],
  8: ["pipeline", "graph", "checkpoint", "event log", "update"],
};
