import { BENCH, DRIVER_SCENARIOS, EXECUTOR_SCENARIOS, GB, KB, MB, MEMORY_DEFAULTS, driverOutcome, executorOom, memoryLayout, memoryState, perTaskMemory, spillOf, type DriverScenarioId, type ExecutorScenarioId, type MemoryState, type PerTask } from "../repair-bay";
import { DRIVER_REAL, EXEC_OOM, SPILL, fmtIB, type SpillView } from "./captured";

/*
 * Lesson 14.03 model (PURE). Everything here is MODELLED on the kit's unified-memory arithmetic (../repair-bay estate: memoryLayout, memoryState, perTaskMemory, spillOf,
 * executorOom, driverOutcome) with ILLUSTRATIVE sizes: an 8 GiB executor with 8 task slots, a driver whose memory the learner picks. The REAL spill runs, error texts and metrics
 * live in ./captured. A modelled slowdown is the kit's `spillOf(...).slowdown`; the capture did not show one (laptop timings are noisy), so the lesson says so.
 */

export const LAYOUT = memoryLayout(BENCH.heapBytes);
export const SLOTS = BENCH.cores;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/* ── Step 1 ────────────────────────────────────────────────────────────────────────────── */

/** What one running task holds on the bench (ILLUSTRATIVE). */
export const TASK_HOLD = 512 * MB;

/* ── Step 2: the sliding boundary ──────────────────────────────────────────────────────── */

export const stateOf = (cacheGb: number, taskGb: number): MemoryState => memoryState(LAYOUT, { execution: taskGb * GB, storage: cacheGb * GB });

/* ── Step 3: the three real spill runs on the bench ────────────────────────────────────── */

/** The heap whose default unified region equals the REAL executor's (so the bench is drawn at the captured size). */
export const heapFor = (unified: number): number => MEMORY_DEFAULTS.reservedBytes + unified / MEMORY_DEFAULTS.memoryFraction;

/**
 * What the real run's tasks wanted from execution memory. Ample and more-partitions: the peak the executor held. The little-memory run: the whole region plus what spilled
 * (held + spilled), so the bench's overflow equals the captured Spill (Memory).
 */
export function spillDemand(v: SpillView): { heap: number; execution: number; storage: number } {
  return { heap: heapFor(v.unified), execution: v.key === "spilling" ? v.unified + v.memorySpilled : v.executionPeak, storage: 0 };
}

/* ── Step 4: executor OOM ──────────────────────────────────────────────────────────────── */

/** What each of the other tasks holds next to the hot one (ILLUSTRATIVE). */
const OTHERS_NEED = 0.3 * GB;

export interface ExecRun {
  id: ExecutorScenarioId;
  tasks: number;
  perTask: PerTask;
  need: number;
  unspillable: number;
  /** The task cannot get what it needs and cannot spill: the executor runs out of heap. */
  dies: boolean;
  /** The hot task spills instead. */
  spills: boolean;
  spilledBytes: number;
  slowdown: number;
  demand: { execution: number; storage: number };
  state: MemoryState;
  /** The most tasks per bench for which the oversized item still fits its share. */
  survivableTasks: number;
}

export function execRun(id: ExecutorScenarioId, tasks: number): ExecRun {
  const s = EXECUTOR_SCENARIOS[id];
  const perTask = perTaskMemory(LAYOUT, tasks);
  const dies = executorOom(s.unspillableBytes, perTask.max);
  const sp = spillOf(s.needBytes, perTask.max);
  const spills = !dies && sp.spilled;
  const total = s.needBytes + (tasks - 1) * OTHERS_NEED;
  const execution = spills ? Math.max(total, LAYOUT.unified + sp.spilledBytes) : total;
  const demand = { execution, storage: 0 };
  return {
    id,
    tasks,
    perTask,
    need: s.needBytes,
    unspillable: s.unspillableBytes,
    dies,
    spills,
    spilledBytes: spills ? sp.spilledBytes : 0,
    slowdown: spills ? sp.slowdown : 1,
    demand,
    state: memoryState(LAYOUT, demand),
    survivableTasks: s.unspillableBytes > 0 ? Math.max(1, Math.floor(LAYOUT.unified / s.unspillableBytes)) : SLOTS,
  };
}

