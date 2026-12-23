import type { PanelSpec } from "../kit";
import { BACKLOG_FILES, SOURCE_NOTE } from "./model";

/*
 * Lesson 06.01 · Unbounded Tables & Micro-Batches: the teaching-panel copy (Depth 3). Mirrors docs/learning-map.md (entry 06.01). The Synapse
 * bridge card and the step-5 note are generated from the learning map, not written here. Facts checked against the Apache Spark Structured
 * Streaming guide (output modes and their compatibility matrix, triggers) and "Configure Structured Streaming trigger intervals" on
 * learn.microsoft.com/azure/databricks. Numbers come from the real artifacts in ../stream-artifacts; the pace of the trays, the arrival times
 * of the default and interval triggers and every latency or cost figure of step 6 are modelled or illustrative and say so on screen.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A **batch** query reads a table that is complete today, runs once and stops. A **streaming** query is the same query over a table that keeps growing: Spark keeps running it on whatever is new. Switch **Run as** and watch the same assembly line: a batch is one tray with all 120 rows; a stream is five numbered trays of 24."],
      ["para", `Why it exists: you write the logic once and choose afterwards how often it runs. The proof is a real run: a count and sum of orders by region over the same five files, once as a batch and once as a stream, gave identical rows (the card on the scene). It was ${SOURCE_NOTE}. The sink there was a test sink in memory; the factory draws the silver Delta table \`contoso.silver.orders\`.`],
      ["note", "Real name", "`spark.read` becomes `spark.readStream`, and `df.write` becomes `df.writeStream`. The DataFrame or SQL query between them does not change."],
    ],
    log: ["● Same query, same assembly line", "● Batch: one tray with every row · stream: a tray per file", "✓ Both runs returned identical rows (real run)"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Structured Streaming treats a live source as an **input table that only grows**: each new record is a new row at the end, and nothing in it is updated or removed. You write the query as if you were asking it of that whole table."],
      ["para", "The engine never holds the whole table. It only needs to know **where it has read up to**: an **offset**, a numbered position in the source. In the real run each file that landed added 24 rows and moved the file source's offset (`logOffset`) on by one: 0, 1, 2, 3, 4. **Drop a file** to keep the table growing: it has no end, only a next row."],
      ["note", "Real name", "The input table is a model: Spark does not store it. A file source's offset is a counter in its own log (`logOffset`); a Kafka source's is a number per partition; a Delta table's is a table version plus an index."],
    ],
    log: ["● The input table only grows at its east end", "● Each file adds 24 rows and one offset tick", "✓ The engine remembers the offset, not the rows"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "On each trigger the engine asks the source for its latest offset, **writes down the range** it is about to read, runs the plan on just those rows (a **micro-batch**) and commits the result to the sink. The range is `(start, end]`: after the start offset, up to and including the end. The next batch starts where this one ended."],
      ["para", "These are the real batches of the captured run, one file each: B0 read up to offset 0, B1 read after 0 up to 1, and so on: 24 rows in and 4 rows out (one per region) every time. Pick a batch to read its offsets. The logbook on the gate post holds the written-down range (planned) and, after the commit, the done mark: lesson 06.02 is about why that matters."],
      ["note", "Real name", "A micro-batch is one run of the query over a range of offsets. Its id is `batchId`; its range is `startOffset` and `endOffset` in the progress report (step 7)."],
    ],
    log: ["● Gate opens: the range (start, end] is written down", "● The same plan runs on just that tray", "✓ The result is committed to the sink"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "The query's answer is a **result table** that changes as data arrives. The **output mode** says what each batch hands the sink: **append**, only rows added since the last batch; **update**, only rows that changed; **complete**, the whole result table."],
      ["para", "Which mode is allowed depends on the query. Append needs rows that never change, so an aggregation without a watermark cannot use it (06.03 adds the watermark): the real engine refused to start. Pick a query and a mode: the card shows the rows a real run handed the sink in each batch. Counts by region sent 2, 2, 2 rows in update mode and 2, 3, 4 in complete mode."],
      ["note", "Real name", "`.outputMode(\"append\")` is the default. The refusal is the error class `STREAMING_OUTPUT_MODE.UNSUPPORTED_OPERATION`. A filter in update or complete mode was not captured: the card shows the documented rule for it."],
    ],
    log: ["● Result table: the query's answer so far", "● The mode decides what each batch writes", "✓ Rows shown were handed to the sink by a real run"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "The **trigger** decides when the gate releases the next tray. **Default**: as soon as the last batch is done. `processingTime`: on a fixed interval; an interval with no new data runs no batch, and a slow batch just delays the next. `availableNow`: process everything available now, in one or more batches, then **stop**."],
      ["para", `Pick a trigger and read the timeline. Default and interval use illustrative arrival times: the interval waits, then reads two files in one tray. The \`availableNow\` runs are real: ${BACKLOG_FILES} files waiting ran as 1 batch of 144 rows and the query stopped; with \`maxFilesPerTrigger\` = 2 the same backlog ran as 3 batches of 48. The belt stops with a DRAINED stamp.`],
      ["para", "**Run again later** is the real second run: 3 new files landed, `availableNow` ran on the same checkpoint, the batch ids continued (3 and 4) and only the new files were read."],
      ["note", "Real name", "`.trigger(processingTime=\"1 minute\")` and `.trigger(availableNow=True)`. `maxFilesPerTrigger` is a file-source option that sizes the batches. With no trigger set, Databricks documents the default as `processingTime` with an interval of 0."],
    ],
    log: ["● Trigger: when the gate releases a tray", "● availableNow drains the backlog, then stops", "✓ The next run reads only what is new"],
  },
  6: {
    kind: "Trade-off",
    blocks: [
      ["para", "A trigger is also a cost decision. An **always-on** stream (default, or a short `processingTime`) answers in seconds but keeps compute up all day. A **scheduled** `availableNow` run starts compute, drains what arrived since the last run and stops: you pay for the minutes it works plus its start-up, and you wait up to a whole interval for fresh data."],
      ["para", "Move the **freshness target**. Everything here is **modelled**: the arrival rate (1.5 rows a second), the batch time (1.5 s plus 0.02 s per row) and the cluster start-up (240 s) are invented constants, and no price is shown. At a long target, switch **Run as** to Always-on to see compute kept up for nothing."],
      ["para", "Our nightly load of `contoso.silver.orders` sits at the right-hand end of the dial (24 h): the same query, with a scheduled `availableNow` trigger. Databricks documents that serverless notebooks and jobs support only `availableNow` (and once), and that the default trigger keeps polling the source when idle, which can add storage-API charges."],
      ["note", "Real name", "Freshness is the delay from a row landing to its result in the sink. Databricks recommends a trigger that balances latency and cost for the use case."],
    ],
    log: [],
  },
  7: {
    kind: "Inspect",
    blocks: [
      ["para", "Every micro-batch ends with a **progress report**, a JSON document the query keeps in `recentProgress`. Open it and read five fields, each tied to the belt: `batchId` is the tray number; `numInputRows` the rows on it; `sources[].startOffset` and `endOffset` the two ticks it read between; `durationMs` where its time went; `sink` where the result landed and how many rows were written."],
      ["para", `This is real output, ${SOURCE_NOTE}. On Databricks the report has more detail and the sink line names the Delta sink, not this test sink. The durations come from a slow, loaded laptop (a minute or more for 24 rows): never read them as typical. The counts, offsets and ids are the point.`],
      ["note", "Real name", "`query.lastProgress` and `query.recentProgress` return these reports (`StreamingQueryProgress`); `query.status` says whether the query is active."],
    ],
    log: [],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "A stream is a table that only grows. On every trigger the engine runs the same plan on just the rows between two offsets, as a numbered micro-batch, and the output mode decides what the sink receives. The trigger sets the cadence, from always-on to a scheduled `availableNow` run that drains and stops."],
      ["para", "The offset the engine keeps takes the place of the last-loaded value an incremental load keeps by hand."],
      ["recap", "Drop each idea on the part of the hall it describes."],
      ["note", "Note", "Next: lesson 06.02 opens the logbook: the checkpoint that makes this exactly-once after a crash."],
    ],
    log: ["● Recap: incremental by design", "✓ One query, a table that grows, a trigger that sets the pace · 8 of 8 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["spark.read", "spark.readStream", "writeStream", "Structured Streaming"],
  2: ["unbounded table", "offset", "logOffset", "readStream"],
  3: ["micro-batch", "batchId", "startOffset", "endOffset"],
  4: ["outputMode", "append", "update", "complete"],
  5: ["trigger", "processingTime", "availableNow", "maxFilesPerTrigger"],
  6: ["availableNow", "processingTime", "trigger interval", "cluster start-up"],
  7: ["StreamingQueryProgress", "recentProgress", "durationMs", "numInputRows"],
  8: ["Structured Streaming", "micro-batch", "offset", "trigger"],
};
