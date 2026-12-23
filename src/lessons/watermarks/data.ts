import { artifact, ENGINE } from "../stream-artifacts";
import { clock, runModel, type EventRec, type ModelRun, type WindowDef } from "../conveyor-hall";

/*
 * Lesson 06.03 · State, Windows & Watermarks: the data. Everything here is derived from the REAL captured runs in `../stream-artifacts`
 * (`watermark-late-events`, `wm-update`, `wm-append`, `no-wm`, `stream-stream-join`: open-source Apache Spark, local mode, a laptop) or from the
 * kit's MODELLED `runModel`, fed with the same real events (so a delay of 10 minutes reproduces the captured run). Minutes count from 10:00.
 */

export const LATE = artifact("watermark-late-events");
export const UPDATE = artifact("wm-update");
export const APPEND = artifact("wm-append");
export const NO_WM = artifact("no-wm");
export const JOIN = artifact("stream-stream-join");
export const OUTPUT_MODES = artifact("output-modes");

export const SPARK = ENGINE.spark;
/** Events the captured 10 minute run did not count (truth minus the real update run's final counts). */
export const CAPTURED_LOST = LATE.comparison.lostToWatermark.reduce((a, x) => a + x.events, 0);
/** The sentence shown wherever a captured artifact appears. */
export const FROM_REAL = `Captured from a real run of open-source Apache Spark ${SPARK} on a laptop`;

const mins = (iso: string): number => Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16)) - 600;
/** The engine's first watermark is the epoch (nothing seen yet): null. */
const wmOf = (iso: string | undefined): number | null => (!iso || iso.startsWith("1970") ? null : mins(iso));

export type Verdict = "counted" | "dropped";

export interface RealEvent {
  /** Short tag: `#208`. The real order_id is 1000000208. */
  tag: string;
  orderId: number;
  min: number;
  region: string;
  /** The file (micro-batch of data) it arrived in, 0-based. */
  file: number;
  winStart: number;
  winEnd: number;
  /** Older than events earlier batches had already seen. */
  late: boolean;
  /** The watermark of the batch it arrived in (minutes), null before the first. */
  wm: number | null;
  verdict: Verdict;
}

export const EVENTS: readonly RealEvent[] = LATE.events.map((e) => ({
  tag: `#${e.orderId - 1_000_000_000}`,
  orderId: e.orderId,
  min: mins(e.orderTs),
  region: e.region,
  file: e.batch,
  winStart: mins(e.windowStart),
  winEnd: mins(e.windowEnd),
  late: e.olderThanEarlierBatches,
  wm: wmOf(e.watermarkAtArrival ?? undefined),
  verdict: e.verdict,
}));
export const eventOf = (tag: string): RealEvent => EVENTS.find((e) => e.tag === tag)!;
export const filesOf = (...files: number[]): RealEvent[] => EVENTS.filter((e) => files.includes(e.file));
export const FILES = LATE.orders.length;
export const TOTAL_EVENTS = EVENTS.length;

/** The captured run: the data of file f is batch 2f, and the empty batch that follows it is 2f + 1. */
export const dataBatch = (file: number): number => 2 * file;
export const emptyBatch = (file: number): number => 2 * file + 1;
/** The watermark the engine reported in each batch of the update run. */
export const REAL_WM: readonly (number | null)[] = UPDATE.batches.map((b) => wmOf(b.progress.summary.eventTime?.watermark));
/** The engine's state-row report per data batch of the no-watermark run (2 per window-and-region key in these runs: see panels.ts). */
export const STATE_NO_WM = NO_WM.stateRowsByBatch.slice(0, FILES);
export const NO_WM_KEYS = new Set(EVENTS.map((e) => `${e.winStart}|${e.region}`)).size;

/** The error the engine gave for `append` on an aggregation without a watermark (captured). */
export const APPEND_REFUSED = OUTPUT_MODES.runs.find((r) => r.error)!.error!;
export const REFUSED_CODE = /\[([A-Z_.]+)\]/.exec(APPEND_REFUSED.message)?.[1] ?? "STREAMING_OUTPUT_MODE.UNSUPPORTED_OPERATION";

/* ── Windows ──────────────────────────────────────────────────────────────────────────────── */

export const TUMBLING_10: WindowDef = { id: "tumbling", label: "Tumbling, 10 minutes", sizeMin: 10, slideMin: 10, code: 'window("order_ts", "10 minutes")' };
export const SLIDING_10_5: WindowDef = { id: "sliding", label: "Sliding, 10 minutes every 5", sizeMin: 10, slideMin: 5, code: 'window("order_ts", "10 minutes", "5 minutes")' };

/** The windows (starts) an event time falls into, oldest first (a sliding window can start before the first event). */
export function windowStarts(min: number, def: WindowDef): number[] {
  const out: number[] = [];
  for (let s = Math.floor(min / def.slideMin) * def.slideMin; s > min - def.sizeMin; s -= def.slideMin) out.unshift(s);
  return out;
}

/** Events per window start (every event counted: no watermark). */
export function totals(events: readonly RealEvent[], def: WindowDef = TUMBLING_10): Map<number, number> {
  const out = new Map<number, number>();
  for (const e of events) for (const s of windowStarts(e.min, def)) out.set(s, (out.get(s) ?? 0) + 1);
  return out;
}

export const winLabel = (start: number, size = 10): string => `${clock(start)}-${clock(start + size)}`;

/* ── The model (modelled: the kit's runModel on the real events) ──────────────────────────── */

