import { SPARK_DEFAULTS } from "../spark-floor";
import { FILTERS, makeSkipTable, optimize, prune, readLatency, SMALL, SMALL_SIZES, sum as sumOf } from "../tuning-shop";
import { spillRun } from "../repair-artifacts";
import {
  applyLever,
  BENCH,
  classify,
  fmtBytes,
  fmtCount,
  fmtMs,
  GB,
  KB,
  LEVERS,
  MB,
  memoryLayout,
  MYSTERY,
  perTaskMemory,
  profileWall,
  SLOW_PROFILES,
  spillOf,
  tasksOfStage,
  type Diagnosis,
  type LeverResult,
  type SlowProfile,
} from "../repair-bay";
import type { Heap6, Parts6, Queue, Small4, Warehouse } from "./store";

/*
 * Pure what-if models of lesson 14.02 (no React). Every number is MODELLED or ILLUSTRATIVE unless it says captured: the five step profiles and `applyLever` come from ../repair-bay (captured where its
 * `basis` says so), the scan scenes reuse the tuning shop's tables (`makeSkipTable`, `prune`, `optimize`, `readLatency`), the memory scene reuses the repair bay's unified-memory model, and the
 * captured spill evidence comes from ../repair-artifacts.
 */

export const DIAGNOSES_IN_ORDER: readonly Diagnosis[] = ["waiting", "scan-bound", "shuffle-bound", "skewed", "spilling"];

/* ── 2 · waiting ───────────────────────────────────────────────────────────────────────────── */

const WAITING = SLOW_PROFILES.waiting;
/** The profile of the waiting scene: the Monday 08:00 dashboard query, with the queue and the cold start switched on or off (MODELLED). */
export function waitProfile(warehouse: Warehouse, queue: Queue): SlowProfile {
  return { ...WAITING, ms: { ...WAITING.ms, queue: queue === "busy" ? WAITING.ms.queue : 0, start: warehouse === "stopped" ? WAITING.ms.start : 0 } };
}
export const waitWorkMs = (p: SlowProfile): number => p.ms.scan + p.ms.shuffle + p.ms.compute + p.ms.spill;
export const waitingMs = (p: SlowProfile): number => p.ms.queue + p.ms.start + p.ms.compile;

export interface WaitTimes {
  /** Scene times (ms): the token arrives, leaves the lane, the shutter is up, compiling is done, the answer is back. */
  arrive: number;
  queueEnd: number;
  startEnd: number;
  compileEnd: number;
  end: number;
  /** How many other tokens stand ahead of ours in the lane. */
  ahead: number;
}

/** Map the profile's wall-clock split onto scene time (a segment keeps a visible minimum length). */
export function waitTimes(p: SlowProfile): WaitTimes {
  const wall = Math.max(1, profileWall(p));
  const seg = (ms: number, min: number): number => (ms > 0 ? Math.max(min, (ms / wall) * 6500) : 0);
  const arrive = 400;
  const queueEnd = arrive + (p.ms.queue > 0 ? seg(p.ms.queue, 1500) : 600);
  const startEnd = queueEnd + seg(p.ms.start, 1000);
  const compileEnd = startEnd + seg(p.ms.compile, 800);
  const end = compileEnd + seg(waitWorkMs(p), 1200);
  return { arrive, queueEnd, startEnd, compileEnd, end: end + 600, ahead: p.ms.queue > 0 ? 7 : 0 };
}

/* ── 3 · scan-bound ────────────────────────────────────────────────────────────────────────── */

/** ILLUSTRATIVE: 40 files of about 250 MB (the tuning shop's table, fewer files so the wall fits the scene). */
export const SKIP_FILES = 40;
export const SKIP_RANDOM = makeSkipTable("random", SKIP_FILES);
export const SKIP_DATE = makeSkipTable("date", SKIP_FILES);
const FILTER = FILTERS.dateEq;
export const PRUNE_BEFORE = prune(SKIP_RANDOM, FILTER.preds);
export const PRUNE_AFTER = prune(SKIP_DATE, FILTER.preds);
export const FILTER_SQL = FILTER.sql;

