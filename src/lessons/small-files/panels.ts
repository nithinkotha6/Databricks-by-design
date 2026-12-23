import type { PanelSpec } from "../kit";
import { fmtBytes, fmtCount, GB, MB } from "../tuning-shop";
import { ADDED, APPENDS, BATCHES, BYTES, ENG, FILES, PER_BATCH, REAL_OPT, REMOVED, RUN, TABLE, TASKS_PER_APPEND } from "./model";

/*
 * Lesson 11.01 · Small Files & OPTIMIZE: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 11.01). The Synapse bridge card is generated from
 * the learning map, not written here. Documented facts (Azure Databricks docs, read Dec 2026: "Control data file size", "Optimize data file layout", "Predictive
 * optimization for Unity Catalog managed tables"): the 256 MB autotuned target below 2.56 TB (1 GB from 10 TB), optimized writes (shuffle before the write, 128 MB
 * when `true`), auto compaction (after a successful write, on the writer's cluster, only files not compacted before; `auto: true` in the history), idempotent
 * bin-packing, snapshot isolation for readers, predictive optimization (what it runs, serverless jobs billing, enable syntax, 7-day default retention, managed tables
 * only). Real numbers: tuning-artifacts (Delta Lake / Spark local mode on a laptop). Modelled: the 50,000-file story, every latency, the MERGE rewrite.
 */

