import type { PanelSpec } from "../kit";
import { FEATURED, fmtBig, GROUPS, M, N, TOTAL_CHIPS, WRITE_BYTES, TOY, BIG, runShuffle } from "./data";
import { fmtSize } from "../spark-floor";

/*
 * Lesson 03.04 · The Shuffle (Depth 2): the teaching-panel copy. The Synapse notes and the Bridge card are generated
 * from the learning map, not written here. Steps 6, 7 and 8 compute their factory log from what the learner set.
 * Every size, count and plan line in the toy run is illustrative (see data.ts for the conventions).
 */
const WRITE = fmtSize(WRITE_BYTES, 0);
const NETWORK = fmtSize(TOY.remoteBytes, 0);
const FIRST = FEATURED[0].key;
const BIG_RUN = runShuffle(BIG, 200, true);
const FIXED_RUN = runShuffle(BIG, 20000, true);

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Four pallets wait at the sorting hub. Each is one **task**'s slice of the orders table: a **partition**. Each chip on a pallet is a batch of one customer's rows (about a million rows, illustrative)."],
      ["para", "Some work needs only the rows in front of it: filtering, picking columns. Other work needs **every row of a key in one place**: a total per customer, a join on a key, a rank within a customer. Pick a customer: their chips sit on all four pallets, so no single pallet can total them."],
      ["para", "To add them up, the rows must travel until the ones that share a key meet. That move is the **shuffle**, and the sorting hub is where it happens. It is the most expensive building on the campus, so the rest of this lesson opens it up."],
      ["note", "Real name", "A transformation that needs rows to meet is **wide** (group by, join, window, distinct). One that does not is **narrow** (filter, select). In a query plan the shuffle is an `Exchange`, and every Exchange ends one stage and starts the next."],
    ],
    log: ["● Four pallets at the hub doors", "● One customer: a chip on every pallet", "▲ No single pallet can total it", "● The rows must meet: a shuffle"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Stage 1 ends with the **map side** of the shuffle. Each task goes through its chips and works out a destination for each one: it hashes the customer's key and takes the remainder, `hash(key) mod N`, where **N** is the number of reduce partitions. Here N = 3; a real job's default is 200."],
      ["para", `The chip then goes into the **bin** for its destination. A bin holds what one task has for one reducer: a **shuffle block**. The bins are written to the worker's **local disk**, not to your table's storage. The same key always hashes to the same destination, so every pallet sends a customer's chips to the same bin number. Pick a customer (try ${FIRST}) and watch.`],
      ["para", `${M} map tasks × ${N} destinations = ${M * N} bins. Everything the map side wrote is the **shuffle write**: ${WRITE} here (each chip is about 16 MB, illustrative).`],
      ["note", "Real name", "Spark's real hash is Murmur3, so real destinations differ from these. A map task keeps all its blocks together in one shuffle file on local disk, with an index that says where each block starts."],
    ],
    log: [`● ${M} map tasks start: ${TOTAL_CHIPS} chips to place`, "● Each key is hashed: hash(key) mod 3", "● Chips land in their bins on local disk", `✓ Shuffle write: ${M * N} bins, ${WRITE}`],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", `Stage 1 is done: the bins sit on the workers' disks, and stage 2 starts with ${N} **reduce tasks**. Reduce task 0 needs bin 0 from every map task, reduce task 1 needs bin 1 from every one, and so on. So every reducer asks every mapper: ${M} × ${N} = ${M * N} fetches, an **M × N web**. That is the **shuffle read**.`],
      ["para", `A reducer's own worker keeps its share local; the rest crosses the network. With 4 workers about 3 of every 4 bytes travel: ${NETWORK} of ${WRITE} here. These are the **network bytes**.`],
      ["para", "The hub is only a picture. In Spark there is no building in the middle: each reducer fetches straight from the other workers' disks. What the picture shows is the cost: every byte is written to disk, sent over the network, and read again."],
      ["note", "Watch for", "The web has M × N blocks, so it grows with both: twice the map tasks or twice the partitions means twice the fetches. Steps 6 and 7 come back to this."],
    ],
    log: [`● Stage 1 done: ${M * N} bins on local disk`, "● Reduce tasks start fetching", "● Every reducer asks every mapper", `✓ Shuffle read: ${WRITE} · network ${NETWORK}`],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "Each reducer now holds its four bins. It **merges** them into one partition. Then it **sorts** the rows by key so equal keys sit side by side. Then it **aggregates**: the four chips of one customer are added up into one."],
      ["para", "All of this needs memory. A node's memory is shared by its 8 task slots, so each task gets a share. If a partition does not fit, Spark writes part of it to local disk and reads it back: a **spill**. A spill makes the task slower; it does not make the query wrong. Set the memory to Short to see one."],
      ["note", "Real name", "In the Spark UI a spill shows as **Spill (memory)** and **Spill (disk)** on the stage page. The final `HashAggregate` in the plan is the aggregate step."],
    ],
    log: ["● Reducers merge their four bins", "● Rows sorted by key", "● Equal keys added up", `✓ Result: ${GROUPS.map((g) => g.length).join(", ")} customers per reducer`],
  },
  5: {
    kind: "Inspect",
    blocks: [
      ["para", "Open the plan. Every `Exchange` is one trip through the hub. `Exchange hashpartitioning(customer_id, 200)` says: send each row to partition `hash(customer_id) mod 200`. The `HashAggregate` below it adds up each task's own rows first (the map side); the one above it adds up what arrives (the reduce side)."],
      ["para", "The Spark UI shows the same trip twice: stage 1's **Shuffle Write** and stage 2's **Shuffle Read**. They are equal, because what the map side writes is what the reduce side reads. Click a line to find its object in the scene."],
      ["note", "Note", "The plan and the numbers in the drawer are illustrative: written for this lesson's toy run (it uses 3 partitions, the plan shows the default 200), not copied from a cluster. A real plan carries more detail, such as scan options."],
    ],
    log: ["● Plan opened: 4 operators", "● Exchange hashpartitioning: the shuffle", `● Stage 1: shuffle write ${WRITE}`, `✓ Stage 2: shuffle read ${WRITE}`],
  },
  6: {
    kind: "Break it",
    blocks: [
      ["para", `\`spark.sql.shuffle.partitions\` is N, the number of reduce partitions. Its default is **200**, whatever the size of the data. Send a 2 TB shuffle through 200 partitions and each one is 2,000 GB ÷ 200 = **${fmtBig(BIG_RUN.perTask)}**.`],
      ["para", `One task merges and sorts its whole partition in memory. A node's memory is shared by its 8 cores, so a task gets about 4 GB (illustrative). ${fmtBig(BIG_RUN.perTask)} does not fit, so every task spills, and ${BIG_RUN.tasks} tasks take ${BIG_RUN.waves} waves on 32 slots. Drag the input size to find where spilling starts.`],
      ["note", "Watch for", "The setting does not grow with your data. A query that ran fine on 100 GB can spill on 2 TB with no change to the code. (Sizes here take 1 TB as 1,000 GB so the sums stay round; smaller sizes use 1 GB = 1,024 MB, as Spark's settings do.)"],
    ],
    log: ["● Stage 1 wrote the shuffle files", "● Reduce tasks queue for 32 slots", "▲ Each partition is bigger than a task's memory", "▲ Every task spills to local disk"],
  },
  7: {
    kind: "Fix it",
    blocks: [
      ["para", `Give each partition less data: raise N. With 20,000 partitions a 2 TB shuffle is about ${fmtBig(FIXED_RUN.perTask)} per partition, which fits. No spill.`],
      ["para", "A high N has a price. The shuffle has M × N blocks (16,000 map tasks × 20,000 partitions = 320 million), and tiny tasks waste time on setup. Adaptive query execution (**AQE**) softens that: once the map side has finished it knows the real sizes, and it **coalesces** small neighbouring partitions up to a target of about 64 MB. It only merges. It cannot shrink an oversized partition, so raise N first and let AQE trim the small ones."],
      ["para", "On Databricks you can also set `spark.sql.shuffle.partitions` to `auto` (**auto-optimized shuffle**) and Spark picks the number from the query plan and the input size. This lesson does not model it."],
      ["note", "Real name", "AQE is on by default on Databricks. Coalescing is `spark.sql.adaptive.coalescePartitions.enabled`, and its target size is `spark.sql.adaptive.advisoryPartitionSizeInBytes` (64 MB)."],
    ],
    log: ["● Same 2 TB shuffle, new N", "● Tasks queue for 32 slots", "✓ Each partition fits in memory", "✓ No spill"],
  },
  8: {
    kind: "Mechanism",
    blocks: [
      ["para", "The cheapest shuffle moves less data, or never happens. A shuffle sends whatever reaches the Exchange, so cut the data down first."],
      [
        "list",
        [
          "**Filter early.** Drop the rows you do not need before the Exchange.",
          "**Pre-aggregate.** Add up each task's own rows first, so one chip per customer travels instead of several. Spark already does this for a plain group by (the lower `HashAggregate` in the plan).",
          "**Broadcast a small side.** To join a big table to a small one, copy the small one to every worker as a reference sheet. The big table then never moves.",
        ],
      ],
      ["para", "Switch each on and watch the shuffle write, the network bytes, and the Exchanges in the plan. The query joins the orders to a small `customers` table (8 MB, illustrative) and totals per customer."],
      ["note", "Note", "Spark often does the first two for you, and it broadcasts a side by itself when it knows the side is under `spark.sql.autoBroadcastJoinThreshold` (10 MB by default). Lesson 03.05 covers join strategies."],
    ],
    log: ["● Query: orders joined to customers, totaled per customer", "● Every chip and the whole customers table go through the hub"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "A shuffle is a round trip through the sorting hub. Map tasks hash each key and write bins to local disk. Reduce tasks fetch their bin from every map task over the network, then merge, sort and aggregate, spilling to disk when memory is short."],
      ["para", "Every `Exchange` in a plan is one of these trips. So count them: each one writes everything to disk, sends most of it over the network, and has M × N blocks. Send fewer rows, skip the Exchange with a broadcast, or choose N to fit the data: those are the levers."],
      ["recap", "Drop each term onto the object it names."],
      ["note", "Note", "Next: join strategies. Lesson 03.05 shows when Spark broadcasts a table and when it sorts both sides through the hub."],
    ],
    log: ["● Recap: the sorting hub, trip by trip", "✓ Count the Exchanges · 9 of 9 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["partition", "wide transformation", "narrow transformation", "shuffle", "Exchange"],
  2: ["shuffle write", "hash partitioning", "shuffle block", "shuffle file", "spark.sql.shuffle.partitions"],
  3: ["shuffle read", "reduce task", "shuffle block", "network bytes"],
  4: ["merge", "sort", "HashAggregate", "Spill (memory)", "Spill (disk)"],
  5: ["EXPLAIN", "Exchange hashpartitioning", "HashAggregate", "Shuffle Read", "Shuffle Write"],
  6: ["spark.sql.shuffle.partitions", "spill", "task", "wave"],
  7: ["AQE", "coalesce partitions", "auto-optimized shuffle", "advisoryPartitionSizeInBytes"],
  8: ["predicate pushdown", "partial aggregation", "broadcast join", "autoBroadcastJoinThreshold"],
  9: ["Exchange", "shuffle block", "shuffle partition", "spill", "broadcast"],
};