const smallBytes = sumOf(SMALL_SIZES);
const optimized = optimize(SMALL_SIZES);
export const SMALL_SCAN = {
  files: SMALL.files,
  bytes: smallBytes,
  before: readLatency(SMALL.files, smallBytes),
  filesAfter: optimized.after.totalFiles,
  after: readLatency(optimized.after.totalFiles, optimized.after.totalSize),
};

/** Files read and bytes read of the scan scene (ILLUSTRATIVE tables, MODELLED latency). */
export function scanView(cause: "small" | "layout", fixed: boolean) {
  if (cause === "layout") {
    const r = fixed ? PRUNE_AFTER : PRUNE_BEFORE;
    return { files: r.filesRead, total: r.filesTotal, bytes: r.bytesRead, latencyMs: null as number | null };
  }
  const s = fixed ? SMALL_SCAN.after : SMALL_SCAN.before;
  return { files: fixed ? SMALL_SCAN.filesAfter : SMALL_SCAN.files, total: fixed ? SMALL_SCAN.filesAfter : SMALL_SCAN.files, bytes: SMALL_SCAN.bytes, latencyMs: s.totalMs };
}

/** The profile card of the scan step: the captured small-file profile, or an illustrative one-day query on the 40-file table; `fixed` applies the lever (MODELLED). */
export function scanProfile(cause: "small" | "layout", fixed: boolean): SlowProfile {
  const base = SLOW_PROFILES["scan-bound"];
  if (cause === "small") return fixed ? { ...applyLever(base, "scan-bound").after, basis: "modelled", title: `${base.title}, after OPTIMIZE` } : base;
  const r = fixed ? PRUNE_AFTER : PRUNE_BEFORE;
  const latency = readLatency(r.filesRead, r.bytesRead).totalMs;
  return {
    ...base,
    id: `p-layout-${fixed ? "after" : "before"}`,
    title: `One day of orders, ${fixed ? "clustered by date" : "unsorted"}`,
    story: `${FILTER_SQL} on ${SKIP_FILES} files (an illustrative table).`,
    basis: "illustrative",
    ms: { queue: 0, start: 0, compile: 400, scan: Math.round(latency), shuffle: 300, compute: 500, spill: 0 },
    scan: { filesRead: r.filesRead, filesTotal: r.filesTotal, bytesRead: r.bytesRead },
    shuffle: { bytes: 40 * KB, partitions: 8 },
    tasks: { count: Math.max(1, r.filesRead), medianMs: 60, maxMs: 80 },
    spill: { tasks: 0, bytes: 0 },
  };
}

/* ── 4 · shuffle-bound ─────────────────────────────────────────────────────────────────────── */

const SHUFFLING = SLOW_PROFILES["shuffle-bound"];
export const BROADCAST_THRESHOLD = SPARK_DEFAULTS.autoBroadcastJoinThreshold;
const SHUFFLE_FIXED = applyLever(SHUFFLING, "shuffle-bound").after;

/** The join of the shuffle scene: the big side is shuffled unless the small side is broadcast (by a hint, or by itself when it fits the 10 MB threshold). MODELLED. */
export function shuffleView(hint: boolean, small: Small4) {
  const smallBytes = (small === "40" ? 40 : 8) * MB;
  const auto = smallBytes <= BROADCAST_THRESHOLD;
  const broadcast = hint || auto;
  const p = broadcast ? SHUFFLE_FIXED : SHUFFLING;
  return { smallBytes, auto, broadcast, bytes: p.shuffle.bytes, ms: p.ms.shuffle, copies: smallBytes * 4, profile: p };
}

/* ── 5 · skew ─────────────────────────────────────────────────────────────────────────────── */

