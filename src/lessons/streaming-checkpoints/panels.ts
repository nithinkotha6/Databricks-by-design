import type { PanelSpec } from "../kit";
import { BATCH, CAPTURED_BATCH, REPLAY_AFTER, ROWS_AFTER } from "./model";

/*
 * Lesson 06.02 · Checkpoints and exactly-once: the teaching-panel copy. The Synapse Bridge card comes from the learning map (not written here).
 * Captured = the two real crash replays (Apache Spark, a file source and a file sink). Documented = Spark and Azure Databricks docs. The rest of the
 * numbers (batch 7, 24 rows a batch, table versions) are illustrative.
 */

const REPLAY_ROWS = REPLAY_AFTER.after.sink.rowsViaSinkLog ?? 0;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A stream runs for weeks. Sooner or later something stops it: a node is preempted, a deploy restarts the cluster, a connection drops."],
      ["para", `The real question is what happens when it starts again. Does it start over, skip rows, or count some twice? Pull the plug on batch ${BATCH} and look at the logbook.`],
      ["para", `The belt stops, but the logbook is still on its post. It says B${BATCH} was planned and not finished. That is enough to carry on from the right place.`],
      ["note", "Real name", "The logbook is the stream's **checkpoint**: a folder of small files, set with the `checkpointLocation` option, that records what each micro-batch will read and when it finished. This scene is a story; the numbers are illustrative."],
    ],
    log: ["● Batches B4, B5 and B6 are done", `● B${BATCH} is planned: its offsets are in the logbook`, `✕ The cluster dies while B${BATCH} is on the line`, `▲ B${BATCH} is planned, not done: the logbook knows where to restart`],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A checkpoint folder holds four kinds of record. **Offsets**: for each batch, the range of source data it will read, written before the batch runs. **Commits**: one entry for each batch that finished and reached the sink."],
      ["para", "**State** is only for stateful queries (aggregations, joins, deduplication): the saved contents of the state store. **Metadata** is the query's unique id, which ties the folder to one query."],
      ["para", "Pick a record to see where it lives. Open the layout to read real `offsets/N` and `commits/N` files."],
      ["note", "Real name", "`offsets/`, `commits/`, `state/` and `metadata` in the folder you give to `checkpointLocation`. The folder layout comes from the docs: its tree was not captured here. The two file texts in the drawer are real, from Apache Spark."],
    ],
    log: ["● A checkpoint is a folder with four kinds of record", "● offsets/ and commits/ are the logbook's two columns", "● state/ is the tally board (stateful queries only)", "● metadata holds the query id"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", `Before a batch runs, the engine writes its plan: which source offsets this batch will read. For batch ${BATCH} that is the file \`offsets/${BATCH}\`. Only then does the gate open.`],
      ["para", "This is a **write-ahead log**. The plan is on disk before any row is touched, so a crash cannot make the engine forget what the batch was meant to read."],
      ["para", `Release the tray and watch the order: planned, processed, committed to the sink, then marked done as \`commits/${BATCH}\`. The "done" mark comes last.`],
      ["note", "Real name", "The write-ahead log is the `offsets/` folder. The engine writes `offsets/N`, runs the batch, commits to the sink, then writes `commits/N`. The captured progress reports show those phases as `walCommit`, `addBatch` and `commitOffsets`."],
    ],
    log: [`● offsets/${BATCH} written: B${BATCH} is planned`, "● The gate opens: the plan runs on the rows", "● The batch is committed to the sink", `✓ commits/${BATCH} written: B${BATCH} is done`],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "To read the same range again, the source must still have it. Files stay in their folder. Kafka and Event Hubs keep messages until they expire. A Delta table keeps its versions."],
      ["para", "Each source has its own kind of offset. Pick one to see it, then press Replay: the same range comes back. A socket source cannot do it: it is for testing, and the Spark docs say it is not fault-tolerant."],
      ["note", "Real name", "An **offset** is a read position in a source. A file source's offset is the real `{\"logOffset\":N}` we captured; Kafka's is a number per topic partition; a Delta source's is a table version plus a position. The Kafka and Delta values here are illustrative. Event Hubs is read through its Kafka endpoint. A Delta source needs the old files and log it reads: the defaults are 7 days for VACUUM-removed data files and 30 days for the log."],
    ],
    log: ["● B7 reads its range from the source", "✕ The cluster dies", "● The restart asks the source for the same range", "✓ The range comes back (or: the data is gone)"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "An **idempotent** write has the same result done twice as done once. A Delta sink gets there by stamping each commit with the query's id and the batch number."],
      ["para", "When a batch arrives, the sink looks at the stamps. A batch number it has already recorded is skipped: nothing is written again. A new one is written, and its stamp goes into the same commit."],
      ["para", "Choose whether batch 7 arrives for the first time or again, then open the commit. We could not run Delta here, so the commit in the drawer is documented, not captured, and its values are placeholders."],
      ["note", "Real name", "The `txn` action in the Delta log: `appId` is the streaming query's id (from the checkpoint's `metadata`) and `version` is the batch id. This rule is documented, not captured. The captured runs used a file sink, which keeps its own log (`_spark_metadata`) for the same job."],
    ],
    log: ["● B7 arrives at the sink", "● The sink checks the stamps for this query id", "✓ New batch: written, stamped v212, committed", "⦸ Seen batch: skipped, nothing written"],
  },
  6: {
    kind: "Break it",
    blocks: [
      ["para", "Kill the cluster at the worst moments. **Before the sink commit**: the data file is written but the sink has not recorded the batch. **After the sink commit**: the sink has it, but `commits/7` was never written."],
      ["para", `Then restart. The restart reads the logbook: B${BATCH} is planned and not done, so it runs B${BATCH} again with the same offsets. If the sink already has the batch, it skips the write; if not, the batch is written once.`],
      ["para", "Either way the table holds each row once. The file left behind by the first try is an orphan that no commit names; readers never see it."],
      ["note", "Real name", `This follows the two real replays: a file sink's own log (\`_spark_metadata\`) did the skipping, and a reader saw ${REPLAY_ROWS} rows, no duplicates, both times. That was Apache Spark on a laptop, not Databricks. A Delta sink uses its \`txn\` record (step 5).`],
    ],
    log: ["● B7 planned: offsets/7 written", "✕ The cluster dies", "● Restart: B7 is planned but not done", "✓ B7 runs again with the same offsets", "✓ Rows in the table: each one once"],
  },
  7: {
    kind: "Inspect",
    blocks: [
      ["para", `This is what the crash left: the planned line for B${BATCH}, and no done line. Open the real files and the replay results from the captured run.`],
      ["para", "`offsets/N` has three lines: a version, the batch's settings (`batchWatermarkMs`, `batchTimestampMs` and the SQL settings), and the source offset. `commits/N` has two: a version and `nextBatchWatermarkMs`."],
      ["para", `After the restart the \`offsets\` text was unchanged, the batch id came back, and a reader saw no duplicates.`],
      ["note", "Real name", `Captured from a real run of open-source Apache Spark (a file source and a file sink, on a laptop). Databricks prints more detail. The crashed batch there was ${CAPTURED_BATCH} of four; the story calls it ${BATCH}. In the capture the sink's own log skipped the repeat, not a Delta commit.`],
    ],
    log: [`● offsets/${BATCH} exists, commits/${BATCH} does not`, "● Restart: the same offsets come back", `✓ The sink skips the batch it already has`, "✓ commits/7 written: no duplicates"],
  },
  8: {
    kind: "Break it",
    blocks: [
      ["para", "From the docs, not run here. A checkpoint is the stream's memory. Delete it, or point the query at a new location, and the next run begins fresh: no offsets, no commits."],
      ["para", `A fresh stream on a Delta table starts from a complete snapshot of the table, so it reads everything again. The sink knows batches by the query's id and the batch number, and a fresh checkpoint has a new id, so it has nothing to skip. Illustrative: ${ROWS_AFTER} rows become ${ROWS_AFTER * 2}.`],
      ["para", "Share one checkpoint between two queries and the docs say only this: each query must have its own checkpoint location, and queries should never share one. We show no result for it."],
      ["note", "Real name", "`checkpointLocation`. Give each query its own durable checkpoint location, outside any Unity Catalog managed table's directory: a governed volume or an external location. VACUUM skipping folders that start with `_` is not a reason to keep a checkpoint under a managed table."],
    ],
    log: ["● Keep: the restart resumes at B8", "✕ Delete: the logbook is empty, the query begins fresh", "▲ The stream reads the whole snapshot again", "⦸ Share: the docs say never; nothing is shown"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "Exactly-once is three jobs for three parts. The **source** must be able to give the same range again. The **checkpoint** records what was planned and what was done. The **sink** must ignore a batch it already has."],
      ["para", "Take one away and a crash leaves a gap or a duplicate. Keep all three and a restart picks up where it stopped, with each row in the table once."],
      ["recap", "Drop each term onto the object it names."],
      ["note", "Note", "A nightly `availableNow` load into `contoso.silver.orders` keeps its place in a checkpoint the same way: each run starts where the last one ended. Next: state, windows and watermarks (lesson 06.03)."],
    ],
    log: ["● Recap: source, checkpoint and sink", "✓ Exactly-once = replayable source + checkpoint + idempotent sink · 9 of 9 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["checkpoint", "checkpointLocation", "micro-batch"],
  2: ["offsets/", "commits/", "state/", "metadata", "query id"],
  3: ["write-ahead log", "offsets/N", "commits/N", "walCommit"],
  4: ["offset", "replayable source", "Kafka", "Event Hubs", "Delta source"],
  5: ["idempotent sink", "txn action", "appId", "version"],
  6: ["offsets/N", "commits/N", "sink log", "orphan file", "replay"],
  7: ["offsets/N", "commits/N", "batchWatermarkMs", "logOffset", "_spark_metadata"],
  8: ["checkpointLocation", "new checkpoint", "query id", "full reprocess"],
  9: ["replayable source", "checkpoint", "idempotent sink", "exactly-once"],
};
