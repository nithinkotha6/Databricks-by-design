import type { PanelSpec } from "../kit";
import { fmtInt, fmtKB, fmtMB } from "../ledger-room/artifacts";
import { commit, file, liveAt, sumBytes, sumRows } from "../ledger-room/story";

/*
 * Lesson 02.02 · The Transaction Log — the teaching-panel copy. Mirrors docs/storyboards/02-02-delta-log.md
 * (the source of truth): change both together. The Synapse notes and the Bridge card are generated from
 * the learning map, not written here. Steps 5, 7, and 8 compute their factory log from what the learner ran.
 * Numbers that come from the real files (sizes, row counts, file counts) are read from the artifact data,
 * so regenerating the artifacts cannot leave stale figures in the copy.
 */
const PAGE_1 = commit(1);
const PAGE_4 = commit(4);
const FILE_A = file("A");
const FILE_B = file("B");
const FILE_C = file("C");
const ADDED_BY_1 = sumRows(PAGE_1.adds);
const LIVE_AT_9 = liveAt(9).length;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "This is the folder of a table, `contoso.silver.orders`: four Parquet files in the yard. Which of them are part of the table?"],
      ["para", "The folder cannot say. A file might be left over from a job that died, or be a copy, and nothing in a file's name tells you. Something outside the files has to say which ones count."],
      ["para", "Ask the ledger. Beside the yard is a ledger room: numbered pages, each recording one change to the table. The table is whatever the pages say."],
      ["note", "Real name", "The ledger is the Delta **transaction log**: a folder called `_delta_log` inside the table's folder on ADLS. A Delta table is Parquet files plus that log."],
    ],
    log: ["● Folder listing: 4 Parquet files", "● Ledger opened: 2 pages (v0, v1)", "✓ The table is 3 files: A, B, C", "⦸ The fourth file is on no page"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A table begins with its first commit. The job packs file A into the yard, then drafts page 0. A page is a list of **actions**: things that happened to the table."],
      ["para", "Every table's first commit has **protocol** and **metaData**, and this one has an **add** too, because it writes data. **protocol** says which reader and writer versions may use the table. **metaData** is the contract: the schema (columns and types), partition columns, and settings. **add** puts file A into the table, with its size and statistics. A fourth line, `commitInfo`, is a label: when the commit ran and what operation it was."],
      ["para", "Seal the page and A is part of the table. Open the real page to read it."],
      ["note", "Real name", "Page 0 is the file `00000000000000000000.json` in `_delta_log`: one JSON action per line. The name is the version, zero-padded to 20 digits."],
    ],
    log: [`● Writer packs file A: ${fmtMB(FILE_A.bytes)}`, "● Page 0 drafted: protocol, metaData, add", "✓ Page 0 sealed: A is in the table"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "Now INSERT two more days of orders. The job works in a fixed order: **data files first, then the page**."],
      ["para", "While it works, files B and C sit in the yard but no page names them. A reader that checks now sees version 0 and one file. When the page is sealed, both files join at once: version 1, three files, never one without the other."],
      ["para", "That is an **atomic commit**. The page is the commit, and a page either exists or it does not. Seal it when you are ready."],
      ["note", "Real name", "The seal works because storage refuses to create a file that already exists: writers never overwrite a page, so version 1 can be written only once. With catalog commits, Unity Catalog makes that call instead (lesson 02.03)."],
    ],
    log: ["● INSERT started: 2 files to write", "● Files B and C written (not in the table yet)", "● Reader asked: v0, 1 file", "✓ Page 1 sealed", "● Reader asked: v1, 3 files"],
  },
  4: {
    kind: "Inspect",
    blocks: [
      ["para", "Open page 1. Each `add` line names one data file and carries its statistics: the row count and the smallest and largest value of every column. It is the packing slip again, now copied into the ledger."],
      ["para", `The page is tiny: ${fmtKB(PAGE_1.bytes)} describes ${fmtMB(sumBytes(PAGE_1.adds))} of data. Click a line to find its file in the yard.`],
      ["note", "Note", "Because the statistics are on the page, an engine can decide which files to open without opening any of them. Data skipping builds on this, and a later track covers it."],
    ],
    log: ["● Page 1 opened: 3 entries", `● add: file B · ${fmtInt(FILE_B.rows)} rows`, `● add: file C · ${fmtInt(FILE_C.rows)} rows`, `✓ ${fmtInt(ADDED_BY_1)} rows added by a ${fmtKB(PAGE_1.bytes)} page`],
  },
  5: {
    kind: "Break it",
    blocks: [
      ["para", "Writers fail. A cluster is preempted, a notebook is cancelled, a connection drops. Choose when the job dies and see what a reader finds."],
      ["para", "Kill it before it writes and nothing happens. Kill it after the files land but before the page is sealed and the files sit in the yard, **unreferenced**: no page names them, so no reader ever sees them. Kill it after the seal and the commit stands; the death changes nothing."],
      ["para", "Nothing in the table needs undoing, because the table changes only when a page is sealed. The orphaned files simply stay in the folder, unreferenced, until VACUUM removes them."],
      ["note", "Watch for", "Orphan files cost storage until **VACUUM** removes files that no commit references and that are older than the retention period."],
    ],
    log: ["● Job started", "● File written to the yard", "✕ Job died before the page was sealed", "✓ Reader sees v1: 3 files (the orphan is invisible)"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "A retention rule says: delete orders before 2 December. Before reading any data, the job checks the statistics on the pages. Files B, C, and D start on 2 December or later, so they cannot match. Only file A can."],
      ["para", "The job reads A and finds that every row matches. There is nothing left to keep, so nothing is rewritten. It seals page 4 with one **remove** action naming file A. The file stays in the yard, ghosted: gone from the table, not from storage, so readers already running and older versions can still use it."],
      ["para", `Open page 4: ${fmtInt(PAGE_4.bytes)} bytes that remove ${fmtInt(PAGE_4.metrics.num_deleted_rows)} rows. A DELETE that matches only some of a file's rows is different: the file is rewritten without them, or marked with a deletion vector (lesson 02.04).`],
      ["note", "Watch for", "`remove` is a tombstone. A file is deleted from storage only when VACUUM runs, after the retention period (7 days by default)."],
    ],
    log: ["● DELETE started: order_ts before 2 Dec", "● Statistics: B, C, and D cannot match, so only A is read", "● File A: every row matches · nothing to rewrite", "✓ Page 4 sealed: remove A", "● Reader sees v4: 3 files · A stays in the yard"],
  },
  7: {
    kind: "Mechanism",
    blocks: [
      ["para", "How does a reader know which files are live? It replays the ledger from page 0, in order, with one rule per action."],
      ["para", `**add** puts a file in the set. **remove** takes it out. **metaData** replaces the schema, and **protocol** replaces the version requirements. After the last page, whatever was added and not removed is the table's **snapshot**: ${LIVE_AT_9} files at version 9.`],
      ["para", "Move the slider to read the table as of an earlier version: the same replay, stopped sooner."],
      ["note", "Real name", "Real readers do not flip pages one by one: Spark reads the log as a distributed job, and other engines replay it newest first. The rule is the same: the table is the sum of its pages."],
    ],
    log: ["● Reader starts at v0", "● v2: schema gains channel (7 columns)", "● v4: file A removed", `✓ v9: ${LIVE_AT_9} files live`],
  },
  8: {
    kind: "Mechanism",
    blocks: [
      ["para", "Replaying every page gets slower as a table grows: a table that commits every minute adds 1,440 pages a day. So every so often the writer saves a **checkpoint**: one Parquet file holding the whole replayed state."],
      ["para", "Commit three more versions. When version 10 lands, the Σ sheet appears and the `_last_checkpoint` ribbon moves onto it. From then on a reader jumps to the ribbon, reads the checkpoint, and reads only the pages after it. Switch the checkpoint off to see how much work it saves."],
      ["note", "Real name", "The checkpoint is a file named `…010.checkpoint.parquet` in `_delta_log`, and `_last_checkpoint` is a small JSON file pointing at it, so a reader does not have to list a huge folder. Open-source Delta Lake writes one every 10 commits by default (`delta.checkpointInterval`); Azure Databricks tunes the frequency itself, so 10 is this story's number. A checkpoint keeps `remove` entries until they expire. This is the classic layout; checkpoint V2, used by liquid-clustered tables, adds sidecar files."],
    ],
    log: ["● v9: 10 pages to replay", "● v10 sealed", "✓ Checkpoint written at v10 · _last_checkpoint updated", "● Reader at v12: checkpoint + 2 pages"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "A Delta table is a folder of Parquet files **plus** the ledger that says which of them count. The ledger is ordered, numbered, and append-only: each page is one atomic commit made of actions (`add`, `remove`, `metaData`, `protocol`)."],
      ["para", `Readers replay it, or start from a checkpoint. Writers write files first and seal the page second, which is why a dead job leaves only invisible orphans and why a delete can be one ${fmtInt(PAGE_4.bytes)}-byte page.`],
      ["recap", "Drop each term onto the object it names."],
      ["note", "Note", "Next: two jobs try to seal the same page number. Lesson 02.03 shows who wins."],
    ],
    log: ["● Recap: the ledger, page by page", "✓ The log is the table · 9 of 9 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["transaction log", "_delta_log", "Parquet", "ADLS Gen2"],
  2: ["commit", "protocol", "metaData", "add", "commitInfo"],
  3: ["atomic commit", "uncommitted file", "snapshot", "version"],
  4: ["add", "stats", "numRecords", "minValues", "maxValues", "nullCount"],
  5: ["uncommitted file", "orphan file", "VACUUM", "snapshot"],
  6: ["remove", "tombstone", "data skipping", "DELETE", "VACUUM"],
  7: ["log replay", "snapshot", "action reconciliation"],
  8: ["checkpoint", "_last_checkpoint", "_delta_log"],
  9: ["transaction log", "commit", "checkpoint", "_last_checkpoint", "remove"],
};
