import type { PanelSpec } from "../kit";
import { PREDICT_FILE, PREDICT_N, REAL, plural, realRead } from "./data";

/*
 * Lesson 11.02 · Data skipping (Depth 2): the teaching-panel copy. The Synapse note and the Bridge card are generated from the learning map, not written here.
 * The wall (100 files, 45 columns) is illustrative. The numbers of step 7 and the 99 / 1 figures of step 6 are captured from a real run: see data.ts.
 */
const R = REAL;
const REAL_RUN = `open-source Delta Lake ${R.delta} on Apache Spark ${R.spark}`;
const DAY = PREDICT_FILE.order_date;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A report asks for one day of orders. The Gold table holds a year of them in 100 files (an illustrative table). Opening every file to find one day is the slow way."],
      ["para", "Each file has a **label** on the wall: the smallest and the largest value of a column. This wall shows two: `order_date` (d) and `customer_id` (c). If the day you want falls outside a file's range, no row in that file can match, so the engine does not open it."],
      ["para", "Watch the filter run. The greyed files were never opened. The counter shows how many were."],
      ["note", "Real name", "This is **data skipping**. The labels are per-file statistics that Delta Lake keeps in the transaction log. The wall is illustrative: 100 made-up files. Step 7 shows real numbers from a real run."],
    ],
    log: ["● A report filters orders by one day", "● The engine compares the filter with each label", `✓ ${100 - PREDICT_N} files skipped, ${PREDICT_N} opened`],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "When Delta writes a file, it records a few numbers about it in the log: the number of records and, for each column, the **minimum**, the **maximum** and the **null count**. They sit in the file's `add` action, next to its path and size. The engine reads them from the log. It does not open the files to find them."],
      ["para", "Not every column gets them. By default the statistics cover the **first 32 columns** of the table. This table has 45. `customer_id` is column 2 and `order_date` is column 3, so both have statistics. `loyalty_tier` is column 40, so its row on the slip is blank. Pick a file to read its slip."],
      ["note", "Real name", "The `add` action's `stats` field holds `numRecords`, `minValues`, `maxValues` and `nullCount`. The table property `delta.dataSkippingNumIndexedCols` sets how many leading columns get them (default 32). It is the same idea as the row-group statistics in a Parquet footer (lesson 02.01), kept one level up: per file, in the log (lesson 02.02)."],
    ],
    log: ["● A file is written", "● Its min, max and null count go into the log", "▲ Column 40 is past the first 32: no statistics"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "Pick a filter. For each file the engine compares the filter with the file's range. If the range cannot hold a match, the file is **pruned**: it greys out and is never opened. This happens before the scan reads any data."],
      ["para", "Try all four. A date filter prunes almost everything, because each file holds a few consecutive days. A customer filter prunes nothing: every file holds customers from the whole range, so any file might hold customer 424,242. Statistics help on a column whose values are grouped into files."],
      ["note", "Watch for", "Pruning is a promise in one direction only. A pruned file certainly has no match. A file that is read might still have none."],
    ],
    log: ["● A filter arrives", "● Each label is compared with it", "● Files that cannot match are pruned", "✓ Only the rest are opened"],
  },
  4: {
    kind: "Predict",
    blocks: [
      ["para", "The files on this wall were written in date order. Before you watch the filter run, decide how many files it opens."],
      [
        "predict",
        "How many of the 100 files does `WHERE order_date = '2026-03-01'` read?",
        ["All 100 files.", "About 10 files, a month's worth.", `${PREDICT_N} ${plural(PREDICT_N, "file")}.`, "None: the labels do not hold dates."],
      ],
      [
        "reveal",
        `Option 3. The files are in date order, so each label covers a few days. Only ${PREDICT_FILE.name} has a range, ${DAY.min} to ${DAY.max}, that holds 2026-03-01. Every other label ends before it or starts after it. The engine compares the filter with 100 labels and opens ${PREDICT_N}.`,
      ],
      ["note", "Watch for", "A label is a range, not a list. A file that spans two months would be read for either month."],
    ],
    log: ["● Filter: order_date = '2026-03-01'", "● 100 labels compared", `⦸ ${100 - PREDICT_N} files pruned`, `✓ ${PREDICT_N} ${plural(PREDICT_N, "file")} read`],
  },
  5: {
    kind: "Break it",
    blocks: [
      ["para", "Now the same orders are shuffled, and each file gets a random slice. Every file holds early dates and late dates, so every label reads about `04-01→03-31`."],
      ["para", "The statistics are still correct. They are just no use. `2026-03-01` sits inside every range, so every file might hold it and all 100 must be opened. Same data, same filter, same statistics: only the layout changed."],
      ["para", "Skipping needs two things: statistics, and a layout that puts similar values in the same files."],
      ["note", "Watch for", `The real run in step 7 shows it: a one-day filter read ${realRead("clustered", "day")} files in a table clustered by date and ${realRead("random", "day")} in a randomly spread one.`],
    ],
    log: ["● Data written in random order", "▲ Every file spans every date", "▲ The filter fits every range", "✕ Skipping collapses: all files read"],
  },
  6: {
    kind: "Break it",
    blocks: [
      ["para", "Statistics cover only some columns. Filter on `loyalty_tier`, column 40, and there is nothing to compare: its label row is blank. No file can be ruled out, so all 100 are read."],
      ["para", "To collect statistics on more columns, set a table property. `delta.dataSkippingStatsColumns` names the columns (Databricks Runtime 13.3 LTS and above) and supersedes `delta.dataSkippingNumIndexedCols`, which sets how many leading columns. Neither rewrites old files: they apply to files written afterwards. On Databricks Runtime 14.3 LTS and above, `ANALYZE TABLE … COMPUTE DELTA STATISTICS` recomputes them."],
      ["para", `Statistics are necessary, not enough. Add column 40 and the label shows a range, but \`loyalty_tier\` runs bronze to platinum in every file, so still nothing is skipped. Statistics must be on the column and the layout must group its values. In the real run, an \`order_ts\` column with no statistics was read in ${realRead("clustered", "ts")} files. With statistics it was read in ${realRead("clustered", "ts", true)}, because timestamps follow \`order_date\`.`],
      ["note", "Real name", "On Unity Catalog managed tables, predictive optimization can also collect statistics for columns beyond the first 32 that queries often filter on. The real run lowered the limit to 3 columns so a 6-column table could show the same case as column 40."],
    ],
    log: ["● Filter: loyalty_tier = 'gold'", "▲ Column 40 has no statistics", "✕ No file can be ruled out: all files read", "● Statistics added: a range appears, but it spans every file"],
  },
  7: {
    kind: "Inspect",
    blocks: [
      ["para", `Open the numbers. They are ${R.label}: ${R.rows.toLocaleString("en-US")} invented orders in about 100 files, once clustered by \`order_date\` and once spread at random. The scan reports how many files it opened and how many bytes they hold. These are real; the 100-file wall is illustrative.`],
      ["para", `Clustered, a one-day filter opened ${realRead("clustered", "day")} files and a one-week filter ${realRead("clustered", "week")}. Random, the same filters opened ${realRead("random", "day")}. A filter on \`order_ts\` opened ${realRead("clustered", "ts")} while it had no statistics, and ${realRead("clustered", "ts", true)} once it did. Pick a case and read its \`add\` action.`],
      ["para", "Azure Databricks shows the same effect in the query profile. The last tab lists what the docs describe; its values are placeholders."],
      ["note", "Note", `Real numbers: ${REAL_RUN}, on a laptop. Databricks adds Photon, deletion vectors and different default file sizes, so exact numbers differ there. The real tables had 99 and 100 files (the writer's choice). The run limited statistics to 3 columns (\`delta.dataSkippingNumIndexedCols = 3\`).`],
    ],
    log: ["● A scan finished: the engine reported its files", `● Clustered, one day: ${realRead("clustered", "day")} files`, `● Random, one day: ${realRead("random", "day")} files`, "✓ Real output, captured on a laptop"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "A file is skipped when its statistics prove that no row can match. That takes two things. **Statistics** on the filtered column: the minimum, maximum and null count per file in the log, the first 32 columns by default. And a **clustered layout**, so each file's range is narrow. Take either away and every file is read."],
      ["recap", "Drop each term onto the object it names."],
      ["note", "Note", "Next: lesson 11.03 compares partitioning, Z-order and liquid clustering, the ways to keep a layout clustered as data arrives."],
    ],
    log: ["● Recap: the wall, label by label", "✓ Statistics and layout · 8 of 8 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["data skipping", "file statistics", "Delta log"],
  2: ["add action", "stats", "minValues", "maxValues", "nullCount", "delta.dataSkippingNumIndexedCols"],
  3: ["data skipping", "file pruning", "predicate", "scan"],
  4: ["data skipping", "min / max", "file pruning"],
  5: ["data layout", "overlapping ranges", "min / max"],
  6: ["delta.dataSkippingStatsColumns", "delta.dataSkippingNumIndexedCols", "ANALYZE TABLE … COMPUTE DELTA STATISTICS"],
  7: ["numFiles", "filesSize", "numOutputRows", "query profile", "COVERAGE_STATS_DELTA"],
  8: ["data skipping", "statistics", "clustered layout", "file pruning"],
};
