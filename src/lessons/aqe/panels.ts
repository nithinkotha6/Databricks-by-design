import type { PanelSpec } from "../kit";
import { BROADCAST, COALESCE, fmtB, fmtShort, ROWS, SKEW, SPARK } from "./data";

/*
 * Lesson 04.03 · Adaptive Query Execution: the teaching-panel copy (Depth 3: what it is, why it exists, how it works,
 * the real plan, the benefit, the migration relevance). Mirrors docs/learning-map.md (entry 04.03). The Synapse bridge card
 * is generated from the learning map, not written here. Facts checked against spark.apache.org (SQL performance tuning,
 * AdaptiveSparkPlanExec.scala) and the Azure Databricks page "Adaptive query execution". Every number about the three runs
 * is read from the captured engine run (./data.ts); the other sizes of a setting are labelled "modelled".
 */

const ratio = Math.round(SKEW.hotBytes / SKEW.orders.median);
const pieces = SKEW.pieces.length;
const pieceBytes = fmtB(SKEW.pieces[0].dataSize ?? 0);

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Before a query runs, Spark chooses a plan from **estimates**: how big each table is, how many rows a filter keeps, and settings such as the number of shuffle partitions. The plan is fixed before the first row moves, like a morning forecast."],
      [
        "para",
        `Pick a query on the plan board: every card is dashed because it is an estimate. The first plan says the shuffle has **${COALESCE.planned} partitions** because \`spark.sql.shuffle.partitions\` is ${COALESCE.planned}, not because anyone looked at the data. Estimates go wrong when statistics are missing or stale, when the data is skewed, and in the later steps of a long query.`,
      ],
      [
        "para",
        `**Adaptive query execution (AQE)** repairs this while the query runs: it pauses at each shuffle, measures what came out, and re-plans the rest. It is on by default in Apache Spark (since 3.2) and on Databricks. The plans here come from a real local run of open-source Spark ${SPARK} on a small dataset of ${ROWS.toLocaleString("en-US")} rows: the numbers are real, but small.`,
      ],
      ["note", "Real name", "`AdaptiveSparkPlan` is the root of an adaptive plan. `isFinalPlan=false` means the plan can still change while the query runs."],
    ],
    log: [],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      [
        "para",
        `A shuffle splits a query into stages. AQE turns each one into a **query stage**: the stage runs and writes its output, and the rest of the query waits for it. At that boundary the sizes are no longer estimates: the stage gauge reads the real bytes of every shuffle partition (here ${COALESCE.nonEmpty} of ${COALESCE.planned} hold data, ${fmtB(COALESCE.total)} in all).`,
      ],
      [
        "para",
        `With those measurements AQE re-optimizes the part of the plan that has not run yet, then carries on with the next stage. Nothing that already ran is redone. The plan board shows the plan before the pause and after the re-plan. Switch **Adaptive** off to run the same query on the plan it started with: the reduce stage then runs all ${COALESCE.planned} planned tasks.`,
      ],
      ["para", "AQE acts only at these boundaries, so a query with no shuffle gives it nothing to change. On Databricks it applies to batch queries with at least one exchange (a join, aggregate or window) or one subquery."],
      ["note", "Real name", "The stages in an adaptive plan are `ShuffleQueryStage`, `BroadcastQueryStage` and, in this Spark version, `ResultQueryStage` for the last one. The re-planning is done by rules such as `CoalesceShufflePartitions`, `OptimizeSkewedJoin` and `OptimizeShuffleWithLocalRead`."],
    ],
    log: [],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      [
        "para",
        `The plan asked for ${COALESCE.planned} shuffle partitions, but the gauge shows only ${COALESCE.nonEmpty} of them hold any data: **${fmtB(COALESCE.total)}** in total. Running ${COALESCE.planned} reduce tasks for that is mostly overhead, so AQE **coalesces** neighbouring partitions into fewer, larger reads.`,
      ],
      [
        "para",
        `Spark merges neighbouring partitions toward a target size. Two settings shape it: \`advisoryPartitionSizeInBytes\` (64 MB by default) and \`coalescePartitions.minPartitionSize\` (1 MB by default), both in \`spark.sql.adaptive\`. All ${fmtB(COALESCE.total)} here are far below both, so they merge into **${COALESCE.tasks} task** (${COALESCE.planned} → ${COALESCE.tasks}, as the real run did). Pick a smaller target to see the same measured sizes merged less: those two runs are modelled, with a simplified merge rule.`,
      ],
      ["para", "Fewer tasks means less scheduling and task start-up work, and you no longer have to guess the right `spark.sql.shuffle.partitions` for every query: set it high and let AQE merge. On Databricks, setting it to `auto` turns on auto-optimized shuffle, which picks the number from the query plan and the input size."],
      ["note", "Real name", "`AQEShuffleRead coalesced` in the plan (older Spark versions and some Databricks pages call it `CustomShuffleReader`). `CoalescedPartitionSpec(0, 200)` means one task reads shuffle partitions 0 up to 200."],
    ],
    log: [],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      [
        "para",
        `The query joins orders to \`customers\` filtered to one country. The plan began as a **sort-merge join**: both sides shuffle and sort. (This run set \`spark.sql.autoBroadcastJoinThreshold\` to ${fmtShort(BROADCAST.planThreshold)} so the plan could not broadcast.) The gauges now read the truth: the filtered side is only **${fmtB(BROADCAST.customers.total)}**, against ${fmtB(BROADCAST.orders.total)} for orders.`,
      ],
      [
        "para",
        `AQE compares the measured size with its own run-time threshold, \`adaptive.autoBroadcastJoinThreshold\` (${fmtShort(BROADCAST.runThreshold)} in this run). On Databricks that threshold is \`adaptive.autoBroadcastJoinThreshold\` in the \`spark.databricks\` namespace, 30 MB by default. Small enough, so the join becomes a **broadcast hash join**: the small side is copied to every worker, both sorts disappear, and the orders are read where they already are. Pick a threshold below the measured size to watch it keep the sort-merge.`,
      ],
      ["para", "This is not as good as planning the broadcast from the start: both sides had already been shuffled when AQE learned the size. What it saves is the two sorts and the network fetch. A broadcast hint, or fresh statistics, still helps when you know a side is small."],
      ["note", "Real name", "`BroadcastQueryStage` over a `BroadcastExchange`, under a `BroadcastHashJoin`. `AQEShuffleRead local` is the local shuffle reader (`localShuffleReader.enabled` in `spark.sql.adaptive`, on by default)."],
    ],
    log: [],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      [
        "para",
        `In \`orders_skewed\` one customer places 60% of the orders, so one shuffle partition is huge: the gauge reads **${fmtB(SKEW.hotBytes)}** for partition ${SKEW.hot}, against a median of **${fmtB(SKEW.orders.median)}** (about ${ratio}×). One task that big runs long while every other slot waits.`,
      ],
      [
        "para",
        `AQE calls a partition skewed when it is larger than \`skewedPartitionFactor\` (${SKEW.factor}) times the median **and** larger than \`skewedPartitionThresholdInBytes\` (256 MB by default; this run lowered it to ${fmtShort(SKEW.threshold)}). It splits the hot partition by map output into **${pieces} slices of ${pieceBytes}**, and each slice also reads the matching ${fmtB(SKEW.otherSide)} of the other side. The join is marked \`SortMergeJoin(skew=true)\`.`,
      ],
      [
        "para",
        `The largest task drops from ${fmtB(SKEW.hotBytes)} to ${fmtB(SKEW.largestAfter)} and the join runs as ${SKEW.tasksAfter} reads instead of ${SKEW.tasksBefore}. Time is modelled from bytes: the real run was too small to time. This works for shuffle-based joins (sort-merge and shuffle hash), not for broadcast joins.`,
      ],
      ["note", "Real name", "`SortMergeJoin(skew=true)` (older plans print `isSkew=true`) over an `AQEShuffleRead coalesced and skewed`. Each slice is a `PartialReducerPartitionSpec`: one reducer, a range of map outputs."],
    ],
    log: [],
  },
  6: {
    kind: "Inspect",
    blocks: [
      [
        "para",
        `This is the real plan text of the three runs, captured from open-source Apache Spark ${SPARK} on a laptop. Databricks prints more detail, and operator names can differ. Open the plan and pick a line: the part of the floor it stands for gets a ring.`,
      ],
      [
        "para",
        "Before the run, the plan reads `AdaptiveSparkPlan isFinalPlan=false`: the initial plan. When the query finishes, `DataFrame.explain()` prints the final plan (`isFinalPlan=true`) with the initial plan beneath it. To see what AQE did, compare them: a different join node, an `AQEShuffleRead` with `coalesced` or `local`, or `SortMergeJoin(skew=true)`. The third tab lists the partition specs each read reported.",
      ],
      ["para", "A SQL `EXPLAIN` does not run the query, so it can only show the initial plan. The Spark UI's SQL tab shows the current plan and updates while the query runs; in the plan details, `isRuntime=true` marks a measured size."],
      ["note", "Real name", "`isFinalPlan`, `== Final Plan ==`, `== Initial Plan ==`, `AQEShuffleRead`, `ShuffleQueryStage`: all printed by `explain()`."],
    ],
    log: [],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "AQE re-plans at shuffle boundaries, from partition sizes. What happens before the first shuffle, or what sizes cannot show, is out of its reach. Pick a problem: the gauge reads and the manager looks, but nothing it can change fixes it."],
      [
        "para",
        "**Bad file layout:** thousands of tiny files make the scan slow before any shuffle exists to measure; fix the layout (on Delta, `OPTIMIZE`). **Skewed aggregation:** skew handling is a join feature (it splits one side and copies the matching partition of the other), so a hot group in a `GROUP BY` stays in one task. **Slow UDF:** AQE sees bytes, not seconds per row; the sizes are even, so there is nothing to split.",
      ],
      ["para", "AQE does not reorder joins either (collect statistics for that), and it needs at least one exchange. Treat it as a safety net: good file layout, fresh statistics and built-in functions still matter."],
      ["note", "Real name", "`OPTIMIZE` compacts small Delta files. `spark.sql.adaptive.skewJoin.enabled` covers joins only, and AQE has no rule for the cost of a UDF: prefer built-in functions."],
    ],
    log: [],
  },
  8: {
    kind: "Recap",
    blocks: [
      [
        "para",
        `Plans are made from estimates; AQE measures at each shuffle boundary and re-plans the rest. In the real runs it merged ${COALESCE.planned} partitions into ${COALESCE.tasks}, switched a sort-merge join to broadcast on a ${fmtB(BROADCAST.customers.total)} side, and split a ${fmtB(SKEW.hotBytes)} partition ${pieces} ways. It cannot fix file layout, skewed aggregations or slow UDFs.`,
      ],
      ["para", "In Synapse those fixes sit outside the query: statistics, a resource class, DWUs, a distribution key. On Databricks AQE is on by default, so read the final plan as well as the initial one, and keep the basics (file layout, statistics, built-in functions)."],
      ["recap", "Drop each idea onto the part of the floor it describes."],
      ["note", "Note", "Next: lesson 04.04 shows Photon, the vectorized engine that runs the plan's operators."],
    ],
    log: ["● Recap: three fixes, three limits", "✓ Estimates make the plan; measurements correct it · 8 of 8 steps"],
  },
};

/** Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["AdaptiveSparkPlan", "isFinalPlan=false", "spark.sql.shuffle.partitions", "spark.sql.adaptive.enabled"],
  2: ["ShuffleQueryStage", "ResultQueryStage", "MapOutputStatistics", "CoalesceShufflePartitions"],
  3: ["AQEShuffleRead coalesced", "advisoryPartitionSizeInBytes", "coalescePartitions.minPartitionSize", "CoalescedPartitionSpec"],
  4: ["BroadcastHashJoin", "BroadcastQueryStage", "adaptive.autoBroadcastJoinThreshold", "AQEShuffleRead local"],
  5: ["SortMergeJoin(skew=true)", "skewJoin.skewedPartitionFactor", "skewedPartitionThresholdInBytes", "PartialReducerPartitionSpec"],
  6: ["AdaptiveSparkPlan isFinalPlan=true", "== Initial Plan ==", "explain()", "isRuntime=true"],
  7: ["OPTIMIZE", "skewJoin (joins only)", "UDF", "file layout"],
  8: ["AQE", "AdaptiveSparkPlan", "AQEShuffleRead", "spark.databricks.adaptive.autoBroadcastJoinThreshold"],
};
