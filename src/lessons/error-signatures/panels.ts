import type { PanelSpec } from "../kit";

/*
 * Lesson 14.04 · Reading Error Signatures (Depth 1): the teaching-panel copy. Mirrors docs/learning-map.md (entry 14.04). The error texts and counts come from the captured
 * artifacts (../repair-artifacts: open-source Delta Lake on a laptop); isolation levels, row-level concurrency, schema evolution, skipChangeCommits and Run as are from the Azure
 * Databricks docs. PERMISSION_DENIED could not be captured: no message wording is quoted. The Synapse Bridge card is generated from the learning map, not written here.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "An error is not random. Its class and first sentence name the mechanism that refused the work: a commit check, a schema check, a stream's rule about its source, or a privilege check."],
      ["para", "Four alerts are waiting in the queue. Each replays a mechanism from an earlier track. Pick an alert to read its message, then fix them one at a time."],
      ["note", "Real name", "Search for the error **class**, such as `DELTA_SOURCE_TABLE_IGNORE_CHANGES`. The words around it can differ between open-source Delta Lake and Databricks."],
    ],
    log: ["● Four alerts in the incident queue", "● Each one names a mechanism", "✓ Read the class, then the mechanism"],
  },
  2: {
    kind: "Break it",
    blocks: [
      ["para", "At 03:12 the nightly `MERGE` into `contoso.silver.orders` fails. A backfill committed to the same table while it ran. Both started from the same version, and Delta lets the second commit through only if the first did not change what the second read."],
      ["para", "Choose what the other writer did and press **Run the race**. The captured runs used Serializable, the only level open-source Delta 4.0.0 accepted. Databricks documents WriteSerializable as its default: switch the level to see what changes."],
      ["note", "Real name", "`ConcurrentAppendException`: a concurrent operation added files in a partition (or anywhere in an unpartitioned table) that your operation reads."],
    ],
    log: ["● The nightly MERGE and a backfill both read version 0", "● The backfill commits version 1", "✕ The MERGE is refused"],
  },
  3: {
    kind: "Fix it",
    blocks: [
      ["para", "Pick a fix and press **Apply the fix**. The best fixes remove the overlap rather than wait for it to pass."],
      ["para", "Naming the region in both conditions keeps the writers in different partitions. A retry works tonight and leaves the race in place. Row-level concurrency is a Databricks feature with prerequisites, listed in the result."],
      ["note", "Real name", "Retry logic belongs on the `MERGE`, `UPDATE` or `DELETE`: it is the operation that reads the data that fails, not the plain `INSERT`."],
    ],
    log: ["● A fix is chosen", "● The writers run again", "✓ The alert is resolved"],
  },
  4: {
    kind: "Break it",
    blocks: [
      ["para", "At 04:05 a source adds a column, `channel`, and the nightly load stops. A Delta table checks every write against its schema and refuses one that does not match, instead of changing the table behind your back."],
      ["para", "Choose what changed at the source and watch the parcel reach the schema check. Not every change is an error: a missing column loads as NULL, and a `MERGE` with `UPDATE SET *` leaves a new column out."],
      ["note", "Real name", "The new column raised an `AnalysisException`: \"A schema mismatch detected when writing to the Delta table\", with error class `_LEGACY_ERROR_TEMP_DELTA_0007` in this build. The type change raised `DELTA_FAILED_TO_MERGE_FIELDS`."],
    ],
    log: ["● A parcel with an extra field reaches the table", "● The schema check compares it with the table", "✕ The write is refused"],
  },
  5: {
    kind: "Fix it",
    blocks: [
      ["para", "Evolve a schema on purpose, per write: set `mergeSchema` on the write, or use `WITH SCHEMA EVOLUTION` on a `MERGE`. Databricks recommends this over a session-wide setting."],
      ["para", "Try the fixes. `mergeSchema` adds a column but never changes a column's type. A schema change also conflicts with concurrent writes and stops streams that read the table, so coordinate it."],
      ["note", "Real name", "`spark.databricks.delta.schema.autoMerge.enabled` is the session-wide switch for `MERGE`. With it on, the captured `MERGE` added `channel`; with it off, the `MERGE` ignored the column."],
    ],
    log: ["● A fix is chosen", "● The write reaches the schema check", "✓ The schema fits"],
  },
  6: {
    kind: "Break it",
    blocks: [
      ["para", "At 05:40 the stream that reads `contoso.bronze.orders` stops with *detected a data update*. A Delta stream reads its source as a feed of appended files. An `UPDATE`, `DELETE` or overwrite rewrites files, and the stream cannot treat them as new rows."],
      ["para", "Choose the change at the source. All three raise the same error class; plain appends were fine the whole time."],
      ["note", "Real name", "`DELTA_SOURCE_TABLE_IGNORE_CHANGES`, reported inside a `STREAM_FAILED` error: the stream query terminated with this exception."],
    ],
    log: ["● The stream carries the source's appends to the sink", "● The source is rewritten", "✕ The restarted stream fails at the rewrite"],
  },
  7: {
    kind: "Fix it",
    blocks: [
      ["para", "Each way out has a cost. `skipChangeCommits` ignores the rewrite, so the sink keeps its old values. A new checkpoint on the same sink reads the whole source again and writes it twice. A new checkpoint on an emptied sink, a full refresh, ends up matching the source."],
      ["para", "Choose a fix and apply it. In the capture the sink already held one row for each of its 1,600 source rows. Databricks also documents reading the change data feed (lesson 08.04), which carries updates and deletes."],
      ["note", "Real name", "`skipChangeCommits` replaces the older `ignoreChanges` option from Databricks Runtime 12.2 LTS."],
    ],
    log: ["● A fix is chosen", "● The stream restarts", "✓ The stream runs again"],
  },
  8: {
    kind: "Predict",
    blocks: [
      ["para", "At 06:30 the nightly job fails with `PERMISSION_DENIED` on `contoso.silver.orders`. Run by hand in a notebook, the same code works. Before you watch both runs, decide why."],
      [
        "predict",
        "Why does the same code fail only in the scheduled job?",
        ["The job's cluster is smaller than the notebook's.", "The job runs as a different identity, which lacks a privilege you hold.", "Notebooks get extra privileges that jobs never get.", "The table is locked while a job runs."],
      ],
      [
        "reveal",
        "The job runs as a different identity. A job uses the privileges of its **Run as** identity: its creator by default, or a service principal. Your notebook runs as you. Unity Catalog checks whoever is running the code, so the two runs get different answers.",
      ],
      ["note", "Watch for", "Rerunning the notebook by hand tests your privileges, not the job's."],
    ],
    log: ["● You run the notebook by hand", "✓ Every door opens for you", "● The scheduled job runs as its service principal", "✕ A door stays shut"],
  },
  9: {
    kind: "Mechanism",
    blocks: [
      ["para", "A job's **Run as** setting names the identity whose privileges the run uses. By default it is the person who created the job; Databricks recommends a service principal, so the job does not break when its owner leaves or changes privileges."],
      ["para", "That identity needs the whole chain: `USE CATALOG`, `USE SCHEMA` and `SELECT`. The files are different: it holds no storage key, and Unity Catalog uses the storage credential to reach them (lesson 05.02). Choose who runs the job, grant what is missing, and press **Run the job**."],
      ["note", "Real name", "`PERMISSION_DENIED` is the error class. Its message could not be captured for this lesson, so none is quoted: read the real one in your own run output."],
    ],
    log: ["● The job runs as its identity", "● The identity walks the privilege chain", "✓ Unity Catalog reaches the files with the storage credential"],
  },
  10: {
    kind: "Recap",
    blocks: [
      ["para", "Read the class first, name the mechanism, then pick the smallest fix that removes the cause."],
      ["recap", "Drop each card on the alert it belongs to: a mechanism and a fix for each."],
    ],
    log: ["● Four errors, four mechanisms", "✓ Error → mechanism → fix · 10 of 10 steps"],
  },
};

export const STEP8_AFTER = "Try the what-ifs: run it as you or as the service principal, and grant the missing privilege.";

/** The Technical View chips per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["error class", "ConcurrentAppendException", "DELTA_SOURCE_TABLE_IGNORE_CHANGES", "PERMISSION_DENIED"],
  2: ["ConcurrentAppendException", "optimistic concurrency", "WriteSerializable", "Serializable"],
  3: ["partition filter", "row-level concurrency", "deletion vectors", "retry"],
  4: ["schema enforcement", "AnalysisException", "DELTA_FAILED_TO_MERGE_FIELDS", "autoMerge"],
  5: ["mergeSchema", "WITH SCHEMA EVOLUTION", "overwriteSchema", "schema evolution"],
  6: ["DELTA_SOURCE_TABLE_IGNORE_CHANGES", "STREAM_FAILED", "checkpoint", "append-only source"],
  7: ["skipChangeCommits", "checkpointLocation", "full refresh", "change data feed"],
  8: ["Run as", "service principal", "PERMISSION_DENIED", "Unity Catalog"],
  9: ["Run as", "USE CATALOG", "USE SCHEMA", "storage credential"],
  10: ["error class", "mechanism", "fix"],
};
