import type { PanelSpec } from "../kit";
import { fmtSize, ORDERS_BYTES, ORDERS_FILES, ORDERS_PARTITIONS, THRESHOLD, WORKERS, CORES } from "./model";

/*
 * Lesson 03.05 · Join Strategies: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 03.05).
 * The Synapse bridge card is generated from the learning map, not written here. Facts checked against
 * spark.apache.org (sql-performance-tuning, JoinSelection in SparkStrategies.scala, SQLConf) and the Azure
 * Databricks pages for adaptive query execution (the 30 MB run-time limit) and Photon (hash joins).
 */

const T = fmtSize(THRESHOLD);

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A join pairs each row of one table with the matching row of another. Here each order line carries a `product_id`, and the `products` table says what that product is. To pair them, an order and its product have to be in the same place at the same time."],
      [
        "para",
        `Two lines of goods feed the floor. The big one is **orders**: the real \`contoso.silver.orders\` table, ${ORDERS_FILES} files and ${fmtSize(ORDERS_BYTES)}, read as ${ORDERS_PARTITIONS} partitions on this cluster. The small one is **products**, and its size is illustrative: the real orders table has no product column, so this lesson adds one.`,
      ],
      ["para", `The cluster is the one from lesson 03.01: ${WORKERS} workers with ${CORES} cores each. Spark has two ways to bring matching rows together: **copy the small table to every worker**, or **send both tables through the sorting hub** so equal keys meet. The next three steps run each way. Slide the products size to see how much bigger orders is.`],
      ["note", "Real name", "A join on a key is an **equi-join**. The key is `product_id`, the same column on both sides."],
    ],
    log: [`● Orders line loaded: ${ORDERS_FILES} files`, "● Products line loaded (illustrative)", "✓ Two tables, one key: product_id"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "In a **broadcast hash join** the small table moves and the big one stays put. The driver collects `products`, builds a lookup table from it, and sends a full copy to every worker: the reference sheet. Each task then looks up its own orders in the copy beside it."],
      ["para", `That is why no sorting hub is needed: not one order leaves its worker. The cost is the copy. The small table crosses the network once per worker, which grows with the table and with the cluster. When it plans a join, Spark broadcasts on its own only if the small side is at most \`spark.sql.autoBroadcastJoinThreshold\`, ${T} by default.`],
      ["para", "Slide the sizes. The card shows what Spark would pick and what each strategy sends over the network, modelled from your sizes."],
      ["note", "Real name", "The reference sheet is a **broadcast variable**. In the plan you read `BroadcastExchange` under the small side and `BroadcastHashJoin` above both sides."],
    ],
    log: [],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "When neither side is small, both tables have to move. In a **sort-merge join** Spark shuffles both tables by the join key, so equal keys land in the same partition. Each partition is sorted by key, then the two sorted lists are walked together, pairing rows like a zipper."],
      ["para", "It works at any size: nothing has to fit in memory all at once, and sorted data can spill to disk. That is why Spark uses it for two big tables. The price is two shuffles through the sorting hub (lesson 03.04) and two sorts."],
      ["para", "Watch both lines enter the hub, then compare the card with the broadcast: now the orders cross the network too."],
      ["note", "Real name", "The plan reads `SortMergeJoin` over a `Sort` over an `Exchange hashpartitioning` on each side. The partition count is `spark.sql.shuffle.partitions`, 200 by default."],
    ],
    log: [],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **shuffle hash join** also shuffles both sides by key, but skips the sort. In each partition Spark builds a hash table from the smaller side, then streams the bigger side past it."],
      ["para", "It saves the sorts, but a partition's hash table must fit in memory. Spark plans it only when one side is much smaller than the other and sort-merge is not preferred. By default it prefers sort-merge, so you usually meet a shuffle hash join through the `SHUFFLE_HASH` hint. Photon, the Databricks native engine, runs hash joins in place of sort-merge joins."],
      ["para", "The network cost is the same as sort-merge. What changes is the work inside each partition."],
      ["note", "Watch for", "A hash join needs more memory than sort-merge: the build side's partition has to fit. With `SHUFFLE_HASH(products)` the products table is the build side."],
    ],
    log: [],
  },
  5: {
    kind: "Predict",
    blocks: [
      ["para", "Two joins are queued on the 4-worker cluster. Neither has a hint, so Spark decides from sizes alone. The big side is a 2 TB `orders` table (illustrative). The small sides are an 8 MB table and a 300 GB table."],
      [
        "predict",
        "Which strategy does Spark plan for each join, with default settings?",
        [
          "Broadcast hash join for both: it always copies the smaller side.",
          "Broadcast for the 8 MB table, sort-merge for the 300 GB table.",
          "Sort-merge for both: a 2 TB table is too big to join any other way.",
          "Shuffle hash for the 8 MB table, broadcast for the 300 GB table.",
        ],
      ],
      [
        "reveal",
        `Option 2. 8 MB is under the ${T} threshold, so that join is a BroadcastHashJoin: the 2 TB table never moves and about 40 MB crosses the network (modelled). 300 GB is far over it, so the planner falls back to a SortMergeJoin: both tables shuffle, about 1.7 TB across the network (modelled). A shuffle hash join needs a hint, and the 2 TB side does not rule out a broadcast: only the small side's size counts.`,
      ],
      ["note", "Watch for", "Spark sizes the small side from table statistics. Missing or inaccurate statistics can make a small table look big, so it is shuffled when it could have been broadcast. Adaptive query execution can correct some of these at run time (step 8)."],
    ],
    log: [],
  },
  6: {
    kind: "Break it",
    blocks: [
      ["para", "A broadcast looks free, so it is tempting to force one. A `BROADCAST` hint tells Spark to broadcast a table whatever its size, ignoring the threshold. Try it on a 5 GB table (illustrative)."],
      ["para", "The hint does not shrink the table. The driver must collect all 5 GB, build the lookup table in its own memory, then send a copy to each of the 4 workers, so the table is held on the driver and on every worker. Three real limits can stop it: the driver runs out of memory, the table is over Spark's 8 GB broadcast limit, or the copy takes longer than the 300-second broadcast timeout. Which comes first depends on the cluster. Pick one to watch."],
      ["para", "Switch to the planner's choice and the same join is a sort-merge that finishes. A hint is a bet that the table is small, and it hides the size check."],
      ["note", "Real name", "The messages are `Could not execute broadcast in 300 secs` (`spark.sql.broadcastTimeout`) and `Not enough memory to build and broadcast the table to all worker nodes`. The way out: remove the hint, use a `MERGE` hint, or set `spark.sql.autoBroadcastJoinThreshold` to -1."],
    ],
    log: [],
  },
  7: {
    kind: "Inspect",
    blocks: [
      ["para", "`EXPLAIN` prints the physical plan Spark chose, without running the query. The join node names the strategy: `BroadcastHashJoin` for the small table, `SortMergeJoin` for the big one."],
      ["para", "Read the plan from the bottom up, like a recipe: scans at the bottom, data movement in the middle, the join above them. A broadcast plan has one `BroadcastExchange`, under the small side only. A sort-merge plan has an `Exchange hashpartitioning` and a `Sort` under both sides. Count the Exchanges: each one is a shuffle."],
      ["para", "Open the plan and pick a line: the part of the floor it stands for gets a ring. The plans are illustrative, simplified from real output."],
      ["note", "Real name", "Run `EXPLAIN` in SQL or `df.explain()` in Python. The Spark UI's SQL tab draws the same plan as a diagram; on Photon, the operators Photon runs are drawn in orange."],
    ],
    log: [],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", `The size of the small side picks the strategy. At most ${T} and Spark broadcasts it: the big table never moves. Over that, both sides shuffle, and Spark joins them by sort-merge unless a hint asks for a shuffle hash. A hint overrides size, which is why forcing a broadcast on a big table fails.`],
      ["para", "Plans are made from estimates. **Adaptive query execution (AQE)** can switch a sort-merge join to a broadcast at run time when the real size of a side turns out small. On Databricks that run-time limit is 30 MB by default."],
      ["recap", "Drop each idea onto the part of the floor it describes."],
      ["note", "Note", "Next: Track 04 opens the planning office, where Catalyst makes this choice before any task runs."],
    ],
    log: ["● Recap: two lines, three strategies", "✓ Size picks the strategy · 8 of 8 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["join key", "equi-join", "partition"],
  2: ["BroadcastHashJoin", "BroadcastExchange", "broadcast variable", "autoBroadcastJoinThreshold"],
  3: ["SortMergeJoin", "Exchange", "Sort", "shuffle.partitions"],
  4: ["ShuffledHashJoin", "SHUFFLE_HASH", "build side", "Photon hash join"],
  5: ["autoBroadcastJoinThreshold", "join hints", "statistics"],
  6: ["BROADCAST hint", "broadcastTimeout", "maxBroadcastTableSize", "driver memory"],
  7: ["EXPLAIN", "physical plan", "BroadcastHashJoin", "SortMergeJoin"],
  8: ["AQE", "AdaptiveSparkPlan", "adaptive.autoBroadcastJoinThreshold"],
};
