import type { PanelSpec } from "../kit";
import { fmtInt, fmtKB, fmtMB, plural } from "../ledger-room/artifacts";
import { COMMITS, FILES, LAST_VERSION, liveAt } from "../ledger-room/story";
import { AVG_COMMIT_BYTES, AVG_FILE_BYTES, BEFORE_DELETE, DEFAULT_FILE_DAYS, DEFAULT_LOG_DAYS, REAL_SPAN_S, REMOVED, restorePlan, SCHEMA_CHANGE } from "./model";

/*
 * Lesson 02.05 · Time Travel, RESTORE & VACUUM: the teaching-panel copy. Steps 1 to 7 compute their factory log from what the
 * learner ran, so the `log` lines here are the default story. Numbers that come from the real files (versions, file counts, sizes,
 * metrics) are read from ../ledger-room, never typed. The Databricks defaults and behaviours (7 days, 30 days, DRY RUN, LITE and
 * FULL, RESTORE needing its files) are from the Azure Databricks and Delta Lake documentation. The Synapse notes and the Bridge
 * card are generated from the learning map, not written here.
 */
const A = REMOVED;
const IN_YARD = FILES.length;
const LIVE_NOW = liveAt(LAST_VERSION).length;
const AT_BEFORE = liveAt(BEFORE_DELETE);
const PLAN = restorePlan(BEFORE_DELETE);
const DELETE_METRICS = COMMITS[A.removedAt!].metrics;
const andList = (ids: readonly string[]) => (ids.length > 1 ? `${ids.slice(0, -1).join(", ")}, and ${ids[ids.length - 1]}` : ids.join(""));
const files = (n: number) => `${n} ${plural(n, "file")}`;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", `Here is \`contoso.silver.orders\` today, at version ${LAST_VERSION}. The yard holds ${IN_YARD} crates, but the ledger says only ${LIVE_NOW} of them are the table. The ghosted crate is file ${A.id}.`],
      ["para", `A DELETE took it out at version ${A.removedAt}. It matched every row of ${A.id}, so there was nothing to rewrite: it wrote one **remove** line on a new page. Nobody carries the crate away. It stays in the yard, out of the table and still in storage.`],
      ["para", `That gap is what time travel uses. The page for version ${BEFORE_DELETE} still says ${A.id} is part of the table, and ${A.id} is still there to read. Choose which version the reader asks for and watch which crates light up.`],
      ["note", "Real name", "A `remove` is a **tombstone**: it takes a file out of the table's current state and deletes nothing from storage. A file leaves storage only when `VACUUM` removes it, after the retention period (7 days by default)."],
    ],
    log: [`● Folder listing: ${IN_YARD} Parquet files`, "● Reader replays the ledger", `✓ The table is ${LIVE_NOW} files`, `● File ${A.id}: removed at v${A.removedAt}, still in the yard`],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "To read an old version, the reader does what it always does: it replays the ledger from page 0, adding and removing files with each page. It simply stops at page N. The files left standing are that version of the table. Nothing is copied or rebuilt."],
      ["para", "Ask by number with **VERSION AS OF**, or by time with **TIMESTAMP AS OF**. A timestamp reads the latest version committed at or before it. Switch to Timestamp and move the clock: several seconds can land on the same version, and a time before the first commit has no version at all."],
      ["para", "Move the scrubber. The reader walks to page N, files added after it stay dim, and files removed by then ghost."],
      ["note", "Real name", `\`SELECT * FROM contoso.silver.orders VERSION AS OF ${BEFORE_DELETE}\`. You can also write \`contoso.silver.orders@v${BEFORE_DELETE}\`, or set the reader options \`versionAsOf\` and \`timestampAsOf\`. Without in-commit timestamps, a commit's time is its file's modification time, so copying a table can change what a timestamp finds.`],
    ],
    log: ["● Reader starts at v0", `● v${SCHEMA_CHANGE.version}: the schema gains a column`, `● v${A.removedAt}: file ${A.id} removed`, "✓ Snapshot rebuilt"],
  },
  3: {
    kind: "Inspect",
    blocks: [
      ["para", "Every page starts with a `commitInfo` line: what ran, with which parameters, and what it did. **DESCRIBE HISTORY** is that line from every page, newest first, laid out as a table."],
      ["para", "Open it and pick a row. These rows are real: delta-rs, an open-source Delta writer, wrote the commit files for this lesson. It records the operation, its parameters and metrics, and its own name. Databricks also records who ran it (user, cluster, notebook or job) and the isolation level, and names its metrics in camelCase, such as `numRemovedFiles`."],
      ["para", `The metrics say what a version changed. Version ${A.removedAt} reports ${files(DELETE_METRICS.num_removed_files)} removed and ${fmtInt(DELETE_METRICS.num_deleted_rows)} rows deleted: the DELETE that left file ${A.id} in the yard.`],
      ["note", "Note", `\`DESCRIBE HISTORY\` reads the log, so it reaches back as far as the log is kept (\`delta.logRetentionDuration\`, ${DEFAULT_LOG_DAYS} days by default), even when the files behind an old version are gone.`],
    ],
    log: [`● DESCRIBE HISTORY: ${COMMITS.length} versions, newest first`, `● v${A.removedAt}: DELETE · ${files(DELETE_METRICS.num_removed_files)} removed`, "● Row picked: its page and files ring in the scene", `✓ History comes from the log, not from the files`],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "**RESTORE** puts the table back the way it was at an older version. It does not rewind the ledger. It writes a **new** page, one version higher: a `remove` for every file added since, and an `add` for every file removed since."],
      ["para", `Pick a version to restore to. The real history has no RESTORE, so page v${LAST_VERSION + 1} is built for this lesson, and its counts and sizes are computed from the real files. Restoring to version ${BEFORE_DELETE} removes ${files(PLAN.remove.length)} and brings file ${A.id} back from the yard.`],
      ["para", `No data is copied: the new page points at crates that are still there. That is also its limit. **RESTORE needs the old files.** Restoring to version ${BEFORE_DELETE} or earlier needs file ${A.id}: switch ${A.id} to "Hauled away" and run it again to see it fail.`],
      ["note", "Watch for", "Once the files are gone (hauled away by VACUUM, or deleted by hand), restoring to a version that names them fails. Restoring part of it is possible only with `spark.sql.files.ignoreMissingFiles` set to `true`. A restore is also a data change: a streaming reader sees the re-added files as new data."],
    ],
    log: [`● RESTORE … TO VERSION AS OF ${BEFORE_DELETE} (v${LAST_VERSION + 1} is constructed)`, `● Page v${LAST_VERSION + 1} drafted: ${PLAN.remove.length} remove, ${PLAN.add.length} add`, `✓ Page v${LAST_VERSION + 1} sealed`, `● Reader sees v${LAST_VERSION + 1}: ${files(PLAN.after.length)}`],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "**VACUUM** is the scrap crew, and it is what deletes data files. It looks for crates that no version inside the retention period needs, and hauls them away."],
      ["para", `A crate is a candidate when the current table does not name it **and** it has been out of the table for longer than the retention period: ${DEFAULT_FILE_DAYS} days by default (\`delta.deletedFileRetentionDuration\`). The clock starts at the \`remove\`, not when the file was written.`],
      ["para", `Move the clock. The real commits all landed within ${Math.ceil(REAL_SPAN_S)} seconds, so the days here are illustrative. Nothing is hauled until file ${A.id} has been out for more than ${DEFAULT_FILE_DAYS} days. Then scrub back: versions 0 to ${BEFORE_DELETE} name ${A.id}, so they now point at a file that is not there. Versions ${A.removedAt} and up still work. The ledger is untouched: VACUUM never deletes log files.`],
      ["note", "Real name", "`VACUUM table DRY RUN` lists up to 1,000 files and deletes nothing. The default mode, `FULL`, lists the whole table folder, so it also deletes files no commit names, such as leftovers of a failed write. `LITE` reads the log instead of listing the folder: faster, but it skips those. With predictive optimization on a Unity Catalog managed table, Databricks runs VACUUM for you."],
    ],
    log: [`● VACUUM starts: ${IN_YARD} files in the yard`, `● File ${A.id}: out of the table since v${A.removedAt}`, `✓ ${files(1)} hauled away · ${fmtMB(A.bytes)} freed`, `● Reader at v${BEFORE_DELETE} now misses ${A.id}`],
  },
  6: {
    kind: "Break it",
    blocks: [
      ["para", `A long query started when the table was at version ${BEFORE_DELETE}, so it reads the files of that version: ${andList(AT_BEFORE)}. It opens them one after another (the order here is illustrative). The DELETE at version ${A.removedAt} has since taken ${A.id} out of the table, but this query still needs it and has not reached it yet.`],
      ["para", `VACUUM waits out a retention period for exactly this reason. Set the retention to 0 hours and the crew treats ${A.id} as garbage the moment it left the table. Run it and the query fails when it opens ${A.id}. Time travel to version ${BEFORE_DELETE} fails the same way, for good.`],
      ["para", "Delta tries to stop you: a retention below the default is refused while the safety check is on, so someone had to switch it off. Choose 7 days, or turn the check back on, and the query finishes."],
      ["note", "Watch for", "Keep the retention longer than your longest running query, stream, or write: too short, and VACUUM can also delete files that a running job has written but not committed yet. On Databricks Runtime 18.0 and above (and on Unity Catalog managed tables from 12.2 LTS), time travel to a version older than the file retention is refused up front instead of failing on a missing file."],
    ],
    log: [`● Long query starts, pinned to v${BEFORE_DELETE}`, "● VACUUM runs with retention 0 hours", `✕ File ${A.id} hauled away`, `✕ Query fails: file ${A.id} not found`],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", `Two clocks decide how far back time travel reaches. The **log** keeps its pages for \`delta.logRetentionDuration\` (${DEFAULT_LOG_DAYS} days by default). The **files** keep removed crates for \`delta.deletedFileRetentionDuration\` (${DEFAULT_FILE_DAYS} days by default). A version is readable only while both its page and its crates remain, so you can go back as far as the shorter clock.`],
      ["para", `Move both. Keep the log longer than the files and history still lists versions you can no longer read. Keep the files longer than the log and you pay for crates no page lets you reach. A page costs about ${fmtKB(AVG_COMMIT_BYTES)}; a crate about ${fmtMB(AVG_FILE_BYTES)}. The files are the cost.`],
      ["para", `Databricks recommends relying on only the last ${DEFAULT_FILE_DAYS} days of time travel unless you raise both settings. On Databricks Runtime 18.0 and above, the log retention must be at least the file retention.`],
      ["note", "Note", "The storage figures are illustrative, not a bill: each day one file arrives and one old file leaves the table, as the real DELETE did, using this table's real file and page sizes. No prices are shown."],
    ],
    log: [`● Log kept ${DEFAULT_LOG_DAYS} days, files kept ${DEFAULT_FILE_DAYS} days`, `● Time travel reaches back ${DEFAULT_FILE_DAYS} days`, `▲ History lists ${DEFAULT_LOG_DAYS - DEFAULT_FILE_DAYS} days you cannot read`, "✓ Both clocks decide the reach"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Old versions stay readable because changing a table deletes nothing: pages stay in the ledger and crates stay in the yard. Time travel replays the ledger up to version N. RESTORE writes one new page that points back at old crates."],
      ["para", `Two clocks end it. The ledger keeps its pages for the log retention (${DEFAULT_LOG_DAYS} days by default). VACUUM hauls crates after the file retention (${DEFAULT_FILE_DAYS} days by default). Whichever runs out first sets how far back you can go: past the file clock, the pages are still there and the crates are not.`],
      ["recap", "Drop each term onto the object it names."],
      ["note", "Tip", "To keep more history, raise both retention settings together, and expect to store more files."],
    ],
    log: ["● Recap: pages, crates, and two clocks", "✓ Time travel lasts as long as both survive · 8 of 8 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["remove", "tombstone", "VACUUM", "time travel"],
  2: ["VERSION AS OF", "TIMESTAMP AS OF", "log replay", "snapshot"],
  3: ["DESCRIBE HISTORY", "commitInfo", "operationMetrics", "engineInfo"],
  4: ["RESTORE", "commit", "num_restored_files", "dataChange"],
  5: ["VACUUM", "deletedFileRetentionDuration", "DRY RUN", "LITE / FULL"],
  6: ["retentionDurationCheck", "VACUUM", "snapshot isolation", "FileNotFoundException"],
  7: ["logRetentionDuration", "deletedFileRetentionDuration", "time travel"],
  8: ["VERSION AS OF", "RESTORE", "VACUUM", "logRetentionDuration", "deletedFileRetentionDuration"],
};