/* ── Step 5: driver OOM ────────────────────────────────────────────────────────────────── */

export const DRIVER_GB = [2, 4, 8, 16, 32] as const;
export const RESULTS = 8;
/** What the driver holds after the fix (ILLUSTRATIVE): five aggregate rows; no broadcast table (the join runs where the data is); a 100,000-row sample. */
const FIX_BYTES: Record<DriverScenarioId, number> = { collect: 1 * KB, broadcast: 0, "to-pandas": 10 * MB };

export interface DriverRun {
  id: DriverScenarioId;
  heapGb: number;
  fixed: boolean;
  ok: boolean;
  where: "ok" | "maxResultSize" | "heap";
  need: number;
  /** The limit that stops it: the result-size cap for collect, the driver's usable heap for the others. */
  limit: number;
  usable: number;
  /** Bytes on the desk after each of the 8 task results arrive (stops at the limit when it fails). */
  cum: number[];
  /** Paper piles on the desk after each result (0–24). */
  papersAt: number[];
  /** The result at which it fails (0-based), or -1. */
  failAt: number;
  gaugeLabel: string;
  gaugeLimit: number;
}

export function driverRun(id: DriverScenarioId, heapGb: number, fixed: boolean): DriverRun {
  const heap = heapGb * GB;
  const usable = memoryLayout(heap).usable;
  const base = driverOutcome(id, heap);
  const need = fixed ? FIX_BYTES[id] : base.needBytes;
  const ok = fixed || base.ok;
  const limit = fixed ? usable : base.limitBytes;
  const cum = Array.from({ length: RESULTS }, (_, i) => Math.min((need * (i + 1)) / RESULTS, ok ? need : limit));
  const failAt = ok ? -1 : cum.findIndex((_, i) => (need * (i + 1)) / RESULTS > limit);
  const papersAt = cum.map((c) => (c <= 0 ? 0 : clamp(Math.round((24 * c) / usable), 1, 24)));
  const capped = !fixed && id === "collect";
  return { id, heapGb, fixed, ok, where: ok ? "ok" : base.where, need, limit, usable, cum, papersAt, failAt, gaugeLabel: capped ? "spark.driver.maxResultSize" : "driver heap", gaugeLimit: capped ? limit : usable };
}

/** The illustrative sizes of the three scenarios, for captions. */
export const SCENARIO_SIZE: Record<DriverScenarioId, string> = {
  collect: `${(DRIVER_SCENARIOS.collect.rows ?? 0) / 1e6} million rows, about 100 bytes each`,
  broadcast: "a 4 GB table",
  "to-pandas": "the whole silver orders table",
};

/* ── Step 7: match the fix to the cause ────────────────────────────────────────────────── */

export type Problem = "spill" | "oom" | "driver";
export type Fix = "partitions" | "skew" | "node" | "driver";
export type Verdict = "fixed" | "not-enough" | "no-help";

export const PROBLEMS: readonly Problem[] = ["spill", "oom", "driver"];
export const FIXES: readonly Fix[] = ["partitions", "skew", "node", "driver"];

export interface Scene7 {
  heap: number;
  demand: { execution: number; storage: number };
  /** The bench collapsed (executor OOM). */
  crashed: boolean;
  /** The job failed on the driver (the desk's beacon). */
  failed: boolean;
  papers: number;
  spilledBytes: number;
}

export interface FixResult {
  problem: Problem;
  fix: Fix;
  verdict: Verdict;
  before: Scene7;
  after: Scene7;
  why: string;
  /** A captured number that backs the verdict, when there is one. */
  evidence: string | null;
}

const HEAP_8 = BENCH.heapBytes;
const SPILL_NEED = 1 * GB;
const OOM_ITEM = EXECUTOR_SCENARIOS["oversized-record"].unspillableBytes;
const oomMinHeapGb = (OOM_ITEM * SLOTS) / MEMORY_DEFAULTS.memoryFraction / GB + MEMORY_DEFAULTS.reservedBytes / GB;

