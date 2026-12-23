import type { PanelSpec } from "../kit";
import { fmtInt, fmtMB, fmtSize } from "../ledger-room/artifacts";
import { file, LAST_VERSION } from "../ledger-room/story";
import { CUSTOMER_RANGE, CUTOFF_DAY, DELETE_OLD, KEY, LIVE, MERGE_NARROW, MERGE_WIDE, NEXT_VERSION, outcome, TABLE_BYTES, TABLE_ROWS, UPDATE_APART, UPDATE_ONE } from "./model";

/*
 * Lesson 02.04 · UPDATE, DELETE & MERGE on Disk: the teaching-panel copy. The Synapse notes and the Bridge card
 * are generated from the learning map, not written here. Numbers come from the real table (ledger-room) or from
 * arithmetic on it (model.ts); the ones that rest on an assumption say so in the copy.
 */

const H = file("H");
const RANGE_H = `${fmtInt(Number(H.stats.minValues.order_id))} to ${fmtInt(Number(H.stats.maxValues.order_id))}`;
const UPDATE_COST = fmtMB(outcome(UPDATE_ONE, false).bytes);
const APART_COST = fmtMB(outcome(UPDATE_APART, false).bytes);
const WIDE = outcome(MERGE_WIDE, false);
const WIDE_DV = outcome(MERGE_WIDE, true);
const NARROW = outcome(MERGE_NARROW(true), false);
const OLD = outcome(DELETE_OLD, false);
const CHANGES = MERGE_NARROW(true).hits.length;
const SMALL_FILES = WIDE_DV.written.length;
const page = `Page ${NEXT_VERSION}`;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", `This is the orders table at version ${LAST_VERSION}: ${LIVE.length} live files in the yard, ${fmtInt(TABLE_ROWS)} rows, ${fmtMB(TABLE_BYTES)}. File A, the ghost, was removed by an earlier DELETE. One order, ${KEY.H}, needs a new status.`],
      ["para", "A Parquet file is written once and never edited. Its rows are packed into compressed column chunks, and a footer records where each chunk starts. A writer cannot go into file H and change one value."],
      ["para", "The table can still change, because the table is not the files: it is whatever the ledger says. A change is a new page. Write new files, then seal a page that names them and takes the old ones out. Try to edit file H in place."],
      ["note", "Real name", "`DELETE`, `UPDATE`, and `MERGE` are the row-level statements. On a Delta table each one ends as a commit of `remove` and `add` actions in `_delta_log`. No data file is ever modified."],
    ],
    log: [`● Table at v${LAST_VERSION}: ${LIVE.length} live files`, `● Order ${KEY.H} needs a new status`, "▲ The job tries to edit file H in place", "⦸ A Parquet file is sealed: it cannot be edited", "● The ledger can change: a new page and new files"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", `A DELETE names a condition. The job does not read all ${LIVE.length} files first: each \`add\` in the ledger carries statistics, the smallest and largest value of every column. For \`order_id = ${KEY.H}\`, only file H (orders ${RANGE_H}) can hold the row, so the other ${LIVE.length - 1} are skipped. H is the only **candidate**.`],
      ["para", `The job reads H, finds the one matching row, and writes the other ${fmtInt(H.rows - 1)} rows into a new file. One page then does two things: \`remove\` the original and \`add\` the new file. This is **copy-on-write**: nothing is edited, and a corrected copy replaces the original.`],
      ["para", `Now try "Before ${CUTOFF_DAY} Dec". B, C, and D are the candidates and every row in them matches, so nothing is left to keep and nothing is rewritten: ${OLD.removed.length} \`remove\` actions, ${fmtInt(OLD.rowsChanged)} rows gone. That is the real v4, where all of file A went.`],
      ["note", "Watch for", "The new file's size is an assumption: about the size of the file it replaces. This table's real history has no partial DELETE, so the rewrite is constructed from the real `remove` and `add` actions."],
    ],
    log: ["● DELETE started", "● Statistics: one file can match", "● Read file H: 1 row matches", "● Writing 1 new file (assumed size)", `✓ ${page} sealed: 1 remove, 1 add (constructed)`],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", `\`UPDATE … SET status = 'returned' WHERE order_id = ${KEY.H}\` starts the same way: the statistics narrow ${LIVE.length} files to one candidate, H.`],
      ["para", `H is read, the one row changes, and all ${fmtInt(H.rows)} rows go into a new file, because a Parquet file cannot be edited. The page then removes H and adds the new file. The meter shows the price: about ${UPDATE_COST} written (assumed: the new file is about as big as H) to change one row.`],
      ["para", `The price follows the number of files touched, not the number of rows changed. Try three rows together in one file (the same ${UPDATE_COST}), then three rows apart in three files (${APART_COST}).`],
      ["note", "Real name", `Rows written per row changed is **write amplification**. Here it is ${fmtInt(H.rows)} to 1.`],
    ],
    log: ["● UPDATE started", "● Statistics: one file can match", "● Read file H: 1 row changes", "● Writing 1 new file (assumed size)", `✓ ${page} sealed: 1 remove, 1 add (constructed)`],
  },
  4: {
    kind: "Inspect",
    blocks: [
      ["para", `Open the page this statement would seal. It is constructed, not read from the table: the real history has no UPDATE and no partial DELETE. Its two actions copy real ones. The \`remove\` follows the real v4 \`remove\` of file A, and the \`add\` follows the real \`add\` of file H from v8.`],
      ["para", "Compare the constructed page with the two real ones. A `remove` names a file and its size. An `add` names a file, its size, and its statistics. The new file's name is made up and its size is assumed. Click a line to find its crate in the yard. The Arithmetic tab adds up the cost, and the last tab previews the same change with a deletion vector, which step 7 explains."],
      ["para", "One changed row became two log entries and a whole new file. No byte of file H changed."],
      ["note", "Real name", "`dataChange` is `true` on both actions: the commit changes the table's data. A compaction, which rewrites files without changing any row, writes `false`."],
    ],
    log: ["● Constructed page opened: 3 entries", "● remove: file H", "● add: its replacement (name illustrative)", "✓ One changed row, one whole file written"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", `A MERGE brings a **change set**, rows from a source, and joins it to the target on a key. This change set has ${CHANGES} corrected orders and, optionally, one new order. The condition is \`ON t.order_id = s.order_id\`.`],
      ["para", `The job works in two passes. First it finds the touched files: each key is checked against the file statistics, so ${KEY.F} can only be in F, ${KEY.H} in H, and ${KEY.K} in K. The new order ID is past every file's maximum, so it matches nothing. Then it rewrites the touched files whole, with the changes applied, and writes the unmatched row into a new file (a small one here).`],
      ["para", `One page removes F, H, and K and adds their rewrites, plus the new file when there is one: about ${fmtMB(NARROW.bytes)}, assumed. A row that matches nothing never touches an existing file.`],
      ["note", "Real name", `On Photon, dynamic file pruning can also use the change set's keys at run time. By default it starts only for tables of at least 10 GB, and this one is ${fmtMB(TABLE_BYTES)}: here only the statistics narrow the files.`],
    ],
    log: ["● MERGE started", `● Statistics: ${MERGE_NARROW(true).candidates.length} files can match`, `● Read F, H, K: ${CHANGES} rows change`, `● Writing ${NARROW.written.length} new files (assumed size)`, `✓ ${page} sealed: ${NARROW.removes} remove, ${NARROW.adds} add (constructed)`],
  },
  6: {
    kind: "Break it",
    blocks: [
      ["para", `Now match on something the statistics cannot narrow. Every file holds orders from customers across the whole range: in each of the ${LIVE.length} files, the \`customer_id\` statistics cover at least ${fmtInt(CUSTOMER_RANGE.lo)} to ${fmtInt(CUSTOMER_RANGE.hi)}. A change set of three customers can match in any file.`],
      ["para", `So all ${LIVE.length} files are candidates. If each customer has an order in each file (an assumption: statistics only say it may), every file is touched and rewritten: ${fmtInt(WIDE.rowsWritten)} rows and ${fmtMB(WIDE.bytes)} written to change ${fmtInt(WIDE.rowsChanged)} rows. Switch to \`order_id\` and the same kind of MERGE touches three files.`],
      ["para", "The cheapest repair is a more selective condition: add a filter the statistics can use, such as a date range, to the `ON` clause. The next step is for when you cannot."],
      ["note", "Watch for", "A narrower condition also lowers the chance of a conflict with a concurrent writer (lesson 02.03)."],
    ],
    log: ["● MERGE started: match on customer_id", "● Statistics: no file can be skipped", `▲ Read ${LIVE.length} files: a match in each (assumed)`, `● Writing ${WIDE.written.length} new files (assumed size)`, `✕ ${page} sealed: the whole table rewritten (constructed)`],
  },
  7: {
    kind: "Fix it",
    blocks: [
      ["para", "Deletion vectors stop the repacking. With them on, the original file stays in the table and a small bitmap, the **deletion vector**, marks the rows that no longer count. A DELETE only adds a bitmap. An UPDATE marks the old row and writes the new row into a small new file."],
      ["para", `Turn them on and run the wide MERGE again: ${fmtMB(WIDE.bytes)} becomes about ${fmtSize(WIDE_DV.bytes)}. All ${LIVE.length} files still get a bitmap, and the page still carries ${WIDE_DV.removes} \`remove\` and ${WIDE_DV.adds} \`add\` actions. Only the data bytes shrink.`],
      ["para", "The files still hold the old rows, and readers must now apply every bitmap. The next step is about that bill."],
      ["note", "Real name", "A deletion vector is a compressed bitmap of row positions, kept in a small file beside the data or inline in the log. The `add` action names it in a `deletionVector` field: `storageType`, `pathOrInlineDv`, `offset`, `sizeInBytes`, and `cardinality`. This table was written by delta-rs and has no deletion vectors: every tag here is illustrative."],
    ],
    log: ["● MERGE started", `● Statistics: ${LIVE.length} files can match`, `● Read ${LIVE.length} files: a match in each (assumed)`, `● Marking ${WIDE_DV.tagged.length} files, writing ${SMALL_FILES} small file`, `✓ ${page} sealed: ${WIDE_DV.removes} remove, ${WIDE_DV.adds} add (constructed)`],
  },
  8: {
    kind: "Trade-off",
    blocks: [
      ["para", "The write was cheap, but the rewrite did not vanish. It moved. A read must open each tagged file, load its bitmap, and skip the marked rows, so every tagged file costs the reader a little extra until it is rewritten."],
      ["para", "**OPTIMIZE** and **REORG TABLE … APPLY (PURGE)** do that rewrite. REORG rewrites every file that has a bitmap; OPTIMIZE rewrites the files it compacts and may leave some bitmaps alone. The old files stay in the yard until VACUUM. Watch the reader, press the button, and watch it again."],
      ["para", `Choose how many files carry a tag. With 3, the cleanup rewrites 3 files. With all ${LIVE.length}, it rewrites the whole table: the same ${fmtMB(WIDE.bytes)} as the copy-on-write MERGE, only later and in one batch.`],
      ["note", "Watch for", "Deletion vectors are a Delta Spark and Databricks feature, so the bitmaps here are illustrative. Enabling them upgrades the table protocol (reader version 3, writer version 7): a client without support can no longer read the table. Databricks Runtime 14.3 LTS and above writes them with every optimization, and 12.2 LTS and above reads them."],
    ],
    log: ["● Reader opens the files and applies every bitmap", "● Waiting for the cleanup", "● REORG TABLE … APPLY (PURGE) rewrites the tagged files", `✓ Page ${NEXT_VERSION + 1} sealed: bitmaps gone (constructed)`, "✓ Reader applies no bitmaps"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "Files are immutable, so a row-level change always costs a file. Copy-on-write pays at once: the touched file is rewritten and the original is removed, so the bytes written follow the number of files touched, not the number of rows changed. Statistics keep that number small only when the condition is selective."],
      ["para", "Deletion vectors defer the price: the file stays, a bitmap marks its rows, and a later OPTIMIZE or REORG pays the rewrite in one batch. Either way, write amplification is the price of immutability."],
      ["recap", "Drop each term onto the object it names."],
      ["note", "Note", "Next: the removed files stay in the yard until VACUUM. Lesson 02.05 shows how long, and what time travel needs them for."],
    ],
    log: ["● Recap: one statement, two ways to pay", "✓ Write amplification is the price of immutability · 9 of 9 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["immutable file", "Parquet", "commit", "remove", "add"],
  2: ["DELETE", "data skipping", "copy-on-write", "remove", "add"],
  3: ["UPDATE", "copy-on-write", "write amplification", "remove", "add"],
  4: ["remove", "add", "dataChange", "stats", "numRecords"],
  5: ["MERGE", "touched files", "WHEN MATCHED", "WHEN NOT MATCHED", "dynamic file pruning"],
  6: ["MERGE", "min/max statistics", "data skipping", "write amplification"],
  7: ["deletion vector", "delta.enableDeletionVectors", "deletionVector", "cardinality"],
  8: ["OPTIMIZE", "REORG TABLE … APPLY (PURGE)", "deletion vector", "VACUUM"],
  9: ["write amplification", "copy-on-write", "deletion vector", "remove", "commit"],
};

/** The real names shown as chips in Technical View, per step. */