import { MB, SKEW, TASK_MODEL, applyFix, histogram, skewSizes, skewStats, spillOf, taskTimes, type FixId, type FixResult, type HistBin, type HotKind, type JobKind, type ShuffleSizes, type SkewStats } from "../tuning-shop";
import { schedule } from "../spark-floor";
import { TL } from "./world";

/*
 * The modelled runs of lesson 11.04: one shuffle on customer_id (200 partitions, one hot key) with at most one fix applied, from the tuning shop's skew model
 * (`skewSizes`, `applyFix`, `skewStats`). MODELLED: label every number from here "modelled" or "illustrative" on screen. The real numbers are in ./captured.ts.
 * A run also carries its scene timeline: `ends` are the scene times (ms) at which each task ends (a modelled stage is mapped onto the scene by its ratio to
 * a healthy stage), and `markTimes` / `doneAt` / `othersAt` let the stage bar and the pallets follow the playhead with a few dozen re-renders.
 */

export const SHARE_STOPS = [0.05, 0.1, 0.25, 0.4, 0.6] as const;
export const SALT_STOPS = [2, 4, 8, 16] as const;
export type Join = "left" | "inner";
export type SmallSide = "small" | "big";
/** The small side's size for the broadcast fix: 6 MB (the model's customers) or 200 MB (illustrative: too big to broadcast). */
export const SMALL_BYTES: Record<SmallSide, number> = { small: SKEW.smallBytes, big: 200 * MB };

export const KIND_LABEL: Record<HotKind, { short: string; key: string; tag: string }> = {
  null: { short: "NULL key", key: SKEW.hotKeys.null, tag: "NULL" },
  mega: { short: "One customer", key: SKEW.hotKeys.mega, tag: "1000001" },
};

export interface RunOpts {
  kind: HotKind;
  /** The hot key's share of the rows (0 to 1). */
  share: number;
  fix: FixId | null;
  job?: JobKind;
  /** Salt sub-keys (salting only). */
  n?: number;
  small?: SmallSide;
  join?: Join;
}

export interface DockRun {
  opts: Required<Omit<RunOpts, "fix">> & { fix: FixId | null };
  base: ShuffleSizes;
  /** The unfixed stage's numbers. */
  before: SkewStats;
  /** The pallets drawn on the dock (the unfixed partitions, or the input partitions of a broadcast run). */
  sizes: number[];
  /** Index of the hot partition in `sizes`; `sizes.length` when the run has none. */
  hot: number;
  hotState: "tower" | "split" | "gone";
  /** Slices drawn (2 to 8) and the real count of slices or sub-keys. */
  pieces: number;
  pieceCount: number;
  /** A fix changed the picture (it was not refused and it was asked for, or the join dropped the NULL rows). */
  applied: boolean;
  /** The inner join dropped the NULL rows before the shuffle. */
  droppedByJoin: boolean;
  refused?: string;
  /** The tower stands before the fix applies (a broadcast run has no shuffle, so no tower at all). */
  towerBefore: boolean;
  /** The tower overflows task memory and spills. */
  towerSpills: boolean;
  /** Numbers of the stage as it runs. */
  stats: SkewStats;
  bins: HistBin[];
  total: number;
  extras: FixResult["extras"];
  /** Scene ms at which the fix applies (null when no fix is applied). */
  flipAt: number | null;
  ends: number[];
  /** The stage finishes inside the scene (every task ends before TL.limit). */
  finishes: boolean;
  /** Scene ms at which the last task ends (null when it never does in view). */
  endAt: number | null;
  markTimes: number[];
  doneAt: number[];
  othersAt: number[];
}

/** The healthy reference: the modelled stage without its hot partition. Its length is what TL.healthy stands for. */
const REF = skewSizes();
const HEALTHY_MS = Math.max(...schedule(taskTimes(REF.sizes.filter((_, i) => i !== REF.hot)), TASK_MODEL.slots).map((r) => r.endMs));
const sceneMs = (modelMs: number) => TL.run + (modelMs / HEALTHY_MS) * TL.healthy;

const cache = new Map<string, DockRun>();

export function runOf(o: RunOpts): DockRun {
  const opts = { kind: o.kind, share: o.share, fix: o.fix, job: o.job ?? "join", n: o.n ?? 8, small: o.small ?? "small", join: o.join ?? "left" } as const;
  const key = JSON.stringify(opts);
  const hit = cache.get(key);
  if (hit) return hit;
  const run = build(opts);
  cache.set(key, run);
  return run;
}

