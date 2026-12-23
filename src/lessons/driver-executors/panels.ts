import type { PanelSpec } from "../kit";
import { BIG_TASKS, C0, E0, EVEN_TASKS, NODE, SLOTS0, TASKS, RECAP_TASKS, predictRace, rounds } from "./data";

/*
 * Lesson 03.01 · Driver, Executors & Task Slots (Depth 1: concise, define each term, no internals).
 * Every number comes from ./data.ts, which comes from ../spark-floor/model.ts. The Synapse Bridge card is
 * generated from docs/learning-map.md by the lesson frame, not written here.
 */

const R = predictRace({ tasks: BIG_TASKS, slow: false });
const EVEN = predictRace({ tasks: EVEN_TASKS, slow: false });
const BASE = rounds(TASKS, SLOTS0);
const RECAP_RUNNING = Math.min(RECAP_TASKS, SLOTS0);
const speed = (x: number) => `${x.toFixed(2)}×`;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A Spark job is too big for one machine, so a **cluster** shares it out. One machine is the **driver**: it holds the plan and decides who does what. The others are **workers**, and each runs one **executor**, the process that does the work."],
      ["para", `An executor has several **cores**, and one core does one **task** (one small piece of the job) at a time. Watch the booth hand ${SLOTS0} tasks to ${SLOTS0} cores at once.`],
      ["note", "Real name", "The control booth is the **driver**. A workstation is a **worker node** running one **executor**. A worker bot is one **core**. A work-order tag is one **task**."],
    ],
    log: [`● Cluster up: 1 driver and ${E0} workers of ${C0} cores`, `● The driver has ${SLOTS0} tasks to hand out`, `● ${SLOTS0} tasks dealt to ${SLOTS0} free cores`, `✓ ${SLOTS0} tasks finished`],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Your code asks a question and the driver turns it into work. It does three jobs: it **plans** the query, **schedules** the work as tasks for free cores, and **tracks** every task until the answer is whole. The workers only run the tasks they are handed."],
      ["para", "Where does your notebook run? On serverless compute, and on standard compute with recent runtimes, the notebook is only a **Spark Connect** client: it sends the query to the driver over the network and gets the result back. Other compute may run your code on the driver itself. Either way, the driver plans, schedules, and tracks."],
      ["note", "Real name", "The order terminal is a **notebook** or SQL editor. **Spark Connect** is the protocol a thin client uses to talk to a remote driver. Databricks Connect, which runs Spark code from an IDE, uses it too."],
    ],
    log: ["● Notebook sends the query to the driver", "● Driver plans the query", `● Driver schedules ${SLOTS0} tasks onto free cores`, "● Workers run the tasks and report back", `✓ Driver tracked ${SLOTS0} of ${SLOTS0} tasks and returns the result`],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "A core runs one task at a time, so each core is one **task slot**. A cluster's slots are its workers times the cores on each worker."],
      ["para", "Move the sliders: more workers or more cores means more slots. The driver hands one task to each free slot and keeps the rest waiting in its queue."],
      ["note", "Real name", `Databricks runs one executor per worker node, so **executor** and **worker** mean the same thing here. A task takes one core by default (\`spark.task.cpus\` = 1), so slots = cores. This cluster uses \`${NODE}\` nodes: 8 cores each.`],
    ],
    log: [],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "A stage usually has more tasks than slots. The driver deals tasks to free slots, and a core that finishes takes the next waiting task. Each batch is a **wave** (or round)."],
      ["para", `**Waves = tasks ÷ slots, rounded up.** ${TASKS} ÷ ${SLOTS0} = ${TASKS / SLOTS0}, so ${BASE.waves} rounds. The last round holds only ${BASE.last} tasks, so ${BASE.idleLast} cores sit idle. Change the sliders and the rounds follow.`],
      ["note", "Watch for", "The scene is a time-lapse and every task takes the same time, to keep the rounds countable. In real jobs a core takes the next task the moment it is free, so rounds blur."],
    ],
    log: [],
  },
  5: {
    kind: "Predict",
    blocks: [
      ["para", `The ${BIG_TASKS} tasks from step 4 take about a second each. On ${E0} workers (${R.slotsA} slots) that is ${R.wavesA} rounds. Now you add ${E0} more workers: ${E0 * 2} workers, ${R.slotsB} slots.`],
      [
        "predict",
        "Double the workers: is the job twice as fast?",
        ["Yes: exactly twice as fast.", "Almost: a bit short of twice as fast.", "No: barely any faster.", "No: slower, because there is more to coordinate."],
      ],
      [
        "reveal",
        `Option 2. ${R.slotsB} slots: ${BIG_TASKS} ÷ ${R.slotsB} = ${(BIG_TASKS / R.slotsB).toFixed(2)}, but a stage cannot finish in a fraction of a round, so it still needs ${R.wavesB} whole rounds. ${R.wavesA} rounds become ${R.wavesB}: ${speed(R.speedup)} faster, not 2×. The last round of each run is only part full (${BIG_TASKS - (R.wavesB - 1) * R.slotsB} tasks), and a slot with no task still counts.`,
      ],
      ["note", "Watch for", "A stage ends when its last task ends. Whole rounds and one slow task set the finish time, not the worker count alone."],
    ],
    log: [],
  },
  6: {
    kind: "Break it",
    blocks: [
      ["para", "`collect()` is an **action** that sends every row of a result back to the driver, so your notebook can hold it. The workers still work in parallel, but all of their answers must land in one place: the driver's memory."],
      ["para", "Here you ask for a billion rows from 400 tasks (sizes are illustrative). Each finished task sends its rows to the booth and they pile up. Spark guards the driver with a limit: past it, the job is stopped. With no limit the driver runs out of memory instead, and the driver also holds the state of every notebook attached to the cluster."],
      ["para", "Try the other questions: `count()` and `limit(1000)` keep the work on the workers and bring back almost nothing. Filter, aggregate, or write the result to a table, and fetch only what you will read."],
      ["note", "Real name", "`spark.driver.maxResultSize` caps the total size of the results one action sends to the driver. Apache Spark's default is 1 GB: check the value on your own compute. When it is passed, the job fails with `Total size of serialized results of N tasks (…) is bigger than spark.driver.maxResultSize (…)`."],
    ],
    log: [],
  },
  7: {
    kind: "Recap",
    blocks: [
      ["para", "A cluster is **one driver** and many **executors**. Each executor's **cores** are the **task slots**. The driver deals one task to each free slot, and the rest wait for the next round."],
      ["para", `So the work that runs at once is **parallelism = min(tasks, slots)**. More tasks than slots only means more rounds; more slots than tasks leaves cores idle. Here ${RECAP_TASKS} tasks meet ${SLOTS0} slots: ${RECAP_RUNNING} run and ${RECAP_TASKS - RECAP_RUNNING} wait.`],
      ["recap", "Drop each name onto the part of the cluster it describes."],
      ["note", "Note", "Next: where tasks come from. Lesson 03.02 cuts data into partitions, and each partition becomes one task."],
    ],
    log: ["● Recap: one driver, 4 workers, 32 slots", `● ${RECAP_RUNNING} tasks running, ${RECAP_TASKS - RECAP_RUNNING} waiting`, `✓ Parallelism = min(${RECAP_TASKS}, ${SLOTS0}) = ${RECAP_RUNNING}`],
  },
};

/** Step 5's second body paragraph: it appears after the learner locks in an answer. */
export const STEP5_AFTER = `Try the what-ifs. ${EVEN_TASKS} tasks divide evenly into ${R.slotsB} slots (${EVEN.wavesA} rounds become ${EVEN.wavesB}: exactly ${speed(EVEN.speedup)}). One slow task makes the extra workers pointless.`;

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["driver", "worker node", "executor", "core", "task"],
  2: ["driver", "Spark Connect", "notebook", "job", "task"],
  3: ["executor", "core", "task slot", "spark.task.cpus"],
  4: ["stage", "task", "wave", "task slot"],
  5: ["stage", "task slots", "wave", "straggler"],
  6: ["collect()", "action", "spark.driver.maxResultSize", "OutOfMemoryError"],
  7: ["driver", "executor", "core", "task slot", "task"],
};
