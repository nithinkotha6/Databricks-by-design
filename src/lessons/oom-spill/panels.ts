import type { PanelSpec } from "../kit";
import { EXEC_OOM, GC_RED_SHARE, PROVENANCE, RUN_KEYS, SPILL, gcShare, mib } from "./captured";
import { LAYOUT } from "./model";
import { fmtIB } from "../repair-bay";

/*
 * Lesson 14.03 · Out of Memory and Spill: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 14.03); the Synapse bridge card is generated from the learning map,
 * not written here. Real numbers and texts come from ../repair-artifacts via ./captured (open-source Spark local mode on a laptop: sizes and counts, never seconds). The bench, the
 * driver sizes, the fixes' effects and the slowdown are MODELLED or illustrative and say so on screen. Docs facts used: spark.memory.fraction 0.6 of (heap - 300 MiB),
 * spark.memory.storageFraction 0.5, execution may evict storage down to R but never the reverse (Spark tuning guide); spark.driver.maxResultSize 1g, 0 = unlimited (Spark
 * configuration guide); Spill (Memory) = deserialized in memory, Spill (Disk) = serialized on disk (Spark web UI guide); the Databricks article on the maxResultSize exception.
 */

const A = SPILL.ample;
const S = SPILL.spilling;
const M = SPILL.moreTasks;
const gcMax = Math.max(...RUN_KEYS.map((k) => gcShare(SPILL[k])));
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const n = (v: number) => v.toLocaleString("en-US");

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A Spark job uses memory in two places. **Executors** do the work: each has a memory heap that its tasks share. The **driver** coordinates: it plans the job, collects results and builds broadcast tables. In the factory the executor is a **workbench** and the driver is the **foreman's desk**."],
      ["para", `Slide the number of tasks and run it. Each task carries parts onto the bench and sends a small result to the desk. Not all of the bench is usable: Spark sets 300 MiB aside and keeps 40% of the rest for your own objects and its bookkeeping. The other 60% is the **unified region** (${fmtIB(LAYOUT.unified)} here), which tasks and the cache share. With N tasks running at once, each one may use between 1/2N and 1/N of it. The 8 GiB heap on this scene is illustrative.`],
      ["note", "Real name", "`spark.executor.memory` and `spark.driver.memory` set the heaps, and `spark.memory.fraction` (0.6) sizes the unified region. On Databricks you pick a node type for the driver and for the workers: that is where their memory comes from."],
    ],
    log: [],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Inside the unified region two things compete. **Execution** memory holds working data for shuffles, joins, sorts and aggregations. **Storage** memory holds cached data and broadcast copies. Between them sits a **sliding boundary**: neither side has a fixed size."],
      ["para", "One rule decides who wins. Execution can push cached data out to make room, but only until storage is down to a protected size (half of the region by default). Storage can use free execution room, but it can never push execution out. Slide the cache up, then slide the tasks' demand up, and watch what is evicted first and when the rest spills to the floor."],
      ["note", "Real name", "`spark.memory.fraction` is 0.6 of (heap minus 300 MiB), and `spark.memory.storageFraction` is 0.5 of that region: the part where cached blocks are never evicted. Both are Spark's documented defaults. An evicted cached block is recomputed or read again when it is needed."],
    ],
    log: [],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "When a task wants more working memory than it can get, it does not fail. It **spills**: it writes part of its data to local disk and reads it back later. The job still finishes. On the scene the overflow slides off the bench into a puddle on the floor."],
      ["para", `Pick a run. These are three real runs of the same sort of 4 million invented rows. With ample memory nothing spilled (each task peaked at ${mib(A.taskPeakMax)}). With a small heap and a lowered \`spark.memory.fraction\`, ${S.tasksSpilled} tasks spilled ${mib(S.memorySpilled)} from memory, which took ${mib(S.diskSpilled)} on disk. With the same small heap but ${M.partitions} partitions instead of ${S.partitions}, each task peaked at only ${mib(M.taskPeakMax)} and nothing spilled.`],
      ["para", "Spill costs disk writes and reads, so a spilling task is usually slower. These runs were too short and too noisy on a laptop to time it: read the sizes, not the seconds."],
      ["note", "Real name", "In the Spark UI, **Spill (Memory)** is the size of the spilled data as it was in memory and **Spill (Disk)** is its size on disk, serialized, which is why disk is smaller. The SQL tab's Sort operator shows `peak memory` and `spill size`."],
    ],
    log: [],
  },
  4: {
    kind: "Break it",
    blocks: [
      ["para", "Spill saves a task only when its data can be split up. Some data cannot: one huge row, one giant array, the buffer of a single key. If that one item is bigger than the task's share of the bench, there is nothing to write to disk. The JVM runs out of heap (`OutOfMemoryError`), the task fails and the executor can be lost."],
      ["para", "Pick **One huge item** and run it with 8 tasks: the bench collapses. Slide the tasks per bench down: each task gets more room, and at 3 the item survives. Then pick **Big partition**, a skewed partition: its data can spill, so it is slow but alive. Sizes are illustrative (a 1.4 GiB item or a 3.2 GiB partition on an 8 GiB heap)."],
      ["para", `The real run collected ${n(EXEC_OOM.rows)} invented rows into ONE group (\`collect_list\`) on a ${EXEC_OOM.heapMb} MB heap and died with \`OutOfMemoryError: Java heap space\`. The same rows over ${n(EXEC_OOM.groups)} groups (largest list ${n(EXEC_OOM.spreadLargest)} rows) ran fine. It was local mode, where the driver and the executor are one JVM: the OOM killed the whole process. A Databricks cluster loses one executor instead, and its driver and executor logs and the Spark UI show the details.`],
      ["note", "Real name", "`java.lang.OutOfMemoryError: Java heap space` inside a failed task is an executor-side OOM. `spark.task.maxFailures` is how many times a task may fail before the job is aborted: its default is 4, and this local run used 1."],
    ],
    log: [],
  },
  5: {
    kind: "Break it",
    blocks: [
      ["para", "The driver is one machine, and anything you bring to it must fit there. `collect()` returns every row to the driver. `toPandas()` turns a whole table into one pandas DataFrame. A **broadcast** join first collects the small table on the driver, then sends it to every executor. On the scene the tasks' results pile up on the foreman's desk."],
      ["para", "Pick a scenario and shrink the driver. Sizes are illustrative: 50 million rows at about 100 bytes each, a 4 GB broadcast, and the whole silver orders table. `collect()` is stopped first by `spark.driver.maxResultSize`, a guard that aborts the job before the driver runs out of memory (Apache Spark's default is 1g, the gauge's limit). The other two have no guard: the desk fills up and the driver is lost. A bigger driver rescues a broadcast or a `toPandas()` for now, never a `collect()` that hits the cap."],
      ["para", "The real runs agree. A `collect()` with the cap lowered to 1m failed with the maxResultSize text; `toPandas()` of 6 million rows on a 512 MB driver died with an `OutOfMemoryError`; a broadcast forced onto an 8-million-row table said it had not enough memory. The texts are in the next step. One more trap: a BROADCAST hint on the left side of a LEFT JOIN is ignored (in the captured plan Spark still built the right side)."],
      ["note", "Real name", "`spark.driver.maxResultSize` limits the total size of serialized results of an action such as `collect()`: Spark's default is 1g and 0 means unlimited. The Databricks docs say it also covers `toPandas()` and saving a large file to the driver's local disk, and that a very high value can cause OOM errors."],
    ],
    log: [],
  },
  6: {
    kind: "Inspect",
    blocks: [
      ["para", "Open the drawer. The first tab holds five real error texts. Learn to place an error before you fix it, because the words say which machine failed. `Total size of serialized results ... spark.driver.maxResultSize` is the driver's guard. `Not enough memory to build and broadcast the table` is the driver building a broadcast. `OutOfMemoryError: Java heap space` inside a failed task is an executor."],
      ["para", `The second tab holds the executor metrics of the three spill runs: peak execution memory, spill and GC time. In every run GC time was under ${pct(gcMax)} of task time, and the Spark UI only marks it above ${Math.round(GC_RED_SHARE * 100)}%: these runs were not GC-bound. The little-memory run held ${mib(S.executionPeak)} of execution memory, which is its whole region: that is what a spilling executor looks like.`],
      ["para", `This was ${PROVENANCE}. In local mode the one executor is called \`driver\`.`],
      ["note", "Real name", "Stage page: **Peak Execution Memory**, **Spill (Memory)**, **Spill (Disk)**, **GC Time**. The REST API's peak executor metrics are `OnHeapExecutionMemory`, `JVMHeapMemory` and `TotalGCTime`."],
    ],
    log: [],
  },
  7: {
    kind: "Fix it",
    blocks: [
      ["para", "There is no single fix: match the lever to the cause. Pick a problem and a fix and see what happens. **More partitions** shrink each task: they cure spill, but not one key that holds everything. **Fix the skew** splits the hot key and cures the giant group. **Bigger nodes** give each task more memory: they work, they cost on every run, and they may not be enough. **Keep data off the driver** is the only cure for driver trouble."],
      ["para", "The best fix removes the cause. Most spill and executor OOM come from layout or skew: too few, too big or uneven partitions. Lesson 11.04 (Data Skew) shows how to find and split a hot key, and lesson 04.03 (Adaptive Query Execution) shows how Spark can split skewed partitions and adjust shuffle partitions at run time."],
      ["para", "For the driver: aggregate, filter or limit before you collect, write big results to a table, and read a sample. In the real runs `limit(1000)` and an aggregate that returned 5 rows worked where `collect()` failed, and `toLocalIterator()` read a million rows one partition at a time. The effects of the fixes on the bench are modelled; the captured numbers are marked."],
      ["note", "Real name", "`spark.sql.shuffle.partitions` (default 200) and `repartition(n)` change the partition count. `limit(n)` and `toLocalIterator()` keep the driver small."],
    ],
    log: [],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Two memory failures, two very different costs. **Spill is slow**: the bench overflows onto the floor, the task finishes late, and the Spark UI shows Spill (Memory) and Spill (Disk). **OOM is fatal**: one item bigger than the bench, or too much on the driver, and the task, the executor or the job fails."],
      ["para", "Both usually trace back to layout or skew: too few or uneven partitions, one hot key, a result nobody should pull to the driver. Fix that first and buy bigger machines last."],
      ["recap", "Drop each idea on the part of the bench it describes."],
      ["note", "Note", "Next in the Repair Bay: reading the error signatures that production throws at you (lesson 14.04)."],
    ],
    log: ["● Recap: spill is slow, OOM is fatal", "✓ Both trace back to layout or skew · 8 of 8 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["spark.executor.memory", "spark.driver.memory", "spark.memory.fraction", "unified memory"],
  2: ["execution memory", "storage memory", "spark.memory.storageFraction", "eviction"],
  3: ["Spill (Memory)", "Spill (Disk)", "peak memory", "spill size"],
  4: ["OutOfMemoryError", "Java heap space", "spark.task.maxFailures", "executor heap"],
  5: ["spark.driver.maxResultSize", "collect()", "toPandas()", "broadcast()"],
  6: ["Peak Execution Memory", "GC Time", "OnHeapExecutionMemory", "error signature"],
  7: ["spark.sql.shuffle.partitions", "repartition(n)", "limit(n)", "toLocalIterator()"],
  8: ["Spill (Disk)", "OutOfMemoryError", "spark.driver.maxResultSize", "skew"],
};
