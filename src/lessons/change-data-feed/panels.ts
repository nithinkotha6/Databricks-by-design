import type { PanelSpec } from "../kit";
import { SILVER_BYTES } from "../change-desk";
import { fmtInt, fmtMB } from "../ledger-room/artifacts";
import { SILVER_ROW_COUNT, rowsOfCommit } from "./model";

/*
 * Lesson 08.04 · Change Data Feed: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 08.04). The Synapse bridge card is generated from
 * the learning map, not written here. Facts checked against "Use change data feed on Azure Databricks" and the `table_changes` function page on
 * learn.microsoft.com/azure/databricks, and the Delta Lake change data feed page on docs.delta.io. Rows, keys and versions are illustrative (the kit's
 * model); the silver size is real; every "bytes read" figure and the VACUUM timeline are modelled, and say so on screen.
 */

const SIZE = `${fmtMB(SILVER_BYTES, 0)} (${fmtInt(SILVER_ROW_COUNT)} rows)`;
const V12 = rowsOfCommit(12).length;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A MERGE changes a few rows of `contoso.silver.orders` each night. The gold aggregator must keep `contoso.gold.revenue` up to date. It can read the whole silver table again, or read only the rows that changed. **Switch Gold reads** and watch what travels to gold."],
      ["para", `Silver here is the real orders table: ${SIZE}. Rescanning costs that every time, however little changed. The change rows cost bytes in proportion to what changed: set the share and read the meter. The change-row sizes are **modelled** (an assumed share of rows, and an update counts as two rows), not measured. When most rows change every night, the saving mostly goes.`],
      ["para", "A Delta table can hand over exactly those changed rows. That feature is the change data feed. Silver feeds Gold, and Gold feeds the Views that Power BI reads: only the first hop changes."],
      ["note", "Real name", "**Change data feed (CDF)** is a Delta Lake feature: the table records row-level changes, and a reader asks for \"what changed since version N\"."],
    ],
    log: ["● A MERGE lands: 2 silver files are rewritten", "● Gold must catch up", "✓ Reading only what changed moves far fewer bytes (modelled)"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Change data feed is **not on by default**. You turn it on for one table with a table property, on `CREATE TABLE` or later with `ALTER TABLE`: `delta.enableChangeDataFeed = true`. Only changes made after that are recorded. Switch it Off and run the MERGE: nothing is posted, and reading the feed fails."],
      ["para", "Newer runtimes add an **automatic** change data feed. The docs describe it as computing changes when the table is read, from row tracking, with no per-table property. They list Databricks Runtime 19 or above and a Unity Catalog table with row tracking as requirements. The docs call the property mode shown here **legacy change data feed** and recommend automatic. Both are read the same way (`table_changes`, `readChangeFeed`). This lesson follows the property mode, because its change files are what step 6 breaks."],
      ["note", "Real name", "`ALTER TABLE contoso.silver.orders SET TBLPROPERTIES (delta.enableChangeDataFeed = true)`. Versions here (the ALTER at v11, the nightly MERGEs v12 to v15) are illustrative. The error shown with the feed Off is captured from a real open-source Delta run that read from a version before the feed was enabled."],
    ],
    log: ["● The ALTER TABLE page is stamped in the ledger", "● The MERGE commits as the next version", "✓ Its change rows are posted to the board"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "With the feed on, every commit that changes rows (MERGE, UPDATE, DELETE) also records **change rows**: the row's own columns plus three more. `_change_type` says what happened: `insert`, `update_preimage`, `update_postimage` or `delete`. `_commit_version` is the table version of the commit. `_commit_timestamp` is when it committed."],
      ["para", `An update is **two rows**: the preimage is the row before, the postimage the row after. Commit v12 here has ${V12} change rows; the board has room for 8. Pick a commit, then a row: its strip lights on the board. These rows are illustrative, on a 10-row model of silver.`],
      ["note", "Real name", "Some commits write their change rows to a `_change_data` folder inside the table. In the captured Delta run the MERGE and the UPDATE each wrote one change file and the insert-only write wrote none; the docs say insert-only commits and full-partition deletes are worked out from the log. Databricks advises reading only through `table_changes` or `readChangeFeed`, never the files."],
    ],
    log: ["● A commit lands and posts its change rows", "● An update posts a before row and an after row", "✓ Each row says what changed, in which version, and when"],
  },
  4: {
    kind: "Inspect",
    blocks: [
      ["para", "`table_changes('contoso.silver.orders', 12)` returns every change row from version 12 to the latest: all of silver's columns, then `_change_type`, `_commit_version` and `_commit_timestamp`. Start and end versions are inclusive. Leave the end off to read to the latest."],
      ["para", "Open the output. The first tab is a **real captured run** of open-source Delta Lake: a small table of its own (version 1 an insert-only write, 2 a MERGE, 3 an UPDATE). The second tab holds this lesson's rows on `contoso.silver.orders`: computed by the lesson's model, with the column shape from the Delta docs. Pick a row there to light its strip. Change the **start version**: earlier commits drop out. A start before the feed was enabled is an error, and so is a version after the latest. The call needs `SELECT` on the table."],
      ["note", "Real name", "`table_changes(table, start [, end])`; versions or timestamps. The same rows come from `spark.read.option(\"readChangeFeed\", \"true\").option(\"startingVersion\", 12)`."],
    ],
    log: [],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "Gold reads the feed as a **stream**: `spark.readStream.option(\"readChangeFeed\", \"true\").option(\"startingVersion\", 12).table(\"contoso.silver.orders\")`. Each micro-batch holds whole commits, so a commit's preimage and postimage arrive together. Gold folds them in: an insert or postimage adds the row, a delete or preimage takes it away. The answer equals a rescan of silver, deletes included."],
      ["para", "Move **Start at** and **Silver is at**. The stream reads only the versions it has not seen, and its checkpoint remembers where it stopped. Without a starting version the first batch is the whole current table as inserts, and only then the changes. The bytes meter is **modelled**."],
      ["note", "Real name", "`readChangeFeed`, `startingVersion`. With neither `maxFilesPerTrigger` nor `maxBytesPerTrigger` set, the docs give 1,000 files per micro-batch as the default limit."],
    ],
    log: ["● The stream starts at the chosen version", "● Copies of the strips ride to the gold aggregator", "✓ Gold equals a rescan of silver, reading only the changes"],
  },
  6: {
    kind: "Break it",
    blocks: [
      ["para", "The feed is **not kept forever**. Change files follow the table's retention (lesson 02.05), and VACUUM deletes them. Changes taken from the log follow the checkpoint retention. Once a version's change data is gone, the feed for it cannot be read. Press **Run VACUUM**, then move **Read from** back to v12."],
      ["para", "Here a VACUUM ran after v15 and removed the change data of v12 and v13 (modelled). A gold job that was down and restarts from v12 fails. The way out is to rebuild gold from silver once, then start the feed from a version that still exists. For a permanent record, copy the feed into a table of its own."],
      ["note", "Real name", "The error on the scene is **captured** from a real open-source Delta run after `VACUUM ... RETAIN 0 HOURS` (safety check off): the `_change_data` file was deleted and the read failed with a file-not-found error. Databricks output has more detail. Which versions are gone in the picture is modelled."],
    ],
    log: [],
  },
  7: {
    kind: "Recap",
    blocks: [
      ["para", "**CDC in**: change records arrive from outside, and a MERGE applies them to the table. **CDF out**: the table then publishes its own changes, so the next reader asks for what changed since a version instead of rescanning."],
      ["para", "What it does not do: it records nothing from before it was enabled. It is not a permanent history: VACUUM and retention remove old change data. It can add storage, since changes may be written to separate files. Per the docs, a read cannot span a column rename, a column drop or a type change on tables with column mapping."],
      ["recap", "Drop each idea on the part of the lot it describes."],
      ["note", "Note", "Next: Track 09 builds pipelines from declarations, and AUTO CDC (lesson 09.04) applies change records for you."],
    ],
    log: ["● Recap: CDC in, CDF out", "✓ A table that publishes its changes, read from a version · 7 of 7 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["change data feed", "table_changes", "readChangeFeed", "contoso.silver.orders"],
  2: ["delta.enableChangeDataFeed", "ALTER TABLE", "SET TBLPROPERTIES", "legacy CDF"],
  3: ["_change_type", "_commit_version", "_commit_timestamp", "_change_data"],
  4: ["table_changes", "startingVersion", "_change_type", "SELECT"],
  5: ["readChangeFeed", "startingVersion", "readStream", "checkpoint"],
  6: ["VACUUM", "retention", "_change_data", "table_changes"],
  7: ["CDC", "MERGE", "change data feed", "table_changes"],
};