function build(opts: DockRun["opts"]): DockRun {
  const base = skewSizes({ kind: opts.kind, hotShare: opts.share });
  const before = skewStats(base.sizes);
  const droppedByJoin = opts.join === "inner" && opts.kind === "null" && opts.fix !== "broadcast";
  const fix: FixId | null = opts.fix === "broadcast" ? "broadcast" : droppedByJoin ? "splitNull" : opts.fix;
  const result = fix ? applyFix(fix, base, { job: opts.job, n: opts.n, smallBytes: SMALL_BYTES[opts.small] }) : null;
  const applied = !!result && result.ok;
  const refused = result && !result.ok ? result.reason : undefined;

  let sizes = base.sizes;
  let hot = base.hot;
  let hotState: DockRun["hotState"] = "tower";
  let tasks = base.sizes;
  let pieceCount = 0;
  let isHotTask = (i: number) => i === base.hot;
  if (applied && result) {
    tasks = result.sizes;
    switch (fix) {
      case "aqe":
        hotState = "split";
        pieceCount = result.pieces.length;
        isHotTask = (i) => i >= base.sizes.length - 1;
        break;
      case "salt":
        hotState = "split";
        pieceCount = result.pieces.length;
        break;
      case "broadcast":
        sizes = result.sizes;
        hot = sizes.length;
        hotState = "gone";
        isHotTask = () => false;
        break;
      default:
        hotState = "gone";
        isHotTask = () => false;
    }
  }
  const stats = applied && result ? result.stats : before;
  const sched = schedule(stats.durations, TASK_MODEL.slots);
  const ends = sched.map((r) => sceneMs(r.endMs));
  const finite = ends.filter((e) => e <= TL.limit).sort((a, b) => a - b);
  const marks = Math.min(48, finite.length);
  const markTimes = Array.from({ length: marks }, (_, j) => finite[Math.max(0, Math.round(((j + 1) / marks) * finite.length) - 1)]);
  const doneAt = markTimes.map((t) => ends.filter((e) => e <= t).length);
  const othersAt = markTimes.map((t) => ends.filter((e, i) => e <= t && !isHotTask(i)).length);
  const finishes = finite.length === ends.length;
  const spilledHot = hotState === "tower" && spillOf(base.sizes[base.hot]) > 0;
  return {
    opts,
    base,
    before,
    sizes,
    hot,
    hotState,
    pieces: Math.max(2, Math.min(8, pieceCount || 4)),
    pieceCount,
    applied,
    droppedByJoin,
    refused,
    towerBefore: !(applied && fix === "broadcast"),
    towerSpills: spilledHot,
    stats,
    bins: histogram(stats.durations, 12),
    total: tasks.length,
    extras: result?.extras ?? [],
    flipAt: applied ? (droppedByJoin ? 0 : TL.fix) : null,
    ends,
    finishes,
    endAt: finishes ? Math.max(...ends) : null,
    markTimes,
    doneAt,
    othersAt,
  };
}

/** Duration text for modelled times (the kit's `fmtMs` can print "10 min 60 s"). */
export function fmtMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const s = ms / 1000;
  if (s < 59.5) return `${Number(s.toFixed(s < 10 ? 1 : 0))} s`;
  const total = Math.round(s);
  const m = Math.floor(total / 60);
  if (m < 60) return `${m} min ${total % 60} s`;
  const min = Math.round(total / 60);
  return `${Math.floor(min / 60)} h ${min % 60} min`;
}

/** Tasks done at scene time t (ms). */
export const doneAtTime = (run: DockRun, t: number): number => run.ends.reduce((n, e) => (e <= t ? n + 1 : n), 0);

/** The hot partition's size in bytes (the unfixed run). */
export const hotBytes = (run: DockRun): number => run.base.sizes[run.base.hot];

/** What the stage would take if every partition were the same size (modelled ms). */
export const balancedMs = (run: DockRun): number => skewStats(run.base.sizes.map(() => run.base.total / run.base.sizes.length)).stageMs;

/** Longest and median task time of the run (modelled ms). */
export const durationsOf = (run: DockRun): { max: number; median: number; ratio: number } => {
  const max = Math.max(...run.stats.durations);
  return { max, median: run.stats.durationRatio > 0 ? max / run.stats.durationRatio : 0, ratio: run.stats.durationRatio };
};
