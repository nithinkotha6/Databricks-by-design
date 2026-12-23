import type { PanelSpec } from "../kit";
import { BASELINE, CAP, DURATION_RATIO, PROVENANCE, RECORDS_RATIO, ratio, shuffleRead, stageVs, strategy } from "./captured";

/*
 * Lesson 11.04 · Data Skew: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 11.04); the Synapse bridge card is generated from the learning
 * map, not written here. Real numbers come from ../tuning-artifacts via ./captured (open-source Spark local mode on a laptop: ratios, never seconds). The 200-partition
 * dock is MODELLED (tuning-shop `skewSizes` / `applyFix`) and says so on screen. Docs facts used: `spark.sql.shuffle.partitions` 200, `spark.sql.autoBroadcastJoinThreshold`
 * 10 MB, AQE skew join (`spark.sql.adaptive.skewJoin.enabled`, `skewedPartitionFactor` 5.0, `skewedPartitionThresholdInBytes` 256 MB; it handles shuffled joins).
 */

const aqe = strategy("aqe-skew-join");
const salt = strategy("salting");
const inner = strategy("inner-join");
const nullAqe = strategy("filter-null-aqe");
const isolate = strategy("isolate-hot-key");
const bcast = strategy("broadcast");
const saltMore = Math.round((shuffleRead("salting") / shuffleRead("baseline") - 1) * 100);
const mib = (b: number) => `${(b / 1048576).toFixed(1)} MiB`;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "You start a join on `customer_id` and the Spark UI shows a stage at `199/200` tasks. It stays there for minutes, sometimes an hour. A stage only finishes when its **last task** does, so one slow task holds up everything after it."],
      ["para", "Here is why. The join **shuffles** `contoso.bronze.orders` into 200 partitions, one task each (200 is the default `spark.sql.shuffle.partitions`). 199 partitions are small. One holds 40% of the rows, because one key is hot. In the Contoso estate that is usually a NULL or placeholder `customer_id` (illustrative). This uneven split is **data skew**. Pick the hot key and run it again: every number on this scene is illustrative."],
      ["note", "Real name", "The Spark UI shows a stage as `Tasks: Succeeded/Total`. A stage stuck at `199/200` with one long-running task is the classic skew sign. The job is `orders LEFT JOIN customers`, so rows with a NULL key are kept."],
    ],
    log: [],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A join can only match rows that meet in the same place, so a shuffle sends every row with the same key to the same partition. Spark does it with a **hash**: it hashes the join key, divides by the number of partitions and keeps the remainder. Same key, same hash, same partition, same task."],
      ["para", "That is the whole problem. Spark spreads different keys evenly, but it cannot split one key: all its rows go to one task. Pick the hot key and move its share. A few rows with one key are harmless. At 40% of the rows the pallet is a tower. The rows flying in are a sample, and the hash on this scene is a toy one."],
      ["note", "Real name", "`Exchange hashpartitioning(customer_id, 200)` in the plan: a row goes to partition `pmod(hash(customer_id), 200)`. The hash is Murmur3. NULL is a key like any other here: all NULL rows hash to the same partition."],
    ],
    log: [],
  },
  3: {
    kind: "Break it",
    blocks: [
      ["para", "Run the stage. The 199 normal tasks finish in the first moments. The hot task keeps going, and the histogram shows it: a tall pile of short tasks and one lonely bar far to the right. The other slots sit idle while it runs, and you pay for them."],
      ["para", "Now raise the hot key's share. Past about 10% of this shuffle the hot partition no longer fits in a task's memory, so it **spills** to disk and the straggler gets slower still (modelled: 4 GB of execution memory per task; the shuffle is 40 GB, illustrative)."],
      ["note", "Real name", "`Spill (Memory)` and `Spill (Disk)` in the Spark UI's task metrics. The skew number to watch is the **maximum task time divided by the median**."],
    ],
    log: [],
  },
  4: {
    kind: "Inspect",
    blocks: [
      ["para", `Now read a real run. Open the **Spark UI** drawer: the stage's **Summary Metrics** list the minimum, quartiles, median and maximum of each task metric. In a healthy stage the maximum is close to the median. Here the slowest task took **${ratio(DURATION_RATIO)}** the median time and read **${ratio(RECORDS_RATIO)}** the median number of rows, and **${BASELINE.tasksThatSpilled} task out of ${BASELINE.numTasks} spilled**.`],
      ["para", `This was ${PROVENANCE}. The data is invented: ${CAP.rows.toLocaleString("en-US")} orders, ${Math.round(CAP.measuredShare.nullShare * 100)}% with a NULL \`customer_id\` and ${Math.round(CAP.measuredShare.hotShare * 100)}% from customer ${CAP.hotCustomer}, joined to ${CAP.customers.toLocaleString("en-US")} customers. The timings come from a loaded laptop and are not typical: lead with the ratios, not the seconds.`],
      ["note", "Real name", "The Stage page's **Summary Metrics for completed tasks** and its **Tasks** table: `Duration`, `Shuffle Read Size / Records`, `Spill (Memory)`, `Spill (Disk)`. The same numbers are available from the Spark UI REST API."],
    ],
    log: [],
  },
  5: {
    kind: "Fix it",
    blocks: [
      ["para", "The first fix costs one setting. **Adaptive query execution** can split a skewed partition of a shuffled join at run time, so the hot task becomes several smaller ones. Lesson 04.03 shows how AQE decides; here you see what it does to the stage. Switch it off and the tower stays."],
      ["para", `AQE calls a partition skewed when it is larger than 5× the median and larger than 256 MB (the defaults). The captured run lowered the thresholds so a small dataset behaves like a big one: it split the hot partitions, and the rows-per-task ratio fell from ${ratio(RECORDS_RATIO)} to ${ratio(aqe.maxOverMedianRecords)}. Skew handling is a join feature: switch the job to an aggregation and it does not apply. On the loaded laptop the stage was not shorter, so judge the ratio, not the seconds.`],
      ["note", "Real name", "`spark.sql.adaptive.skewJoin.enabled`, `skewedPartitionFactor` (5.0) and `skewedPartitionThresholdInBytes` (256 MB). The join node reads `SortMergeJoin(skew=true)`."],
    ],
    log: [],
  },
  6: {
    kind: "Fix it",
    blocks: [
      ["para", "**Salting** spreads one hot key by hand. Give each row of the big side a **salt** from 0 to N-1, so the hot key becomes N sub-keys that hash to N different tasks. Copy the small side N times, one copy per salt, so every sub-key still finds its match. Then join on the key **and** the salt."],
      ["para", `Pick N and watch the salt splitter fan the hot pallet across N lanes. With too few lanes each piece is still huge: N = 2 is not enough here. The captured run salted every order with \`pmod(hash(order_id), ${CAP.salts})\` and copied the customers ${CAP.salts} times: the rows-per-task ratio fell from ${ratio(RECORDS_RATIO)} to ${ratio(salt.maxOverMedianRecords)}. Step 8 shows what that cost.`],
      ["note", "Real name", "There is no switch for salting: it is code you write. A `salt` column on the big side, the small side replicated N times, and `customer_id, salt` as the join keys."],
    ],
    log: [],
  },
  7: {
    kind: "Fix it",
    blocks: [
      ["para", `**Broadcast** the small side. Spark sends a copy of the customers to every executor and joins where the orders already are, so the big side is **not shuffled** and there is no hot partition. The small side must fit in memory on the driver and every executor: 10 MB is the default \`spark.sql.autoBroadcastJoinThreshold\`, and a \`broadcast()\` hint asks for it. In the captured run the join ran as ${bcast.numTasks} tasks with no shuffle read.`],
      ["para", `Or **split the hot key off**. NULL never equals NULL, so an **inner** join drops NULL keys before the shuffle: the real plan filters them out first, and they never reach a task. Only a **left** join keeps them. Then filter the NULL rows out, join the rest, and add the NULL rows back with NULL customer columns. The same trick works for a placeholder key such as 0 or -1. In the captured run an inner join still had ${ratio(inner.maxOverMedianRecords)} because customer ${CAP.hotCustomer} stayed hot; the NULL split plus AQE reached ${ratio(nullAqe.maxOverMedianRecords)}, and handling the hot customer apart ${ratio(isolate.maxOverMedianRecords)}.`],
      ["note", "Real name", "`broadcast(df)` hint, `spark.sql.autoBroadcastJoinThreshold`, `BroadcastHashJoin` in the plan; `WHERE customer_id IS NOT NULL` for the filter."],
    ],
    log: [],
  },
  8: {
    kind: "Trade-off",
    blocks: [
      ["para", "Salting is not free. A salted join copies the small side N times. A salted **aggregation** needs two steps: aggregate by key and salt, then aggregate again by key. You also write and maintain the extra code, and N is a guess. The scene counts the extra rows and the second stage: change N, the job and the hot key's size."],
      ["para", `A big hot key gains a lot. A small one gains little and still pays the extra work. The captured run shows the cost: salting cut the rows-per-task ratio from ${ratio(RECORDS_RATIO)} to ${ratio(salt.maxOverMedianRecords)}, yet the stage took ${stageVs("salting").toFixed(2)}× as long as the baseline. It had more to shuffle (${mib(shuffleRead("salting"))} read against ${mib(shuffleRead("baseline"))}, ${saltMore}% more) and the customers were copied ${CAP.salts} times. On a laptop with a small dataset salting cost more than it saved. Try the settings (AQE) before the code.`],
      ["note", "Real name", `Salting trades a hot task for more rows and, for aggregations, a second \`groupBy\`. The captured run's salted stage read ${mib(shuffleRead("salting"))} against ${mib(shuffleRead("baseline"))} for the baseline.`],
    ],
    log: [],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "Skew means one key owns too many rows, so one task owns too much data and the stage waits for it. **Diagnose before you fix**: open the stage's Summary Metrics and compare the maximum with the median. A ratio near 1 is healthy. 10× or more, or spill on one task, is skew."],
      ["para", "Then pick the cheapest fix that fits: filter NULL and placeholder keys first, let AQE split the hot partition of a join, broadcast a small side, and salt only when those are not enough."],
      ["recap", "Drop each idea on the part of the dock it describes."],
      ["note", "Note", "This closes the Tuning Shop: small files, data skipping, data layout and data skew."],
    ],
    log: ["● Recap: read the max ÷ median ratio first", "✓ One hot key, one straggler, four ways to fix it · 9 of 9 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["data skew", "Tasks: Succeeded/Total", "spark.sql.shuffle.partitions", "Exchange hashpartitioning"],
  2: ["hashpartitioning", "pmod(hash(key), N)", "shuffle partition", "NULL key"],
  3: ["straggler task", "Spill (Memory)", "Spill (Disk)", "task duration"],
  4: ["Summary Metrics", "Duration", "Shuffle Read Records", "Spill (Disk)"],
  5: ["skewJoin.enabled", "skewedPartitionFactor", "skewedPartitionThresholdInBytes", "SortMergeJoin(skew=true)"],
  6: ["salting", "salt column", "customer_id, salt", "replicated small side"],
  7: ["broadcast()", "autoBroadcastJoinThreshold", "BroadcastHashJoin", "IS NOT NULL"],
  8: ["salting", "second aggregation", "Shuffle Read Size", "N sub-keys"],
  9: ["max ÷ median", "AQE skew join", "salting", "broadcast join"],
};
