import { GB, MB, makespan, schedule, utilization, waves } from "../spark-floor";

/*
 * Lesson 03.01 numbers. Every scheduling figure is computed by ../spark-floor/model.ts from the task
 * list, so the scene, the counters, and the panel cannot disagree. Task durations are ILLUSTRATIVE:
 * "1 s per task" (one tick) keeps the rounds easy to count; real tasks vary.
 */

/** The cluster 01.01 shows: 4 workers of 8 cores (a Standard_E8ds_v4 node has 8 vCPUs). */
export const NODE = "Standard_E8ds_v4";
export const E0 = 4;
export const C0 = 8;
export const SLOTS0 = E0 * C0;
/** The map's example stage: 400 tasks on 32 slots = 13 rounds. */
export const TASKS = 400;

export const slotsOf = (executors: number, cores: number) => executors * cores;
export const fmtInt = (n: number) => n.toLocaleString("en-US");
export const unitTasks = (n: number): number[] => new Array<number>(n).fill(1);

/** Rounds for n equal tasks on `slots` slots, and how many tasks the last round holds. */
export function rounds(tasks: number, slots: number) {
  const w = waves(tasks, slots);
  const last = w === 0 ? 0 : tasks - (w - 1) * slots;
  return { waves: w, last, idleLast: w === 0 ? 0 : slots - last };
}

/* ── Step 5 · Predict: double the workers ─────────────────────────────────────────────────── */

export type PredictCfg = { tasks: number; slow: boolean };
/** One slow task (a straggler) of 16 ticks, dealt first. */
export const SLOW_TICKS = 16;
export const BIG_TASKS = 400;
export const EVEN_TASKS = 384;

export function predictRace(cfg: PredictCfg) {
  const ticks = unitTasks(cfg.tasks);
  if (cfg.slow) ticks[0] = SLOW_TICKS;
  const a = SLOTS0;
  const b = SLOTS0 * 2;
  const endA = makespan(ticks, a);
  const endB = makespan(ticks, b);
  return {
    ticks,
    runsA: schedule(ticks, a),
    runsB: schedule(ticks, b),
    slotsA: a,
    slotsB: b,
    endA,
    endB,
    wavesA: waves(cfg.tasks, a),
    wavesB: waves(cfg.tasks, b),
    speedup: endA / endB,
    utilA: utilization(ticks, a),
    utilB: utilization(ticks, b),
  };
}

/* ── Step 6 · Break it: collect() ─────────────────────────────────────────────────────────── */

export type Ask = "collect" | "limit" | "count";
export type Limit = "1gb" | "none";

/** One billion rows in 400 tasks of 2.5 million rows; ~125 bytes a row serialized (illustrative). */
export const COLLECT_TASKS = 400;
export const ROWS_PER_TASK = 2_500_000;
export const BYTES_PER_ROW = 125;
export const TOTAL_ROWS = COLLECT_TASKS * ROWS_PER_TASK;
/** Apache Spark's default for spark.driver.maxResultSize (1g). */
export const LIMIT_BYTES = 1 * GB;
/** Driver memory the results may use before it fails: ILLUSTRATIVE. */
export const HEAP_BYTES = 8 * GB;
export const mib = (bytes: number) => `${(bytes / MB).toFixed(1)} MiB`;

export const ASKS: Record<Ask, { tasks: number; perTask: number; tickMs: number; rows: number }> = {
  collect: { tasks: COLLECT_TASKS, perTask: ROWS_PER_TASK * BYTES_PER_ROW, tickMs: 700, rows: TOTAL_ROWS },
  limit: { tasks: 1, perTask: 1000 * BYTES_PER_ROW, tickMs: 700, rows: 1000 },
  count: { tasks: COLLECT_TASKS, perTask: 16, tickMs: 220, rows: 1 },
};

/** Where the driver gives up, if anywhere: the first result that pushes the total past the limit (or past its memory). */
export interface Failure {
  /** Playhead ms. */
  at: number;
  kind: "limit" | "oom";
  /** Results received when it failed, and their total size. */
  results: number;
  bytes: number;
}

export const COLLECT_T0 = 1000;
export const RESULT_FLIGHT = 450;
/** The driver takes results one by one: slot k's result is `LAG` ms behind slot k - 1's. */
export const LAG = 15;

export interface Arrival {
  /** Task index, its slot, when its result leaves the slot and reaches the booth (playhead ms), and the running total. */
  i: number;
  slot: number;
  leave: number;
  arrive: number;
  bytes: number;
}

export function collectRun(ask: Ask, limit: Limit, slots: number) {
  const a = ASKS[ask];
  const runs = schedule(unitTasks(a.tasks), slots);
  const sent = runs
    .map((r, i) => {
      const leave = COLLECT_T0 + r.endMs * a.tickMs + r.slot * LAG;
      return { i, slot: r.slot, leave, arrive: leave + RESULT_FLIGHT };
    })
    .sort((p, q) => p.arrive - q.arrive);
  const cap = limit === "1gb" ? LIMIT_BYTES : Infinity;
  const arrivals: Arrival[] = [];
  let failure: Failure | null = null;
  let total = 0;
  for (const s of sent) {
    total += a.perTask;
    arrivals.push({ ...s, bytes: total });
    if (total > cap) failure = { at: s.arrive, kind: "limit", results: arrivals.length, bytes: total };
    else if (total > HEAP_BYTES) failure = { at: s.arrive, kind: "oom", results: arrivals.length, bytes: total };
    if (failure) break;
  }
  const finish = arrivals.length ? arrivals[arrivals.length - 1].arrive : COLLECT_T0;
  return { ask, limit, runs, a, arrivals, failure, finish };
}

/** The exception Spark raises when the results pass the limit (message shape from the Databricks knowledge base). */
export const limitError = (f: Failure) =>
  `Total size of serialized results of ${f.results} tasks (${mib(f.bytes)}) is bigger than spark.driver.maxResultSize (${mib(LIMIT_BYTES)})`;

/* ── Step 7 · Recap ───────────────────────────────────────────────────────────────────────── */

export const RECAP_TASKS = 40;