function benchScene(heap: number, execution: number, extra: Partial<Scene7> = {}): Scene7 {
  const m = memoryState(memoryLayout(heap), { execution, storage: 0 });
  return { heap, demand: { execution, storage: 0 }, crashed: false, failed: false, papers: 2, spilledBytes: m.spilled, ...extra };
}

const collect4 = driverRun("collect", 4, false);
const driverBefore: Scene7 = { heap: HEAP_8, demand: { execution: 1 * GB, storage: 0 }, crashed: false, failed: true, papers: collect4.papersAt[collect4.failAt] ?? 6, spilledBytes: 0 };

export function fixResult(problem: Problem, fix: Fix): FixResult {
  const cap = (verdict: Verdict, before: Scene7, after: Scene7, why: string, evidence: string | null = null): FixResult => ({ problem, fix, verdict, before, after, why, evidence });
  if (problem === "spill") {
    const before = benchScene(HEAP_8, SLOTS * SPILL_NEED);
    const evidence = `Captured: 2 shuffle partitions spilled ${fmtIB(SPILL.spilling.memorySpilled)}; 32 partitions spilled ${fmtIB(SPILL.moreTasks.memorySpilled)}.`;
    if (fix === "partitions") return cap("fixed", before, benchScene(HEAP_8, (SLOTS * SPILL_NEED) / 8), "Eight times more partitions: each task needs an eighth of the memory, so everything fits on the bench.", evidence);
    if (fix === "node") return cap("fixed", before, benchScene(HEAP_8 * 2, SLOTS * SPILL_NEED), "Twice the memory per node: it fits. It works, and you pay for the bigger node on every run.");
    if (fix === "skew") return cap("no-help", before, before, "The partitions are already even: there is no hot key to split. Check the task summary before you try this.");
    return cap("no-help", before, before, "This is an executor problem. The driver is not involved.");
  }
  if (problem === "oom") {
    const before = benchScene(HEAP_8, OOM_ITEM + (SLOTS - 1) * OTHERS_NEED, { crashed: true });
    const spreadEvidence = `Captured: all ${EXEC_OOM.rows.toLocaleString("en-US")} rows in one group died with OutOfMemoryError; spread over ${EXEC_OOM.groups.toLocaleString("en-US")} groups (largest list ${EXEC_OOM.spreadLargest.toLocaleString("en-US")} rows) it ran.`;
    if (fix === "skew") return cap("fixed", before, benchScene(HEAP_8, SLOTS * OTHERS_NEED), "Do not build one giant value: group on a finer key, or fix the skew. Now every task holds a small piece.", spreadEvidence);
    if (fix === "node") {
      const heap = HEAP_8 * 2;
      const dies = executorOom(OOM_ITEM, perTaskMemory(memoryLayout(heap), SLOTS).max);
      return cap(dies ? "not-enough" : "fixed", before, benchScene(heap, OOM_ITEM + (SLOTS - 1) * OTHERS_NEED, { crashed: dies }), dies ? `Twice the memory is not enough here: with ${SLOTS} tasks sharing the bench the item needs a heap of about ${Math.ceil(oomMinHeapGb)} GiB.` : "Twice the memory per node is enough: the item fits its share.");
    }
    if (fix === "partitions") return cap("no-help", before, before, "More partitions cannot split one key: the whole group still lands in one task.", spreadEvidence);
    return cap("no-help", before, before, "This is an executor problem. Keeping data off the driver does not help.");
  }
  const before = driverBefore;
  const evidence = `Captured: collect() failed; limit(1000) and an aggregate that returned ${DRIVER_REAL.collect.aggregateRows} rows worked.`;
  if (fix === "driver") return cap("fixed", before, { heap: HEAP_8, demand: { execution: 1 * GB, storage: 0 }, crashed: false, failed: false, papers: 1, spilledBytes: 0 }, "Aggregate, filter or limit on the cluster and bring back a small result, or write it to a table.", evidence);
  if (fix === "node") return cap("no-help", before, before, "A bigger driver does not raise the result-size cap: collect() is still stopped by it, and the data keeps growing.");
  return cap("no-help", before, before, "More partitions or less skew do not change how much lands on the driver: the result is still collected there.");
}

export const VERDICT_LABEL: Record<Verdict, string> = { fixed: "Fixed", "not-enough": "Not enough", "no-help": "No help" };
