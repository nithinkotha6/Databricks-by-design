import { COLUMNS, CSV_BYTES, FOOTER, GROUPS, QUERY, ROWS_PER_GROUP, columnBytes, crateBytes, fmtInt, fmtMB } from "../ledger-room/artifacts";
import type { PanelSpec } from "../kit";
import { COL, CSV_MB, CSV_TIMES, FILE_MB, QPLAN, ROWS_TEXT, clockHM, crateOfDay } from "./data";

/*
 * Lesson 02.01 · Parquet: The Sealed Crate — the teaching-panel copy, verbatim from
 * docs/storyboards/02-01-parquet.md. Measured numbers are filled in from the artifacts, so the
 * text and the scene can never disagree. The Synapse note (step 6) and the Bridge card are
 * generated from the learning map, not written here.
 */

const RG = fmtInt(ROWS_PER_GROUP);
const CHUNKS = GROUPS * COLUMNS.length;
const mb0 = (bytes: number) => `${Math.round(bytes / 1e6)} MB`;
const customer = COL.customer_id;
const cutoffText = `${QUERY.cutoff.slice(0, 10)} ${clockHM(QUERY.cutoff)}`;
const latest = (g: number) => clockHM(FOOTER.rowGroups[g].chunks[COL.order_ts].max);

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Every night the orders feed delivers millions of rows. Before a query can read them, a writer packs them into a file, and in a lakehouse that file is almost always **Parquet**."],
      ["para", `Watch one day go in: ${ROWS_TEXT} order lines come off the belt in three batches and end up in one sealed crate of ${FILE_MB}, with a packing slip on its lid. The next seven steps open that crate.`],
      ["note", "Real name", "The crate is a **Parquet file**; the yard is **ADLS**. The table is `contoso.silver.orders`."],
    ],
    log: [
      `● Orders feed connected: ${ROWS_TEXT} rows for 1 Dec`,
      `● Row group 1 packed: ${RG} rows`,
      `● Row group 2 packed: ${RG} rows`,
      `● Row group 3 packed: ${RG} rows`,
      `✓ Crate sealed: ${FILE_MB}`,
      "● Crate stored in the yard",
    ],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A table is a grid, but a disk stores a line of bytes. Something has to decide the order, and the choice decides what a question costs."],
      ["para", "**Row layout** writes each record whole, one after another: good for fetching one order. **Columnar layout** writes all the values of one column, then the next: good for questions about a few columns across millions of rows. To average prices, the row tape visits every record; the column tape reads one strip."],
      ["para", "Try both and watch the cells the reader touches."],
      ["note", "Watch for", "Analytics asks few columns of many rows. That is the workload Parquet is built for."],
    ],
    log: ["● A 4-row sample of the crate on the bench", "● Row layout: record after record", "● Column layout: column after column", "✓ avg(price): 12 cells by row, 4 by column"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", `Open the crate and it is not one pile. A Parquet file is cut into **row groups**: each holds a slice of the rows (here ${RG} of them). Inside each tray, every column gets its own compartment, a **column chunk** holding that column's values for that slice.`],
      ["para", "Two levels, two jobs. A **tray** is the unit of skipping: if a tray cannot contain what you want, leave it shut. A **compartment** is the unit of reading: open only the columns the query names."],
      ["para", "Click a compartment, then switch what a click highlights."],
      ["note", "Real name", `Row group and **column chunk** are the Parquet names. Writers choose the row-group size: this file uses ${RG} rows; Spark's default is 128 MB.`],
    ],
    log: [`● Crate opened: ${ROWS_TEXT} rows`, `● ${GROUPS} row groups of ${RG} rows`, `● ${COLUMNS.length} column chunks in each row group`, `✓ ${CHUNKS} column chunks in all`],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", `The same orders are ${mb0(CSV_BYTES)} as CSV and ${FILE_MB} as this crate. Parquet gets there with three tricks, applied to each column on its own.`],
      ["para", "**Dictionary**: keep each distinct value once and store small numbers instead. **Run-length**: when equal values sit together, store the value once with a count. **Compression (ZSTD)**: squeeze the bytes that remain."],
      [
        "para",
        `They do not help every column. \`region\` has four values, so a dictionary shrinks it from ${mb0(columnBytes("plain", COL.region))} to ${fmtMB(columnBytes("dictionary", COL.region))}. \`order_ts\` is sorted, so its runs are long. \`customer_id\` has millions of distinct values: the dictionary fills up and the writer falls back to plain pages, so only ZSTD helps (${fmtMB(columnBytes("dictionary", customer))} down to ${fmtMB(columnBytes("zstd", customer))}). Pick each column and see.`,
      ],
      ["note", "Watch for", "Sorted or repetitive data compresses best. That is why the order of rows inside a file matters later."],
    ],
    log: [
      `● Plain: ${fmtMB(crateBytes("plain"))}`,
      `● Dictionary and run-length encoding: ${fmtMB(crateBytes("dictionary"))}`,
      `● ZSTD on top: ${fmtMB(crateBytes("zstd"))}`,
      `✓ ${CSV_TIMES} smaller than the CSV (${CSV_MB})`,
    ],
  },
  5: {
    kind: "Inspect",
    blocks: [
      ["para", "The packing slip on the lid is a copy of the file's **footer**: the last few kilobytes of the file. A reader opens the end first (the last 8 bytes hold the footer's length and the magic bytes `PAR1`), reads the footer, and only then decides what to fetch."],
      ["para", "The footer lists the schema and, for every column chunk in every row group, where it is, how it is encoded, and its **min**, **max**, and **null count**. Open it and find the row group that can hold an order placed at 12:00."],
      ["note", "Note", "Footer statistics describe what is in a chunk without reading the chunk. That is the whole trick behind skipping."],
    ],
    log: ["● Reader opens the last 8 bytes", `● Footer length: ${fmtInt(FOOTER.footerBytes)} bytes`, `● Footer read: ${COLUMNS.length} columns, ${GROUPS} row groups`, "✓ Statistics known before any data is read"],
  },
  6: {
    kind: "Predict",
    blocks: [
      ["para", "A query has just arrived. Before you watch it run, decide what it will touch."],
      [
        "predict",
        `Which part of the crate does this query open? SELECT avg(price) … WHERE region = 'West' AND order_ts >= '${cutoffText}'`,
        [
          `The whole crate: ${CHUNKS} compartments.`,
          "Three compartments (price, region, order_ts) in all three row groups.",
          "Three compartments (price, region, order_ts) in the last row group only.",
          "One compartment: price.",
        ],
      ],
      [
        "reveal",
        `Option 3. The footer's \`order_ts\` statistics rule out row groups 1 and 2: their latest orders are ${latest(0)} and ${latest(1)}, before ${clockHM(QUERY.cutoff)}. Row group 3 might hold ${clockHM(QUERY.cutoff)} orders, so the engine opens only the three compartments the query names. \`region\` ranges from East to West in every row group, so its statistics rule nothing out: it is read to filter rows. ${fmtMB(QPLAN.bytes)} read, about a tenth of the file.`,
      ],
      ["note", "Watch for", "Skipping only works when a tray's min and max exclude the filter. Region cannot, because every tray holds every region."],
    ],
    log: [
      "● Query received: average price, West, since 17:00",
      `● Footer read: ${Math.round(FOOTER.footerBytes / 1e3)} KB`,
      "⦸ Row groups 1 and 2 skipped",
      `● Opened ${QUERY.columns.length} compartments in row group 3`,
      `✓ Answer returned · ${fmtMB(QPLAN.bytes)} read of ${FILE_MB}`,
    ],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "A sealed crate cannot be reopened. Parquet files are written once and never edited. To change one price, the writer packs a **new** crate with the correction and sets the old one aside. Adding a new day is cheap by comparison: a fresh crate, nothing rewritten."],
      ["para", `Try both. Fixing one row writes ${ROWS_TEXT} rows; adding a day writes only the new day's rows.`],
      ["note", "Note", "Databricks can soften this for deletes and updates with deletion vectors (lesson 02.04). The crate stays immutable either way. Next lesson: if crates never change, what says which crates are the table?"],
    ],
    log: ["● Writer asked to change 1 row", "● Sealed crate cannot be edited", `● New crate packed: ${ROWS_TEXT} rows`, `✓ Old crate set aside · ${fmtMB(crateOfDay(1))} written for 1 row`],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "One crate, three properties. It is **columnar**: each column in its own compartment, so a query opens only what it names. It is **self-describing**: the footer carries the schema and min/max statistics, so a reader can skip trays without opening them. It is **immutable**: written once, never edited, which makes it safe to read from anywhere and costly to change."],
      ["recap", "Drop each idea onto the part of the crate it describes."],
      ["note", "Note", "Next: a folder of crates is still not a table. Lesson 02.02 opens the ledger that says which crates are."],
    ],
    log: ["● Recap: one crate opened", "✓ Crate sealed again · 8 of 8 steps"],
  },
};

/** Step 6's second body paragraph: it appears after the learner locks in an answer. */
export const STEP6_AFTER = "Two savings stack here: columns the query never names stay shut, and trays the footer rules out are never opened.";

/** The Technical View chips per step: the real names in the scene (the storyboard's "Concepts"). */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Parquet", "row group", "ADLS"],
  2: ["CSV", "row-major", "column-major"],
  3: ["row group", "column chunk", "footer"],
  4: ["dictionary encoding", "RLE", "ZSTD", "dictionary page", "data page"],
  5: ["footer", "FileMetaData", "min/max statistics", "magic bytes"],
  6: ["column pruning", "predicate pushdown", "row-group skipping"],
  7: ["immutable files", "copy-on-write", "rewrite"],
  8: ["Parquet", "row group", "column chunk", "footer"],
};
