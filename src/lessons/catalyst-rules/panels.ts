import type { PanelSpec } from "../kit";
import { fmtInt, fmtMB } from "../ledger-room/artifacts";
import { BREAK, COLUMN_CHUNKS, CBO, CUTOFF_TIME, FILE_BYTES, FOLD_NODES_AFTER, FOLD_NODES_BEFORE, LESSON_0201_BYTES, LIVE, SPARK, bytesRead } from "./model";

/*
 * Lesson 04.02 · Catalyst's Rulebook: the teaching-panel copy (Depth 3: what it is, why it exists, how it works, the real artifact, the
 * benefit, the migration relevance). Mirrors docs/learning-map.md (entry 04.02). The Synapse bridge card is generated from the learning
 * map, not written here. Rule names checked against the Apache Spark source (Optimizer.scala, CostBasedJoinReorder.scala,
 * DataSourceStrategy.translateFilter, SQLConf) and the Azure Databricks pages on the cost-based optimizer and data skipping.
 */

const WHOLE = fmtMB(FILE_BYTES);
const PUSHED_ONLY = fmtMB(bytesRead(true, false));
const BOTH = fmtMB(bytesRead(true, true));
const customerId = COLUMN_CHUNKS.find((c) => c.name === "customer_id")!;
const skippedLate = BREAK.order_ts.plain.skipped.length;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Before Spark runs a query it turns your SQL into a **plan tree**: each box is one operation, rows flow up from the scans at the leaves, and the answer comes out at the root. Catalyst, Spark's optimizer, then rewrites that tree with **rules**: small, fixed rewrites that never change the answer, only the work needed to get it."],
      ["para", `The plan on the bench is a real one: the same query, planned by ${SPARK} with ten of Catalyst's rules switched off. It reads all six columns of the orders and filters only after the join. Switch the rules on to see the plan the optimizer builds.`],
      ["para", `The meter applies each plan to the real orders file from lesson 02.01: ${WHOLE} read by the naive plan, ${BOTH} by the optimized one. The plans come from a small local copy of the orders schema; the file sizes are the real file's. The four cards on the rack are the rules the next steps teach.`],
      ["note", "Real name", "The naive plan was made with `spark.sql.optimizer.excludedRules`, a real setting that lists rules for Catalyst to skip. It is for experiments like this one, not for a real workload."],
    ],
    log: ["● Naive plan: ten rules switched off", "● Rules switched on: Catalyst rewrites the tree", `✓ ${WHOLE} read → ${BOTH} read`],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **filter** keeps the rows that pass a test. In the naive plan it sits above the join, so every order is read, joined to its customer, and only then dropped. The rule `PushDownPredicates` moves a filter down the tree, past the join, until it sits right above the scan."],
      ["para", "Then the scan is told about the test: it appears in the scan's **PushedFilters**. A Parquet file records the minimum and maximum of each column per row group, so the reader can skip a row group whose range cannot match. Spark still checks every row it does read, so the answer does not change."],
      ["para", `Apply the rule. The real orders file drops from ${WHOLE} to ${PUSHED_ONLY}: two of its three row groups end before ${CUTOFF_TIME}, so they are skipped. The \`region = West\` test was pushed too, but every row group holds both East and West, so it rules nothing out.`],
      ["note", "Real name", "`PushDownPredicates` combines `CombineFilters`, `PushPredicateThroughNonJoin` and `PushPredicateThroughJoin`. The reader's side is `spark.sql.parquet.filterPushdown`, on by default. Delta keeps the same per-file min and max in its log: step 5 uses them to skip whole files."],
    ],
    log: ["● Filter above the join: every order is joined first", "● PushDownPredicates moves the filter to the scan", `✓ 2 of 3 row groups skipped · ${PUSHED_ONLY} of ${WHOLE}`],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "Parquet stores each column in its own chunk (lesson 02.01), so a column nobody needs can stay on disk. The rule `ColumnPruning` works out which columns the query uses and adds `Project` nodes that keep only those. The scan's **ReadSchema** shrinks to match."],
      ["para", "This query uses four of the six columns: `order_ts` and `region` for the filters, `customer_id` for the join, `price` for the sum. `order_id` and `status` are never read. The tray shows the real size of each column chunk in the row group that is still read."],
      ["para", `Lesson 02.01's query needed three columns and read ${fmtMB(LESSON_0201_BYTES)}. This one also needs the join key, \`customer_id\`, ${fmtMB(customerId.bytes)} of this row group, so the file costs ${BOTH}. The \`isnotnull\` checks that appear come from a different rule, \`InferFiltersFromConstraints\`.`],
      ["note", "Real name", "`ColumnPruning` shows as `Project` nodes in the logical plan and as `ReadSchema` in the scan. A columnar format such as Parquet is what lets the scan leave an unused column's bytes unread."],
    ],
    log: [`● Pushdown applied: ${PUSHED_ONLY} read`, "● ColumnPruning keeps four of six columns", `✓ order_id and status not read · ${BOTH} of ${WHOLE}`],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "Parts of a query don't depend on any row: `60 * 60`, `10 * 5 + 2`, `'We' || 'st'`. `ConstantFolding` works them out once, while planning, and writes the result into the plan. `BooleanSimplification` then tidies what is left, so an always-true `1 = 1` disappears."],
      ["para", "Folding also helps the scan. `price > 10 * 5 + 2` is not a plain column-against-value test, so the scan was not handed it. Once it reads `price > 52.00` it appears in `PushedFilters`, and so does `region = West`: one rule makes another possible."],
      ["para", `The plan gets smaller: the four expressions go from ${FOLD_NODES_BEFORE} nodes to ${FOLD_NODES_AFTER} (counted from the two real plans). No bytes are saved on this data: the price range of every row group includes 52.00, so min and max cannot rule anything out.`],
      ["note", "Real name", "`ConstantFolding` and `BooleanSimplification` are rules in Catalyst's operator-optimization batches. Batches run repeatedly until the plan stops changing, so one rule's output can feed another."],
    ],
    log: ["● Constants left in the plan: 60 * 60, 10 * 5 + 2, 'We' || 'st'", "● ConstantFolding computes them once", `✓ ${FOLD_NODES_BEFORE} expression nodes → ${FOLD_NODES_AFTER} · 2 more tests pushed`],
  },
  5: {
    kind: "Break it",
    blocks: [
      ["para", "Wrap the filter column in a function, `lower(status) = 'shipped'`, and the test is no longer a plain column against a value. The scan is only handed tests on the column itself, so this one never reaches `PushedFilters`. Spark still applies it after the read, so the answer is right; it just can't be used to skip data. An opaque user-defined function (UDF) in the filter behaves the same way."],
      ["para", "Compare the two real plans. With `status = 'shipped'` the scan shows `EqualTo(status,shipped)`. With `lower(status)` it shows only `IsNotNull(status)`. The filter line above the scan is the same in both, which is why this is easy to miss."],
      ["para", `In this data \`status\` cannot skip anything either way: in every file its range runs from delivered to shipped, so no file can be ruled out. Switch the column to \`order_ts\`. Written plainly, its filter lets the scan rule out ${skippedLate} of the ${LIVE.length} live files from their real min and max; inside a function, none. That plan is modelled; the file statistics are real.`],
      ["note", "Real name", "`PushedFilters` lists the tests the scan source accepted. `DataFilters` lists every test on a data column, including the function test, which Spark still applies after reading. The fix is to compare the raw column with a literal: `order_ts >= '2026-12-11'`."],
    ],
    log: ["● Plain filter: handed to the scan", "● Filter in a function: not handed over", "✓ The answer is the same; the skipping is lost"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "Join order matters, because each join's output feeds the next. The **cost-based optimizer** (CBO) estimates how many rows each order produces and keeps the cheapest. Its rule, `CostBasedJoinReorder`, needs at least three tables in the join and a row count for each, and the row counts come from **statistics**."],
      ["para", "On Databricks the CBO is on by default, but it is only as good as its statistics. Collect them with `ANALYZE TABLE … COMPUTE STATISTICS`; predictive optimization runs ANALYZE for Unity Catalog managed tables. With missing or stale statistics the optimizer can keep a slow order."],
      ["para", `**Modelled:** the real engine run could not produce a CBO plan, because it needs \`ANALYZE TABLE\` on a registered table. Orders is the real table (${fmtInt(CBO.orders)} live rows); customers and vip are illustrative. Pick the statistics and watch the rows through the first join.`],
      ["note", "Real name", "`CostBasedJoinReorder` runs only when `spark.sql.cbo.enabled` and `spark.sql.cbo.joinReorder.enabled` are true: open-source Spark defaults both to false, and the Databricks documentation says the CBO is on by default. `ReorderJoin` is a different rule: it only makes sure every join has a condition, and uses no statistics."],
    ],
    log: ["● Joins as written: orders with customers first", "● No usable statistics: the written order stays", `✓ Fresh statistics: vip joins first · ${fmtInt(CBO.fast)} rows through the first join`],
  },
  7: {
    kind: "Inspect",
    blocks: [
      ["para", `\`EXPLAIN\` prints the physical plan, and the scan node is where the rules above show up. This plan was captured from a real run of open-source ${SPARK}; Databricks prints more detail. Open the plan and pick the orders \`FileScan\` line.`],
      ["para", "`PushedFilters` is what the reader was handed; `ReadSchema` is the columns it reads. Switch between the two plans: with the rules off, `PushedFilters` is `[]` and `ReadSchema` has all six columns; with the default rules, five filters are pushed and four columns are read."],
      ["para", "Habit: when a query is slow, open the scan node first. It shows what the optimizer could use, before you touch a cluster or a table."],
      ["note", "Real name", "The scan node of a Parquet or Delta table in open-source Spark reads `FileScan parquet … PartitionFilters, PushedFilters, ReadSchema`. The Spark UI's SQL tab draws the same plan as boxes with metrics."],
    ],
    log: ["● EXPLAIN printed the physical plan: no task ran", "● Orders FileScan: PushedFilters and ReadSchema", "✓ Rules on: 5 filters pushed, 4 of 6 columns read"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Catalyst's rules rewrite the plan, never the answer. Pushdown, pruning and folding work from your query text; join reordering works from statistics."],
      ["para", "To help the optimizer: compare the raw column with a literal, name the columns you need, and keep statistics fresh. Then read the scan node's `PushedFilters` and `ReadSchema` to see what it could use."],
      ["recap", "Drop each idea on the part of the bench it belongs to."],
      ["note", "Note", "Next: adaptive query execution re-plans a running query from real sizes, which corrects some of what estimates get wrong."],
    ],
    log: ["● Recap: four rules, one habit", "✓ Simple predicates, fresh statistics · 8 of 8 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["plan tree", "Catalyst", "excludedRules"],
  2: ["PushDownPredicates", "PushedFilters", "row group statistics"],
  3: ["ColumnPruning", "ReadSchema", "Project"],
  4: ["ConstantFolding", "BooleanSimplification", "PushedFilters"],
  5: ["PushedFilters", "DataFilters", "UDF"],
  6: ["CostBasedJoinReorder", "ANALYZE TABLE", "rowCount"],
  7: ["FileScan", "PushedFilters", "ReadSchema", "EXPLAIN"],
  8: ["PushedFilters", "ReadSchema", "ANALYZE TABLE"],
};