export const DEFAULT_DELAY = 10;
export const DELAY_STOPS: readonly number[] = [0, 5, 10, 20, 40, 60];
export const MODEL_EVENTS: readonly EventRec[] = EVENTS.map((e) => ({ id: e.tag, eventMin: e.min, batch: e.file + 1 }));

export interface DelayStats {
  run: ModelRun;
  droppedTags: string[];
  /** Window-and-region keys held in state after each batch of data. */
  keysAfter: number[];
  peakKeys: number;
  /** Events dropped so far, after each batch of data. */
  droppedAfter: number[];
  /** How many batches of data had been processed when the 10:00-10:10 window became final (null: not in this run). */
  firstFinalAfter: number | null;
}

const cache = new Map<number | null, DelayStats>();

/** The modelled run for a delay in minutes (null: no watermark). */
export function statsFor(delay: number | null): DelayStats {
  const hit = cache.get(delay);
  if (hit) return hit;
  const run = runModel(delay, TUMBLING_10, MODEL_EVENTS as EventRec[]);
  const regionOf = new Map(EVENTS.map((e) => [e.tag, e.region]));
  const held = new Map<number, Set<string>>();
  const keysAfter: number[] = [];
  const droppedAfter: number[] = [];
  const droppedTags: string[] = [];
  let firstFinalAfter: number | null = null;
  for (const step of run.steps) {
    for (const c of step.counted) for (const w of c.windows) held.set(w.startMin, (held.get(w.startMin) ?? new Set<string>()).add(regionOf.get(c.id)!));
    for (const x of step.emitted) {
      held.delete(x.window.startMin);
      if (x.window.startMin === 0 && firstFinalAfter === null) firstFinalAfter = step.n - 1;
    }
    for (const d of step.dropped) droppedTags.push(d.id);
    keysAfter.push([...held.values()].reduce((a, s) => a + s.size, 0));
    droppedAfter.push(droppedTags.length);
  }
  const out: DelayStats = { run, droppedTags, keysAfter, peakKeys: Math.max(...keysAfter), droppedAfter, firstFinalAfter };
  cache.set(delay, out);
  return out;
}

/** The meter's full scale: the keys the no-watermark run ends with. */
export const FULL_KEYS = statsFor(null).peakKeys;

/** The watermark after a file's data with this delay (minutes): the newest event time so far minus the delay. */
export function wmAfterFile(file: number, delay: number): number {
  return Math.max(...EVENTS.filter((e) => e.file <= file).map((e) => e.min)) - delay;
}

/** The real rule: an event is counted when its window ends above the watermark of the batch it arrives in. */
export const counts = (winEnd: number, wm: number | null): Verdict => (wm === null || winEnd > wm ? "counted" : "dropped");

/* ── The stream-stream join (captured) ────────────────────────────────────────────────────── */

export const JOIN_RANGE = 15;

export interface JoinRow {
  id: string;
  side: "order" | "shipment";
  key: number;
  min: number;
  /** The batch it arrived in. */
  batch: number;
  /** The batch whose output first contains its key (null: never matched). */
  matchedIn: number | null;
  /** The batch whose watermark removed it from state. */
  removedIn: number | null;
}

const dataBatches = JOIN.batches.filter((b) => b.progress.summary.numInputRows > 0).map((b) => b.batchId);
export const JOIN_BATCHES = JOIN.batches.length;
export const JOIN_WM: readonly (number | null)[] = JOIN.batches.map((b) => wmOf(b.progress.summary.eventTime?.watermark));

const emittedAt = (key: number): number | null => JOIN.batches.find((b) => b.emitted.some((r) => r.order_id === key))?.batchId ?? null;

export const JOIN_ROWS: readonly JoinRow[] = JOIN.steps
  .flatMap((s) => [
    ...s.orders.map((o) => ({ id: `o${o.orderId}`, side: "order" as const, key: o.orderId, min: o.minute, batch: dataBatches[s.step] })),
    ...s.shipments.map((o) => ({ id: `s${o.orderId}`, side: "shipment" as const, key: o.orderId, min: o.minute, batch: dataBatches[s.step] })),
  ])
  .map((r) => {
    // A shipment can no longer match once the watermark passes its time; an order once the watermark passes its time plus the 15 minute range.
    const limit = r.side === "order" ? r.min + JOIN_RANGE : r.min;
    const removedIn = JOIN.batches.find((b) => b.batchId >= r.batch && (JOIN_WM[b.batchId] ?? -Infinity) > limit)?.batchId ?? null;
    const matchedIn = emittedAt(r.key);
    return { ...r, matchedIn: matchedIn !== null && matchedIn >= r.batch ? matchedIn : null, removedIn };
  });

export type RowStatus = "absent" | "waiting" | "matched" | "expired";

/** A buffered row after batch b: waiting, matched (the partner arrived), expired (the watermark removed it unmatched), or gone. */
export function statusAt(r: JoinRow, b: number): RowStatus {
  if (b < r.batch) return "absent";
  if (r.removedIn !== null && b > r.removedIn) return "absent";
  if (r.removedIn === b) return r.matchedIn !== null && r.matchedIn <= b ? "absent" : "expired";
  return r.matchedIn !== null && r.matchedIn <= b ? "matched" : "waiting";
}

export function joinState(b: number) {
  const s = JOIN.batches[b].progress.summary;
  return {
    total: s.stateOperators[0]?.numRowsTotal ?? 0,
    removed: s.stateOperators[0]?.numRowsRemoved ?? 0,
    arrived: s.numInputRows,
    matches: JOIN.batches.filter((x) => x.batchId <= b).reduce((a, x) => a + x.emitted.length, 0),
  };
}
