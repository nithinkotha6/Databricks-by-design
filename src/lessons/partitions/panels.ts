import type { PanelSpec } from "../kit";
import { bigPlan, DEFAULT_PLAN, evenPlan, fmtInt, fmtSize, N_FILES, SHUFFLE_PARTITIONS, TOTAL } from "./data";

/*
 * Lesson 03.02 · Partitions: Pallets of Work. The teaching-panel copy (Explanation Depth 2). Numbers come
 * from ./data.ts (the real table and the Spark floor's split model), so the text and the scene cannot
 * disagree. The Synapse note and the Bridge card are generated from the learning map, not written here.
 */

const TABLE = fmtSize(TOTAL);
const PLAN = DEFAULT_PLAN;
const BIG = bigPlan(128, 8);
const FEW = evenPlan(4);

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A Spark job rarely works on all of its data in one piece. It cuts the data into **partitions**: slices that different cores can work on at the same time. On the floor, a partition is a **pallet**."],
      [
        "para",
        `The table \`contoso.silver.orders\` has ${N_FILES} live files, ${TABLE} in all. The cluster is the one from lesson 01.01: 4 workers with 8 cores each, so 32 slots. Hand all the data to one slot and 31 stand idle. Cut it into 32 pallets and every slot works at once. Try 1, 8, and 32 pallets.`,
      ],
      ["note", "Real name", "A pallet is a **Spark partition**. A slot is one **core** of a worker (an executor). The animation is not to scale; the read times come from a simple model and are illustrative."],
    ],
    log: [`● Yard: ${N_FILES} live files · ${TABLE}`, "● Cluster: 4 workers × 8 cores = 32 slots", "● Pallets leave the yard", "✓ Every pallet read"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Before anything runs, Spark plans the read. It cuts each file into byte ranges and packs the ranges into **input partitions**. Each input partition becomes one task."],
      ["para", "The textbook size is 128 MB (`spark.sql.files.maxPartitionBytes`), but that is a ceiling, not a target. Spark also spreads the total bytes over the cores so that every core gets a share. It cuts at the smaller of the two, and never below 4 MB, the cost it assigns to opening a file."],
      [
        "para",
        `This table is small. ${TABLE} over 32 cores is about ${fmtSize(PLAN.split)} per core, so the 128 MB ceiling never applies and Spark cuts ${PLAN.tasks} pallets. Pull the slider below about 15 MB and the ceiling starts to bind. Switch to 64 cores and the pallets get smaller still.`,
      ],
      ["note", "Real name", "Each pallet is an **input partition** (a file split). The cut size is `min(maxPartitionBytes, max(openCostInBytes, totalBytes ÷ cores))`. Sizes here use binary MB (1,048,576 bytes), as Spark's settings do: a 42.8 MB file in the earlier lessons is 40.8 MB here."],
    ],
    log: [`● ${N_FILES} files in the yard · ${TABLE}`, "● Read planned: each file cut into byte ranges", `✓ ${PLAN.tasks} input partitions queued`],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **task** is one stage's work on one partition. Every pallet carries one work order, and a slot takes one order at a time. When a slot finishes, it takes the next order in line."],
      ["para", `Stage 1 is the read: ${PLAN.tasks} pallets, ${PLAN.tasks} tasks, 32 slots. Thirty-two start together. The last one waits for the first free slot, so wave 2 is a single task and 31 slots have nothing to do.`],
      [
        "para",
        `Now switch to stage 2. A shuffle regroups the data and produces a new set of partitions: ${SHUFFLE_PARTITIONS} by default (\`spark.sql.shuffle.partitions\`; Spark can adjust it at run time). Same data, a different number of pallets: partitions belong to a stage, not to the table.`,
      ],
      ["note", "Real name", "Stage = line segment, task = work-order tag. A **wave** is one round of tasks across all slots: waves = tasks ÷ slots, rounded up. Lesson 03.03 covers stages."],
    ],
    log: [`● Stage 1: ${PLAN.tasks} pallets queued, one work order each`, "● 32 tasks start", "● First slot free: the next order is dealt", "✓ Stage complete"],
  },
  4: {
    kind: "Predict",
    blocks: [
      ["para", "A bigger table. Before you watch it run, work out the plan."],
      [
        "predict",
        "A 1 TB table of large Parquet files is read on a cluster with 64 cores, with the default 128 MB partition size. How many tasks does the scan need, and how many waves?",
        ["64 tasks in 1 wave: one task per core.", `${SHUFFLE_PARTITIONS} tasks in 4 waves: Spark's default shuffle partitions.`, `${fmtInt(BIG.tasks)} tasks in ${BIG.waves} waves.`, "1,000 tasks in 16 waves: one task per GB."],
      ],
      [
        "reveal",
        `Option 3. 1 TB is 1,024 GB, or 1,048,576 MB (Spark's sizes are binary), and one partition holds up to 128 MB, so 1,048,576 ÷ 128 = **${fmtInt(BIG.tasks)} partitions**, one task each. Sixty-four cores run 64 at a time: ${fmtInt(BIG.tasks)} ÷ 64 = **${BIG.waves} waves**. Here the 128 MB ceiling decides: 1 TB over 64 cores is 16 GB per core, far above it. This assumes files much larger than 128 MB; the numbers are illustrative.`,
      ],
      ["note", "Watch for", "Task and wave counts come from sizes and slots together. Halve the partition size and both double. Double the cores and the waves halve."],
    ],
    log: ["● Table: 1 TB, in large Parquet files (illustrative)", "● Cluster: 8 workers × 8 cores = 64 slots", "● Read planned", "● Waves running", "✓ Last wave done"],
  },
  5: {
    kind: "Break it",
    blocks: [
      ["para", "Partition count is a dial with two ways to go wrong. **Too few**: slots with no pallet stand idle, and one fat pallet can hold up the whole stage. **Too many**: every task pays a fixed cost to be scheduled, launched, and to open its files, and when the pallets are tiny that cost is most of the time."],
      [
        "para",
        `Drag the slider on the ${TABLE} scan. With ${FEW.tasks} partitions, ${32 - FEW.tasks} of the 32 slots never get a task. With 1,024, there are 32 waves of tiny tasks and the paperwork takes over. Spark's tuning guide suggests 2 to 3 tasks per core: 64 to 96 here. The overhead (100 ms per task) and the scan speed (20 MB per second per core) are illustrative.`,
      ],
      ["note", "Watch for", "Spark copes with tasks as short as about 200 ms, so a few extra pallets are cheap. The harm comes from thousands of tiny ones, or from fewer pallets than slots."],
    ],
    log: ["● Scan planned", "▲ Slots idle: fewer pallets than slots", "▲ Overhead: tiny tasks, paperwork dominates", "✓ Scan complete"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "Sometimes the partition count has to change: a selective filter leaves many small partitions, or you want fewer output files. Two tools do it in different ways."],
      ["para", "**`repartition(n)`** reshuffles every row into n even partitions. Every pallet goes through the sorting hub, so you pay for a shuffle. **`coalesce(n)`** merges neighbouring partitions where they stand: no shuffle, so it is cheap."],
      ["para", "The catch: `coalesce` can only reduce the count (ask for more and nothing happens), and it merges neighbours without looking at their size, so one merged pallet can end up far bigger than another. These eight partition sizes are illustrative."],
      ["note", "Real name", "`repartition(n)` is a full shuffle (an exchange); `coalesce(n)` is a narrow transformation. The sorting hub is the shuffle: lesson 03.04 opens it."],
    ],
    log: ["● 8 partitions after a filter (illustrative sizes)", "● Method chosen", "● Pallets reshaped", "✓ Result: new partition sizes"],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "The word **partition** means two things. A **Spark partition** is a slice of data in a running job: one pallet, one task, gone when the stage ends. A **table partition** is a folder in storage: `PARTITIONED BY (region)` puts each region's files in a room of its own."],
      ["para", "Table partitions decide which files a query reads. Spark partitions decide how the files it does read are split among tasks. Change the layout and the query: the rooms get pruned, but the pallets are still cut fresh from whatever is read."],
      ["para", "Table partitions fix the layout when the table is written, and a column with many values leaves many small folders and files. Databricks advises against partitioning tables under 1 TB, and recommends liquid clustering (`CLUSTER BY`) for new tables."],
      ["note", "Note", "`contoso.silver.orders` has no partition columns. The region rooms here are an illustrative rewrite of the same bytes."],
    ],
    log: ["● Table layout chosen", "● Query planned: files to read", "● Pallets cut from what is read", "✓ Two meanings, two jobs"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Four ideas to carry out of the floor. A table is read as **partitions**. Each partition is one **task** per stage. A **slot** runs one task at a time. And the number of partitions decides whether every slot stays busy. A **table partition** is something else: a folder."],
      ["recap", "Drop each idea on the object it names."],
      ["note", "Note", "Size the pallets so every slot stays busy: a few tasks per core, each long enough that launching it is cheap. Next: lazy plans, jobs, stages, and tasks."],
    ],
    log: ["● Recap: the floor at work", "✓ Every idea placed"],
  },
};

/** The Predict's second paragraph: it appears after the learner locks in an answer. */
export const STEP4_AFTER = "Now try the what-ifs. A smaller partition size means more tasks and more waves. Fewer workers means more waves for the same tasks.";

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["partition", "task", "core", "executor"],
  2: ["input partition", "maxPartitionBytes", "openCostInBytes", "file split"],
  3: ["task", "stage", "wave", "spark.sql.shuffle.partitions"],
  4: ["maxPartitionBytes", "task slots", "waves"],
  5: ["partition count", "scheduling overhead", "idle cores"],
  6: ["repartition", "coalesce", "shuffle", "narrow dependency"],
  7: ["table partition", "PARTITIONED BY", "liquid clustering", "Spark partition"],
  8: ["partition", "task", "slot", "shuffle", "table partition"],
};