const kb = (b: number) => `${(b / 1024).toFixed(1)} KB`;
const SMALL_KB = kb(RUN.before.logAddsActive.avgBytes ?? 0);

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A **small file** is a data file far below the size a table should have: kilobytes where it should be hundreds of megabytes. Nobody writes them on purpose. They come from how data arrives."],
      ["para", `Picture a streaming job that lands change files into \`${TABLE}\` every minute. Each micro-batch is split into ${PER_BATCH} partitions and each partition can write its own file. After ${BATCHES} micro-batches the yard holds **${fmtCount(FILES)} envelopes** of about 400 KB. This is an **illustrative scenario**: the numbers are invented, the mechanism is real.`],
      ["para", "Frequent small appends and writes spread over many partitions do the same. The table works, but every file is one more thing to find and open."],
      ["note", "Real name", "A small file is a small Parquet data file in a Delta table. The table's log lists each one with an `add` action."],
    ],
    log: ["● A streaming job lands a micro-batch every minute (illustrative)", `● Each micro-batch writes up to ${PER_BATCH} tiny files`, `▲ ${fmtCount(FILES)} files, about 400 KB each`],
  },
  2: {
    kind: "Break it",
    blocks: [
      ["para", "Run the same query over the same data and choose how many files hold it. The reader forklift makes **one trip per file**: find it, open it, read its footer, then read the data. The meter splits the time between those jobs."],
      ["para", `With ${fmtCount(500)} files there are few trips. With ${fmtCount(FILES)} files nearly all the time goes on trips, not on data. The data did not change; only the number of files did.`],
      ["para", `The latencies are **modelled** with invented constants. They show the shape, not a measurement. Step 4 shows a real run.`],
      ["note", "Real name", "Delta finds a table's files in its log, one `add` action each, not by listing the folder. Every file still costs a request to open it and read its Parquet footer before a row is read. The meter's find slice stands for that planning work."],
    ],
    log: ["● The query starts: find the files, open each one, read the data", "▲ One trip per file, whatever its size", "✕ Per-file work dominates the scan (modelled)"],
  },
  3: {
    kind: "Fix it",
    blocks: [
      ["para", "**OPTIMIZE** rewrites small files into larger ones. It is **bin-packing**: small files fill a bin up to the target size, and each full bin becomes one new file."],
      ["para", `Press OPTIMIZE. The autotuned target is 256 MB for tables under 2.56 TB (docs), so the ${fmtCount(REMOVED)} small files, about ${fmtBytes(BYTES)}, become **${fmtCount(ADDED)} files**. The rows are the same; only the files are fewer. This result is modelled from the scenario.`],
      ["para", "Run it again and nothing changes: bin-packing is idempotent. Readers are not interrupted while it runs, because they read a consistent snapshot of the table."],
      ["note", "Real name", `\`OPTIMIZE ${TABLE}\`. In the Delta log it is one commit: a \`remove\` action for every file it replaces and an \`add\` action for every file it writes. Step 4 opens a real one.`],
    ],
    log: ["● OPTIMIZE reads the table's small files", "● They are packed into bins up to the target size", `✓ Ledger: ${fmtCount(REMOVED)} remove, ${fmtCount(ADDED)} add (modelled)`],
  },
  4: {
    kind: "Inspect",
    blocks: [
      ["para", `Open the commit. This one is **real**, captured from a run of open-source Delta Lake ${ENG.deltaVersion} on a laptop. ${APPENDS} appends of ${TASKS_PER_APPEND} write tasks left **${fmtCount(REAL_OPT.numRemovedFiles)} tiny files** (about ${SMALL_KB} each). OPTIMIZE replaced them with **${REAL_OPT.numAddedFiles} file**.`],
      ["para", `\`commitInfo\` reports \`numRemovedFiles\` ${fmtCount(REAL_OPT.numRemovedFiles)} and \`numAddedFiles\` ${REAL_OPT.numAddedFiles}. The commit holds ${fmtCount(REAL_OPT.removeActions)} \`remove\` actions and ${REAL_OPT.addActions} \`add\`, all with \`dataChange\` false: the rows did not change. The same query ran ${RUN.scanBefore.tasks} Spark tasks before and ${RUN.scanAfter.tasks} after, with the same result.`],
      ["para", `Open-source Delta stops at one file because its target is 1 GB. The ${fmtCount(FILES)}-file story stays modelled: its commit would hold ${fmtCount(REMOVED)} \`remove\` actions and ${fmtCount(ADDED)} \`add\`. Timings in the drawer come from a laptop and are not typical.`],
      ["note", "Real name", "`DESCRIBE HISTORY` shows these numbers as `operationMetrics`. On Databricks, `OPTIMIZE` also returns the minimum, maximum and total size of the files it removed and added."],
    ],
    log: ["● The OPTIMIZE commit is the newest page in the ledger", `● ${fmtCount(REAL_OPT.numRemovedFiles)} remove actions, ${REAL_OPT.numAddedFiles} add action`, "✓ Real output, captured from open-source Delta Lake on a laptop"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "OPTIMIZE cleans up afterwards. Two settings stop the pile-up. **Optimized writes** shuffle the data before it is written, so a write makes fewer, larger files. **Auto compaction** runs right after a write succeeds and combines small files that were not compacted before."],
      ["para", `Pick a setting: the same ${APPENDS} appends land each time. These counts are **real**, from the run in step 4: ${fmtCount(RUN.before.numFiles)} files with neither, 30 with optimized writes, 41 with auto compaction after 10 automatic OPTIMIZE commits. Writing took longer on the laptop; the ratios are not typical of a cluster.`],
      ["para", "Neither replaces OPTIMIZE (docs). Auto compaction runs on the cluster that wrote the data. On Unity Catalog managed tables Databricks tunes file sizes for you, and some operations such as MERGE have them on by default."],
      ["note", "Real name", "Table properties `delta.autoOptimize.optimizeWrite` and `delta.autoOptimize.autoCompact`. An auto compaction shows in the table history as an `OPTIMIZE` whose `auto` parameter is true."],
    ],
    log: [`● ${APPENDS} appends of ${TASKS_PER_APPEND} write tasks land (captured run)`, "● The setting decides how many files each append leaves", "✓ File count and write time compared with the plain run"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Predictive optimization** removes the schedule. For a Unity Catalog **managed table**, Azure Databricks finds the tables that would benefit and queues `OPTIMIZE`, `VACUUM` and `ANALYZE` on its own, running them when it is cost effective. They run in the background on serverless compute for jobs and are billed as serverless jobs."],
      ["para", `Enable it with \`ALTER TABLE ${TABLE} ENABLE PREDICTIVE OPTIMIZATION\`, or on a schema, a catalog or the account: tables inherit the setting unless they override it. The docs say it is enabled by default, so check your account. It does not cover external tables.`],
      ["para", "**Documented, not run here.** No workspace was used: the bot and its schedule follow the docs, and the file counts are the modelled story. VACUUM only deletes files past the retention window, 7 days by default."],
      ["note", "Real name", "Predictive optimization. Its history is in `system.storage.predictive_optimization_operations_history`. The docs list a Premium plan workspace and SQL warehouses or Databricks Runtime 12.2 LTS or above."],
    ],
    log: ["● Predictive optimization is on for the table", "● The bot queues OPTIMIZE: the files are small", "✓ OPTIMIZE ran; VACUUM follows after the retention window (documented)"],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "Compaction is not free, and bigger is not always better. An OPTIMIZE pass rewrites the files it packs, which costs compute. Fewer, larger files make **reads** cheaper. But a MERGE rewrites every file that holds a matching row, so larger files mean more data rewritten for the same few changes."],
      ["para", "Move the file size. Reads get faster as files grow, and so does the data a MERGE rewrites. Everything here is **modelled**: 40 changed rows landing in random places, and the read and rewrite speeds of the earlier steps."],
      ["para", "That is why Databricks picks a target from the table size, 256 MB below 2.56 TB and up to 1 GB from 10 TB, rather than one size for every table."],
      ["note", "Real name", "`delta.targetFileSize` sets a fixed target for one table. Without it, Databricks autotunes. Running OPTIMIZE more often helps readers but costs more compute (docs); Databricks suggests starting with a daily run."],
    ],
    log: ["● A file size is chosen (modelled)", "● Reads and a MERGE are costed at that size", "✓ Small files: cheap MERGE, many trips. Big files: few trips, big MERGE"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "**Fewer, right-sized files.** Every file costs a trip, so thousands of tiny ones slow a read. OPTIMIZE bin-packs them in one commit: many `remove` actions, a few `add`. Optimized writes and auto compaction stop them at write time. Predictive optimization runs the maintenance for Unity Catalog managed tables."],
      ["para", `In the Contoso estate, Qlik change files landing every few minutes are the illustrative case. Targets: 256 MB autotuned below 2.56 TB (up to ${fmtBytes(GB)} from 10 TB), and ${fmtBytes(128 * MB)} for the settings that say \`true\`.`],
      ["recap", "Drop each idea onto the part of the shop it describes."],
      ["note", "Note", "Next: lesson 11.02 reads the labels on those crates: data skipping."],
    ],
    log: ["● Recap: envelopes, press, ledger, crates", "✓ Lesson complete · 8 of 8 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Small file", "Micro-batch", "Shuffle partitions", "Delta log add action"],
  2: ["Parquet footer", "File open", "Delta log", "Scan"],
  3: ["OPTIMIZE", "Bin-packing", "remove / add actions", "Target file size"],
  4: ["numRemovedFiles", "numAddedFiles", "dataChange: false", "DESCRIBE HISTORY"],
  5: ["Optimized writes", "Auto compaction", "auto: true", "autoOptimize settings"],
  6: ["Predictive optimization", "Unity Catalog managed table", "VACUUM", "ANALYZE"],
  7: ["MERGE rewrite", "delta.targetFileSize", "OPTIMIZE cost", "Autotuned target"],
  8: ["OPTIMIZE", "Optimized writes", "Auto compaction", "Predictive optimization"],
};
