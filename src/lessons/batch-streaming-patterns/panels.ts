import type { PanelSpec } from "../kit";

/*
 * Lesson 13.01 · Lambda, Kappa & the Lakehouse: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 13.01). The Synapse bridge card is generated
 * from the learning map, not written here. Lambda, Kappa and the lakehouse are documented PATTERN DESCRIPTIONS; trigger names and the `availableNow` behaviour come from
 * "Configure Structured Streaming trigger intervals" on learn.microsoft.com/azure/databricks. Every latency, cluster-hour, index, replay time and revenue figure is
 * MODELLED or ILLUSTRATIVE (the kit's `campus-blueprint/estate.ts`) and says so on screen.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A business wants two things from its numbers: **fresh** (an order shows up in minutes) and **correct** (the totals match once all the data is in). Fast pipelines tend to be approximate and careful ones tend to be late. Three blueprints for a whole campus answer this differently. Each one processes the same order events from `contoso.bronze.orders`, which in the Contoso estate Qlik Replicate keeps applying continuously."],
      ["para", "Move the sliders to say what matters to you: latency, cost or simplicity. The card scores each blueprint on three **modelled** indices (an invented scale from 0 to 100, lower is better, never measured) and rings the best fit. The lakehouse's score depends on its trigger, so pick one."],
      ["note", "Real name", "Lambda, Kappa and the lakehouse are architecture patterns, not products. Here the lakehouse means Delta tables with Structured Streaming on Azure Databricks."],
    ],
    log: ["● The same order events enter all three blueprints", "● A fast answer arrives first, a careful one later", "✓ Best fit for your weights (modelled)"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Lambda** runs two lines over the same events. The **batch layer** recomputes everything on a schedule, say each night: slow, but complete and correct. The **speed layer** is a stream over only the events since the last batch run: fast, but it covers just today."],
      ["para", "A **serving layer**, the merge station, joins the two answers for the report: history from the batch store plus today from the speed store. Move the hour and switch what the report reads. The batch layer alone is up to a day behind; the speed layer alone has no history. The revenue figures are illustrative."],
      ["note", "Real name", "Lambda architecture: a batch layer, a speed layer and a serving layer. Each layer is a separate job, and often a separate codebase."],
    ],
    log: ["● The same events enter two lines", "● The speed layer answers within minutes", "✓ The serving layer merges batch and speed"],
  },
  3: {
    kind: "Break it",
    blocks: [
      ["para", "Lambda has a catch: the batch layer and the speed layer are **two codebases for one business rule**. When a rule changes (returns are netted, a region is remapped) both copies have to change in exactly the same way."],
      ["para", "Move **Days running**. Each rule change ships to code A. Code B is a separate copy, so it lands a little differently and the two numbers drift apart. The drift is **modelled**: small each time, and it adds up until the report and the nightly total disagree. Turn on **Edit both codebases by hand** to close the gap: every change is now two edits, and one missed edit brings the drift back."],
      ["note", "Watch for", "Nobody sees the drift on the day a rule ships. It shows up later as two totals that do not match."],
    ],
    log: ["● Two lines, two codebases, one business rule", "▲ Code B is a separate copy: it lands differently", "✕ The two numbers disagree (modelled)"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Kappa** drops the batch layer: everything is a stream. One **stream line** reads a **replayable log**, a message source that keeps events for a while (an Event Hubs topic or Kafka). There is one codebase."],
      ["para", "To change a rule or fix a bug you **backfill**: run the same code from an earlier point in the log, write the replayed result to a rebuilt table, then swap it in. The requirement is a log that still holds that far back. Slide **Days to backfill** past what the log keeps (30 days here, illustrative) and there is nothing to replay. More replay lanes shorten the modelled replay time."],
      ["note", "Real name", "A replay reads the source again from an earlier offset. Which offsets a query has read is kept in its checkpoint: lesson 06.02."],
    ],
    log: ["● One stream line reads the log, always on", "● A replay rewinds the log and runs the same code", "✓ The rebuilt table is swapped in (modelled)"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "The **lakehouse** pattern keeps one copy of the data in **Delta tables** and one codebase. A Delta table is an ordinary batch table (lessons 02.01 and 02.02 opened its files and its log). It is also a **stream source** and a **stream sink**: a stream reads the table's new commits and writes its result into another Delta table."],
      ["para", "So silver is the sink of one line and the source of the next, and gold can be read by streams and batch queries alike. The code does not change when the freshness changes: only the trigger does, for a streaming query that already reads a Delta table. A batch read does not turn incremental by adding a trigger, and serverless compute runs only `availableNow`. A continuous stream keeps running; `availableNow` runs until it has caught up and then stops (lesson 06.01). Switch **Read bronze as** and the **Trigger** and watch the one line that changes."],
      ["note", "Real name", "`spark.readStream.table(...)` and `.toTable(...)`. A stream over a Delta table reads appended data; commits that update or delete rows need an option such as `skipChangeCommits`, or the change data feed (lesson 08.04)."],
    ],
    log: ["● Bronze, silver and gold are Delta tables", "● A stream reads the table's new commits as a source", "✓ The result lands in a Delta table: the sink"],
  },
  6: {
    kind: "Predict",
    blocks: [
      ["para", "Two teams ask for the same revenue table. Operations watch late shipments on a live board and want new orders within 5 minutes. Finance reads yesterday's revenue by the next morning. You run the same code for both."],
      [
        "predict",
        "Which trigger for each SLA?",
        [
          "`availableNow`, every hour, for both.",
          "Continuous for the 5-minute SLA, `availableNow` once a night for the daily SLA.",
          "Continuous for both: it meets every SLA.",
          "`availableNow`, once a night, for both.",
        ],
      ],
      [
        "reveal",
        "Option 2. A 5-minute SLA needs a stream that is always running: an hourly or nightly run leaves new orders waiting about an hour or a day (modelled). The daily SLA is met by every trigger, so choose the cheapest: one `availableNow` run a night keeps a cluster up for a fraction of the day (0.45 of 24 cluster-hours, modelled), where a continuous stream keeps it up all day for a freshness Finance does not need. The code is the same both times: only the trigger and its schedule change (for an existing streaming query).",
      ],
      ["note", "Real name", "Triggers: the default (no `.trigger()` call), `processingTime` and `availableNow`. Databricks also documents a real-time mode for sub-second workloads; it is outside this lesson."],
    ],
    log: ["● SLA: the freshness the business needs", "● Same code, one trigger", "✓ Cheapest trigger that meets it (modelled)"],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "Same code, different trigger. A continuous stream gives the lowest latency and keeps a cluster running all day. `availableNow` on an hourly schedule trades about an hour of delay for a fraction of the cluster time, and once a night trades a day of delay for even less. Our nightly load of `contoso.silver.orders` sits at the daily end."],
      ["para", "Move the trigger. The indices are **modelled** (an invented scale where Lambda is 100 for cost and complexity). Lambda and Kappa always keep a stream running, so their rows do not move. Only the lakehouse trades freshness for cost, and it does so by changing the trigger of an existing streaming query, not by building a second pipeline. The docs allow changing the trigger interval between runs on the same checkpoint."],
      ["note", "Real name", "Databricks recommends a trigger that balances latency and cost. With no trigger set, the default is `processingTime` with a 0 ms interval, so the stream keeps polling its source."],
    ],
    log: ["● One codebase, three triggers to choose from", "● Trigger: your choice", "✓ Latency and cluster-hours (modelled)"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Lambda splits the work into a batch layer and a speed layer: two codebases and a merge station, and they drift. Kappa has one stream and uses a replayable log to backfill. The lakehouse keeps Delta tables as both source and sink, so one codebase serves any freshness and the trigger picks it."],
      ["para", "When a team asks for faster numbers, the first question is which trigger meets the SLA, not which new pipeline to build."],
      ["recap", "Drop each idea on the part of the three blueprints it describes."],
      ["note", "Note", "Next: lesson 13.02 lays out dev, test and prod and ships code between them."],
    ],
    log: ["● Recap: one copy of the data, one codebase", "✓ Three blueprints, one trigger setting · 8 of 8 steps"],
  },
};

/** Step 6's second body paragraph: it appears after the learner locks in an answer. */
export const STEP6_AFTER = "The trigger belongs to the run, not to the pipeline: for a streaming query, the same code serves both SLAs.";

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Lambda", "Kappa", "lakehouse", "contoso.bronze.orders"],
  2: ["batch layer", "speed layer", "serving layer"],
  3: ["two codebases", "drift", "reconciliation"],
  4: ["replayable log", "Event Hubs", "offset", "backfill"],
  5: ["Delta table", "readStream.table", "toTable", "availableNow"],
  6: ["processingTime", "availableNow", "SLA", "trigger"],
  7: ["availableNow", "trigger interval", "cluster-hours", "checkpoint"],
  8: ["Lambda", "Kappa", "lakehouse", "trigger"],
};