const SKEWED = SLOW_PROFILES.skewed;
/** The straggler of the captured join stage (the slowest of its 32 tasks). */
export const HOT_TASK = tasksOfStage(17)[0].index;
export const SKEW_FIXED = applyLever(SKEWED, "skewed");
/** Scene times (ms): the other tasks finish in a blink; the hot one drags on (or is split by AQE). */
export const SKEW_TL = { run: 500, others: 2300, hotEnd: 7600, splitAt: 2600, splitEnd: 3800, end: 8600 } as const;

/* ── 6 · spill ────────────────────────────────────────────────────────────────────────────── */

const SPILLING = SLOW_PROFILES.spilling;
export const SPILL_PARTS = { "64": 64, "192": 192 } as const;
export const SPILL_HEAP = { "8": 8, "16": 16 } as const;

/** One executor of the bench (8 cores, ILLUSTRATIVE heap): what each task may hold against what its partition needs. MODELLED. */
export function spillView(parts: Parts6, heap: Heap6) {
  const layout = memoryLayout(SPILL_HEAP[heap] * GB);
  const per = perTaskMemory(layout, BENCH.cores);
  const need = SPILLING.shuffle.bytes / SPILL_PARTS[parts];
  const s = spillOf(need, per.max);
  return { layout, per, need, spill: s, demand: need * BENCH.cores, parts: SPILL_PARTS[parts] };
}

export interface SpillEvidence {
  label: string;
  before: string;
  after: string;
  source: string;
}

/** CAPTURED (open-source Spark local mode, ../repair-artifacts 14.03): the same job with little memory, then with more partitions. */
export function spillEvidence(): SpillEvidence {
  const little = spillRun("spilling");
  const more = spillRun("moreTasks");
  const mb = (b: number) => fmtBytes(b);
  return {
    label: "Captured: little memory per task, then more shuffle partitions",
    before: `${little.shufflePartitions} partitions, ${little.spill.tasksSpilled} tasks spilled ${mb(little.spill.memoryBytesSpilled)} (memory) / ${mb(little.spill.diskBytesSpilled)} (disk)`,
    after: `${more.shufflePartitions} partitions, ${more.spill.tasksSpilled} tasks spilled`,
    source: "repair-artifacts 14.03 (a 1 GB heap and 2 cores on a laptop; the total run time did not drop there: read the spill, not the seconds)",
  };
}

/* ── 7 · predict ──────────────────────────────────────────────────────────────────────────── */

export const MYSTERY_ANSWER: readonly Diagnosis[] = MYSTERY.map((m) => classify(m.profile).diagnosis);

/* ── 8 · fix it ───────────────────────────────────────────────────────────────────────────── */

export const LEVER_SHORT: Record<Diagnosis, string> = { waiting: "Capacity", "scan-bound": "Read less", "shuffle-bound": "Move less", skewed: "Split the key", spilling: "More memory" };
export const QUERY_SHORT: Record<Diagnosis, string> = { waiting: "Wait", "scan-bound": "Scan", "shuffle-bound": "Shuffle", skewed: "Skew", spilling: "Spill" };

export interface FixOutcome extends LeverResult {
  /** The lever matches the diagnosis the decision tree gives. */
  right: boolean;
  /** Milliseconds the lever saved. */
  saved: number;
  /** The captured before and after of this lever, where the artifacts have one. */
  evidence: { label: string; before: string; after: string; source: string } | null;
}

/** Apply a lever to a profile (MODELLED), and attach the captured evidence of that lever where the artifacts have one. */
export function fixOutcome(query: Diagnosis, lever: Diagnosis): FixOutcome {
  const p = SLOW_PROFILES[query];
  const r = applyLever(p, lever);
  const real = lever === "spilling" ? spillEvidence() : LEVERS[lever].real ?? null;
  return { ...r, right: classify(p).diagnosis === lever, saved: r.beforeMs - r.afterMs, evidence: real };
}

export const wallOf = (d: Diagnosis): string => fmtMs(profileWall(SLOW_PROFILES[d]));
export { fmtBytes, fmtCount, fmtMs };
