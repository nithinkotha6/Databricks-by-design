import type { PanelSpec } from "../kit";
import { BIG, FILES, fmtBytes, fmtCount, realChange, realOptimize, realRead, realRooms, REAL } from "./model";

/*
 * Lesson 11.03 · Data layout & liquid clustering: the teaching-panel copy (Explanation Depth 2). The Synapse note and the Bridge card are generated from the
 * learning map, not written here. Sources: the Azure Databricks docs (liquid clustering, automatic liquid clustering, "When to partition tables", data skipping
 * and Z-ordering) and the captured run behind `../tuning-artifacts` (Delta Lake 4.0.0 on Apache Spark 4.0.1, a laptop, 1,000,000 invented rows, 32 files).
 * Anything about the 1 TB table is modelled.
 */

const ROOM_AVG = fmtBytes(BIG.bytes / BIG.customers);
const rooms = realRooms();
const zDay = realRead("zorder", "dayOne");
const zCust = realRead("zorder", "customerOne");
const lDay = realRead("liquid", "dayOne");
const zOpt = realOptimize("zorder");
const lOpt = realOptimize("liquid");
const change = realChange();
const ratio = Math.round(REAL.dateFilterRatio());
const kb = (b: number) => `${Math.round(b / 1000)} KB`;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A table is a pile of files, and a query is fast when it opens only the files that hold its rows. Which rows sit in which file is the table's **layout**. A good layout stores together what is queried together."],
      ["para", `Here is one table, \`contoso.silver.orders\`, at an illustrative 1 TB (${fmtCount(FILES)} files of 256 MB), laid out three ways: rooms by date, a Z-shaped path, and self-sorting shelving. Fire a query and compare how many files each layout reads. None wins every query.`],
      ["note", "Real name", "The three layouts are **table partitions** (`PARTITIONED BY`), **Z-ORDER** (`OPTIMIZE ... ZORDER BY`) and **liquid clustering** (`CLUSTER BY`). The file counts in this step are modelled; later steps show a real capture."],
    ],
    log: ["● The same table, laid out three ways", "● Query fired", "✓ Files read counted"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "With **table partitioning** you pick a column and the table writes one directory per value, such as `order_date=2026-03-01/`. Each directory is a room with its own files. A filter on that column opens only the matching rooms. The other rooms are never opened."],
      ["para", "That is why a date filter is so cheap here. A filter on any other column cannot use the rooms, so it has to open every one. And the rooms are fixed when the data is written: partitioning by a different column means writing the table again."],
      ["para", "Databricks says not to partition a table under 1 TB, to prefer liquid clustering from 1 TB up to 100 TB, and to keep each partition at 1 GB or more. This illustrative table has 730 days of about 1.4 GB each, so date rooms would pass the last test."],
      ["note", "Real name", "A room is a **table partition**: a directory in storage, not a Spark partition (a slice of a running job). `PARTITIONED BY (order_date)`. The docs add that Hive-style directories are not part of the Delta protocol: do not build on them."],
    ],
    log: ["● Table partitioned by order_date", "● Query fired", "✓ Matching rooms opened"],
  },
  3: {
    kind: "Break it",
    blocks: [
      ["para", `Now partition by \`customer_id\` instead. A million customers means a million rooms, and at 1 TB each would hold about ${ROOM_AVG}. Listing the rooms and opening a file in each costs far more than reading what is inside them.`],
      [
        "para",
        `A real run shows it, scaled down to 10,000 customers and 1,000,000 rows. \`PARTITIONED BY (customer_id)\` made ${fmtCount(rooms.directories)} directories and ${fmtCount(rooms.files)} files of about ${kb(rooms.avgBytes)} each. A date filter had to open all of them: about ${ratio} times the time of the same filter on a date-partitioned copy, on the same laptop (read it as a ratio, not as a duration).`,
      ],
      ["note", "Real name", "The run used open-source Delta Lake 4.0.0 on Apache Spark 4.0.1. Ten thousand customers stand in for the million, so the real run is scaled down. Keep partition columns to few values, and each partition at 1 GB or more (the docs)."],
    ],
    log: ["● Partition column chosen", "▲ One room per value", "✓ Rooms counted"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Z-ORDER** makes no rooms. It sorts the rows of the table's files along a Z-shaped path through two or more columns, so rows with close values in both columns land in the same file. Each file then has narrow min and max ranges, and data skipping can skip the files that cannot match."],
      ["para", `You run it with \`OPTIMIZE ... ZORDER BY (order_date, customer_id)\`. The docs say its effectiveness drops with each extra column. The captured run shows it: a customer lookup read ${zCust.read} of ${zCust.total} files, but a date-only filter read ${zDay.read} of ${zDay.total}. Switch the columns to see one column do better on its own filter and worse on the other.`],
      ["note", "Real name", "`OPTIMIZE table ZORDER BY (cols)`. The columns must have statistics (the first 32 columns by default). The docs suggest Z-ORDER for columns that are often filtered and have many distinct values. The file counts on the 1 TB table are modelled from the captured shares."],
    ],
    log: ["● ZORDER BY applied", "● Query fired", "✓ Matching tiles read"],
  },
  5: {
    kind: "Trade-off",
    blocks: [
      ["para", "Z-ORDER is a job you run, not something the table remembers. New files land in arrival order and lie off the path until the next `OPTIMIZE ... ZORDER BY` runs. The docs call Z-ordering not idempotent but say it aims to be an incremental operation, and that the time it takes is not guaranteed to shrink over repeated runs."],
      [
        "para",
        `The captured run: the first Z-ORDER removed ${zOpt.first.removed} files and added ${zOpt.first.added}. After ${fmtCount(zOpt.appendedRows)} new rows, the next one removed ${zOpt.append.removed} and added ${zOpt.append.added}. In the model, new columns mean sorting the files again. Choose an event, then run OPTIMIZE on both bays.`,
      ],
      ["note", "Note", "Z-ORDER cannot be combined with liquid clustering on one table, and Databricks recommends liquid clustering for all new tables. The rewrite sizes here are modelled."],
    ],
    log: ["● Table laid out", "▲ A change arrives", "✓ OPTIMIZE run"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Liquid clustering** replaces partitioning and Z-ORDER. You declare keys with `CLUSTER BY (order_date, customer_id)` (up to four), and `OPTIMIZE` groups the data into files by those keys. The docs say it is incremental: `OPTIMIZE` only rewrites data as necessary to cluster the data that needs it."],
      [
        "para",
        change
          ? `You can change the keys with \`ALTER TABLE ... CLUSTER BY (...)\`. Later writes and OPTIMIZE runs use the new keys, but existing data is not rewritten. In the real capture the ALTER was a metadata-only commit (${change.alterAdded} files added, ${change.alterRemoved} removed) and a plain OPTIMIZE after it rewrote nothing. \`OPTIMIZE ... FULL\` rewrote the files (${change.fullRemoved} removed, ${change.fullAdded} added), and a customer lookup then read ${change.after.customerOne} of ${change.total} files instead of ${change.before.customerOne}.`
          : "You can change the keys with `ALTER TABLE ... CLUSTER BY (...)`. Later writes and OPTIMIZE runs use the new keys, but existing data is not rewritten. To recluster it, run `OPTIMIZE ... FULL`.",
      ],
      [
        "note",
        "Note",
        `In a separate small capture (${fmtCount(lOpt.appendedRows)} rows appended, then OPTIMIZE) liquid clustering removed ${lOpt.append.removed} files and added ${lOpt.append.added}, about as much as Z-ORDER did. That table has only 32 files, and the docs describe the operation as incremental.`,
      ],
    ],
    log: ["● CLUSTER BY set", "▲ Keys changed: data not rewritten", "✓ OPTIMIZE FULL reclustered"],
  },
  7: {
    kind: "Mechanism",
    blocks: [
      ["para", "With `CLUSTER BY AUTO`, Azure Databricks chooses the clustering keys from the table's query history and changes them as the queries change. It changes keys only when the predicted saving from better data skipping is larger than the cost of reclustering. It may pick none, for example when the table is small or rarely queried."],
      ["para", "It needs a Unity Catalog managed table with predictive optimization turned on, and Databricks Runtime 15.4 LTS or above for Delta tables. The work runs asynchronously, in the background."],
      [
        "note",
        "Real name",
        "`CREATE TABLE ... CLUSTER BY AUTO` or `ALTER TABLE ... CLUSTER BY AUTO`. Databricks only: the open-source engine rejected it with `PARSE_SYNTAX_ERROR` at `AUTO`, so this step is documented, not run here. The keys picked in the scene are modelled from three illustrative query mixes.",
      ],
    ],
    log: ["● CLUSTER BY AUTO on", "● Query mix seen", "✓ Keys follow the queries"],
  },
  8: {
    kind: "Predict",
    blocks: [
      ["para", "Three workloads hit the same table. Before you see the numbers, pick the layout."],
      [
        "predict",
        "contoso.silver.orders (an illustrative 1 TB) serves daily dashboards that filter on one day or week of order_date, customer lookups on one of 1,000,000 customer_id values, and a mix of queries that changes every quarter. Which plan fits?",
        [
          "Partition by order_date for all three.",
          "Partition by customer_id, so lookups are fast.",
          "Liquid clustering for all three: CLUSTER BY (order_date) for dashboards, (customer_id, order_date) for lookups, CLUSTER BY AUTO for the changing mix.",
          "ZORDER BY (order_date, customer_id) for all three, re-run every night.",
        ],
      ],
      [
        "reveal",
        `Option 3. At 1 TB the docs recommend liquid clustering over partitioning, and \`customer_id\` as a partition column makes a million tiny rooms. Dashboards want a date-first key: a two-key layout reads most files for a date-only filter (the capture read ${lDay.read} of ${lDay.total}). Lookups want \`customer_id\` first. The changing mix is what \`CLUSTER BY AUTO\` is for. Z-ORDER also works for lookups, but it is a job you keep running and re-run when the columns change. File counts are modelled.`,
      ],
      ["note", "Watch for", "A key helps only the filters that use it. Add keys for columns that are really filtered, and put the filter you run most first."],
    ],
    log: ["● Three workloads", "● Layouts compared", "✓ Files read counted"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "**Prefer liquid clustering.** Databricks recommends it for all new tables: keys follow the queries, you can change them, and `CLUSTER BY AUTO` can choose them for you."],
      ["para", "**Partition only a huge table, on a column with few values.** The docs: do not partition under 1 TB, prefer liquid clustering up to 100 TB, and keep each partition at 1 GB or more. **Z-ORDER** is the older tool: you run it, and new files wait for the next run."],
      ["recap", "Drop each idea on the object it names."],
    ],
    log: ["● Recap: three layouts", "✓ Every idea placed"],
  },
};

/** The Predict's second paragraph: it appears after the learner locks in an answer. */
export const STEP8_AFTER = "Now see the numbers. Pick a workload and compare how many files each layout reads (modelled).";

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["PARTITIONED BY", "ZORDER BY", "CLUSTER BY", "files read"],
  2: ["table partition", "PARTITIONED BY", "partition pruning", "order_date=2026-03-01/"],
  3: ["PARTITIONED BY (customer_id)", "small files", "high cardinality"],
  4: ["OPTIMIZE ... ZORDER BY", "data skipping", "min/max statistics"],
  5: ["ZORDER BY", "OPTIMIZE", "numRemovedFiles", "numAddedFiles"],
  6: ["CLUSTER BY", "ALTER TABLE ... CLUSTER BY", "OPTIMIZE FULL", "clustering keys"],
  7: ["CLUSTER BY AUTO", "predictive optimization", "Unity Catalog managed table"],
  8: ["liquid clustering", "ZORDER BY", "PARTITIONED BY", "CLUSTER BY AUTO"],
  9: ["table partition", "ZORDER BY", "CLUSTER BY", "CLUSTER BY AUTO", "predictive optimization"],
};
