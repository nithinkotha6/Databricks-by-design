/*
 * The Conveyor Hall estate: the single data truth of the three Structured Streaming lessons (06.01 to 06.03). Pure data and
 * selectors, no React. Names match earlier lessons (`contoso.bronze.orders`, `contoso.silver.orders`, the storage account
 * `contosolake` and the `abfss://` path style from `../security-office/estate.ts`; the orders columns are the real ones of
 * `contoso.silver.orders`: order_id, order_ts, customer_id, region, status, price).
 *
 * LABELS: nothing here comes from a real streaming run. Everything is either DOCUMENTED (a name, a file layout, a rule taken from the
 * Apache Spark / Azure Databricks docs: the comment says so) or MODELLED / ILLUSTRATIVE (invented rows, rates, timings, ids). Put
 * "modelled" or "illustrative" on screen wherever such a value is shown as if it were measured. A real captured progress report, if a
 * lesson shows one, comes from `tools/track06-artifacts` (not this file).
 *
 * API
 *   Source and sink: SOURCE_TABLE · SINK_TABLE · QUERY_NAME · QUERY_ID (illustrative) · CHECKPOINT_ROOT · queryCode(trigger) -> string[]
 *   Rows (06.01): ORDER_ROWS: OrderRow[] (offset, order_id, order_ts, customer_id, region, price, arriveSec; modelled arrivals) · REGIONS
 *     BASE_OFFSET (rows already processed before B41) · keepRow(row) (the plan's filter: price > 0) · rowsBetween(from, to)
 *   Batches: batchId(n) -> "B41" · FIRST_BATCH (41) · planBatches(trigger, opts?) -> BatchPlan {batches: Batch[], drainedAtSec | null}
 *     Batch: {id, n, from, to (end-exclusive offsets), rowCount, kept, releaseSec, endSec, durationSec}   (modelled timings, MODEL consts)
 *     offsetLabel(offset) · DELTA_OFFSET_NOTE (the simplification) · progressOf(batch): a MODELLED StreamingQueryProgress-shaped object
 *   Triggers: TRIGGERS: Record<TriggerKind, TriggerDef> · TRIGGER_ORDER · MODEL (modelled constants) · latencyCost(freshnessSec) ->
 *     {trigger, mode "always-on" | "scheduled", avgLatencySec, worstLatencySec, clusterHours, costRel}  (MODELLED: label it) · FRESHNESS_STEPS
 *   Checkpoint (06.02): CHECKPOINT_TREE: CheckpointEntry[] (documented layout) · checkpointListing(lastCommitted, opts) -> string[]
 *     offsetsFile(n) / commitFile() / sinkTxn(n): the SHAPE of the files (documented), values illustrative · REPLAYABLE_SOURCES
 *   Event time (06.03): BASE_HOUR (10) · clock(min) -> "10:05" · EVENTS: EventRec[] (id, eventMin, batch) · LATE_IDS · lateness(id)
 *     WINDOWS: Record<WindowId, WindowDef> · windowsOf(eventMin, def) · windowLabel(w) · allWindows(def, fromMin, toMin)
 *     runModel(delayMin | null, def?, events?) -> ModelRun {steps: ModelStep[]}: per batch: watermark in effect, counted / dropped events,
 *       the state after the batch (open windows with counts), windows emitted · stateRowsGrowth(minutes, def, delayMin | null, keys?)
 *       (modelled memory: with and without a watermark)
 *   Joins (06.03): JOIN_ROWS · JOIN_RANGE_MIN · runJoin(delayMin, rangeMin?) -> JoinRun {steps: JoinStep[]} (per batch, each buffered row is
 *     "pending" | "waiting" | "matched" | "expired")
 */

import { abfss } from "../security-office/estate";

/* ── Names ────────────────────────────────────────────────────────────────────────────────── */

export const SOURCE_TABLE = "contoso.bronze.orders";
export const SINK_TABLE = "contoso.silver.orders";
export const QUERY_NAME = "orders_silver";
/** Illustrative: a streaming query has a UUID `id` in the checkpoint's `metadata` file and a `runId` per start. */
export const QUERY_ID = "6f1c2d3e-9a41-4b7e-8c55-0d2b7a41e9aa";
/** Illustrative path: the docs say a checkpoint is a path in a reliable file system; the container name is ours. */
export const CHECKPOINT_ROOT = abfss("checkpoints", `${QUERY_NAME}/`);

/* ── The stream: new order rows ───────────────────────────────────────────────────────────── */

export type Region = "East" | "North" | "South" | "West";
export const REGIONS: readonly Region[] = ["East", "North", "South", "West"];

export interface OrderRow {
  /** Position in the source since the stream started (modelled: a Delta source's real offset is a table version plus an index). */
  offset: number;
  order_id: number;
  order_ts: string;
  customer_id: number;
  region: Region;
  price: number;
  /** Seconds after t = 0 at which the row lands in the source (MODELLED). */
  arriveSec: number;
}

/** Rows already processed (committed in B40): the first new row is at this offset. Illustrative. */
export const BASE_OFFSET = 120;
export const FIRST_BATCH = 41;
export const batchId = (n: number): string => `B${n}`;

const GAPS = [1, 1, 2, 1, 3, 1, 1, 2];
const PRICES = [18.4, 42.15, 7.9, 133.0, 64.5, 0, 29.99, 211.4, 15.25, 88.0, 54.1, 0];
const pad = (n: number) => String(n).padStart(2, "0");

/** 64 new rows after the last real row of `contoso.silver.orders` (2026-12-03 01:40:32); order ids continue from 1012417793. Values are illustrative. */
export const ORDER_ROWS: readonly OrderRow[] = (() => {
  const rows: OrderRow[] = [];
  let t = 0;
  for (let i = 0; i < 64; i++) {
    t += GAPS[i % GAPS.length];
    const sec = 41 * 60 + 5 + t;
    rows.push({
      offset: BASE_OFFSET + i,
      order_id: 1012417793 + i,
      order_ts: `2026-12-03 01:${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`,
      customer_id: 100000 + ((i * 7919) % 3900000),
      region: REGIONS[(i * 5 + 1) % 4],
      price: PRICES[i % PRICES.length],
      arriveSec: t,
    });
  }
  return rows;
})();

/** The plan's filter in the lessons' query: `WHERE price > 0`. */
export const keepRow = (r: OrderRow): boolean => r.price > 0;

/** Rows with offset in [from, to). */
export const rowsBetween = (from: number, to: number): OrderRow[] => ORDER_ROWS.filter((r) => r.offset >= from && r.offset < to);

export const offsetLabel = (offset: number): string => String(offset);
export const DELTA_OFFSET_NOTE = "Simplified: a row number stands for the offset. A Delta source's real offset is a table version plus a file index, and Kafka's is a number per partition.";

/* ── Triggers ─────────────────────────────────────────────────────────────────────────────── */

export type TriggerKind = "default" | "processingTime" | "availableNow";
export const TRIGGER_ORDER: readonly TriggerKind[] = ["default", "processingTime", "availableNow"];

export interface TriggerDef {
  kind: TriggerKind;
  /** The label of a segmented control. */
  label: string;
  /** PySpark as written (none for the default). */
  code: string | null;
  /** Seconds between batch releases (processingTime) or null. */
  intervalSec: number | null;
  /** The query stops by itself (availableNow). */
  stops: boolean;
  /** One plain sentence (documented behaviour). */
  rule: string;
}

export const TRIGGERS: Record<TriggerKind, TriggerDef> = {
  default: {
    kind: "default",
    label: "Default",
    code: null,
    intervalSec: null,
    stops: false,
    rule: "No trigger set: the next micro-batch starts as soon as the previous one has finished.",
  },
  processingTime: {
    kind: "processingTime",
    label: "1 minute",
    code: '.trigger(processingTime="1 minute")',
    intervalSec: 60,
    stops: false,
    rule: "A micro-batch is kicked off every interval; if the previous one runs longer, the next starts right after it, and an empty interval runs no batch.",
  },
  availableNow: {
    kind: "availableNow",
    label: "availableNow",
    code: ".trigger(availableNow=True)",
    intervalSec: null,
    stops: true,
    rule: "Process everything available now, in one or more micro-batches, then stop.",
  },
};

/** MODELLED constants for every timing in this kit (label anything derived from them "modelled"). */
export const MODEL = {
  /** Planning, offset log and commit per micro-batch. */
  batchOverheadSec: 1.5,
  /** Processing time per row. */
  perRowSec: 0.02,
  /** Cluster start-up for a scheduled run. */
  startupSec: 240,
  /** Rows per second arriving, on average (64 rows over ~96 s). */
  rowsPerSec: 1.5,
  /** `availableNow` splits the backlog into batches of at most this many rows (the real split follows the source's rate limits). */
  availableNowMaxRows: 32,
} as const;

export interface Batch {
  id: string;
  n: number;
  /** Offsets: rows with from <= offset < to. */
  from: number;
  to: number;
  rowCount: number;
  /** Rows that pass the plan's filter and land in the sink. */
  kept: number;
  releaseSec: number;
  endSec: number;
  durationSec: number;
}

export interface BatchPlan {
  trigger: TriggerKind;
  batches: Batch[];
  /** availableNow: when the last batch ended and the belt stopped; null for the others. */
  drainedAtSec: number | null;
}

const durationOf = (rows: number): number => MODEL.batchOverheadSec + rows * MODEL.perRowSec;

/**
 * The micro-batches each trigger would release over the modelled arrivals (ORDER_ROWS). Timings are MODELLED; the rules are the documented ones.
 * `atSec` (availableNow only): when the query is started (default: after the last row has arrived).
 */
export function planBatches(trigger: TriggerKind, opts: { atSec?: number } = {}): BatchPlan {
  const rows = ORDER_ROWS;
  const last = rows[rows.length - 1].arriveSec;
  const batches: Batch[] = [];
  let next = 0;
  const push = (start: number, count: number) => {
    const from = rows[next].offset;
    const to = rows[next + count - 1].offset + 1;
    const dur = durationOf(count);
    batches.push({
      id: batchId(FIRST_BATCH + batches.length),
      n: FIRST_BATCH + batches.length,
      from,
      to,
      rowCount: count,
      kept: rows.slice(next, next + count).filter(keepRow).length,
      releaseSec: start,
      endSec: start + dur,
      durationSec: dur,
    });
    next += count;
    return start + dur;
  };
  const arrivedBy = (t: number) => rows.filter((r, i) => i >= next && r.arriveSec <= t).length;

  if (trigger === "availableNow") {
    let t = opts.atSec ?? last;
    for (let guard = 0; guard < 99 && arrivedBy(t) > 0; guard++) t = push(t, Math.min(arrivedBy(t), MODEL.availableNowMaxRows));
    return { trigger, batches, drainedAtSec: t };
  }
  const interval = TRIGGERS[trigger].intervalSec;
  let t = 0;
  for (let guard = 0; guard < 99 && next < rows.length; guard++) {
    if (interval) t = Math.ceil(t / interval - 1e-9) * interval;
    const n = arrivedBy(t);
    if (n === 0) {
      t = interval ? t + interval : rows[next].arriveSec;
      continue;
    }
    t = push(t, n);
  }
  return { trigger, batches, drainedAtSec: null };
}

/** A MODELLED shape of one StreamingQueryProgress (field names as documented; the numbers come from the model, not from a run). */
export function progressOf(b: Batch) {
  const ms = (s: number) => Math.round(s * 1000);
  return {
    name: QUERY_NAME,
    batchId: b.n,
    numInputRows: b.rowCount,
    inputRowsPerSecond: Number((b.rowCount / Math.max(b.durationSec, 1)).toFixed(1)),
    processedRowsPerSecond: Number((b.rowCount / b.durationSec).toFixed(1)),
    durationMs: { addBatch: ms(b.durationSec - 0.6), commitOffsets: 220, triggerExecution: ms(b.durationSec) },
    sources: [{ description: `DeltaSource[${SOURCE_TABLE}]`, startOffset: offsetLabel(b.from), endOffset: offsetLabel(b.to), numInputRows: b.rowCount }],
    sink: { description: `DeltaSink[${SINK_TABLE}]`, numOutputRows: b.kept },
  };
}

export const FRESHNESS_STEPS: readonly number[] = [5, 30, 60, 300, 900, 3600, 21600, 86400];

export interface LatencyCost {
  trigger: TriggerKind;
  mode: "always-on" | "scheduled";
  avgLatencySec: number;
  worstLatencySec: number;
  /** Cluster hours per day. */
  clusterHours: number;
  /** Relative to an always-on cluster (1 = 24 h). */
  costRel: number;
}

/**
 * MODELLED trade-off for a freshness target (seconds): up to 5 minutes an always-on stream (default trigger or processingTime), above it a
 * scheduled `availableNow` run every `freshnessSec` seconds that pays a cluster start-up each time. Constants are in MODEL.
 */
export function latencyCost(freshnessSec: number): LatencyCost {
  const proc = durationOf(MODEL.rowsPerSec * freshnessSec);
  if (freshnessSec <= 300) {
    return {
      trigger: freshnessSec <= 5 ? "default" : "processingTime",
      mode: "always-on",
      avgLatencySec: freshnessSec / 2 + proc,
      worstLatencySec: freshnessSec + proc,
      clusterHours: 24,
      costRel: 1,
    };
  }
  const busy = MODEL.startupSec + proc;
  const hours = Math.min(24, ((86400 / freshnessSec) * busy) / 3600);
  return { trigger: "availableNow", mode: "scheduled", avgLatencySec: freshnessSec / 2 + busy, worstLatencySec: freshnessSec + busy, clusterHours: hours, costRel: hours / 24 };
}

/** The query as the lessons print it (PySpark). The same plan for every trigger: only the trigger line changes. */
export function queryCode(trigger: TriggerKind = "default"): string[] {
  const t = TRIGGERS[trigger].code;
  return [
    `df = spark.readStream.table("${SOURCE_TABLE}")`,
    `(df.where("price > 0")`,
    `   .writeStream`,
    `   .option("checkpointLocation", "${CHECKPOINT_ROOT}")`,
    ...(t ? [`   ${t}`] : []),
    `   .toTable("${SINK_TABLE}"))`,
  ];
}

/* ── The checkpoint folder (06.02) ────────────────────────────────────────────────────────── */

export interface CheckpointEntry {
  path: string;
  kind: "dir" | "file";
  /** When it is written. */
  when: string;
  what: string;
}

/** The checkpoint layout of a Structured Streaming query (documented names; `state/` exists only for stateful queries). */
export const CHECKPOINT_TREE: readonly CheckpointEntry[] = [
  { path: "metadata", kind: "file", when: "once, at the first start", what: "The query's id (a UUID): the checkpoint belongs to exactly one query." },
  { path: "offsets/", kind: "dir", when: "before each batch runs", what: "One file per batch: the source offsets the batch will process (the write-ahead log)." },
  { path: "commits/", kind: "dir", when: "after each batch is done", what: "One file per batch: written once the batch's output is committed." },
  { path: "sources/", kind: "dir", when: "per source", what: "Source-specific metadata, one numbered folder per source." },
  { path: "state/", kind: "dir", when: "after each batch (stateful queries)", what: "State store files per operator and partition: the tally board's contents." },
];

/** The files a checkpoint holds once batches up to `lastCommitted` are done; `inFlight` adds `offsets/N+1` (planned, not yet committed). */
export function checkpointListing(lastCommitted: number, opts: { inFlight?: boolean; stateful?: boolean; window?: number } = {}): string[] {
  const keep = opts.window ?? 3;
  const from = Math.max(FIRST_BATCH - 1, lastCommitted - keep + 1);
  const nums = Array.from({ length: lastCommitted - from + 1 }, (_, i) => from + i);
  return [
    "metadata",
    ...nums.map((n) => `offsets/${n}`),
    ...(opts.inFlight ? [`offsets/${lastCommitted + 1}`] : []),
    ...nums.map((n) => `commits/${n}`),
    "sources/0/0",
    ...(opts.stateful ? [`state/0/0/${lastCommitted}.delta`] : []),
  ];
}

/** The SHAPE of `offsets/N`: a version line, a batch metadata line, then one offset per source (documented layout; values illustrative). */
export function offsetsFile(n: number): string[] {
  const batches = planBatches("default").batches;
  const b = batches.find((x) => x.n === n) ?? batches[0];
  return [
    "v1",
    '{"batchWatermarkMs":0,"batchTimestampMs":1796445600000}',
    `{"sourceVersion":1,"reservoirId":"${QUERY_ID.slice(0, 8)}-…","reservoirVersion":${b.to},"index":-1,"isStartingVersion":false}`,
  ];
}

/** The SHAPE of `commits/N` (documented layout). */
export const commitFile = (): string[] => ["v1", '{"nextBatchWatermarkMs":0}'];

/** The idempotent-write record a Delta sink stores in the table's transaction log for a batch (a `txn` action: query id + batch id as version). */
export const sinkTxn = (n: number): string => `{"txn":{"appId":"${QUERY_ID}","version":${n}}}`;

export interface ReplayableSource {
  id: "delta" | "files" | "kafka" | "socket";
  label: string;
  replayable: boolean;
  /** What an offset looks like for it (documented in kind; values illustrative). */
  offsetExample: string;
  note: string;
}

export const REPLAYABLE_SOURCES: readonly ReplayableSource[] = [
  { id: "delta", label: "Delta table", replayable: true, offsetExample: '{"reservoirVersion":212,"index":-1}', note: "Reads the table's commits: version by version." },
  { id: "files", label: "Files (Auto Loader or the file source)", replayable: true, offsetExample: '{"logOffset":7}', note: "Remembers which files each batch read." },
  { id: "kafka", label: "Kafka and Event Hubs", replayable: true, offsetExample: '{"orders":{"0":1250,"1":1198}}', note: "Offsets per topic partition: a restart reads the same range again." },
  { id: "socket", label: "Socket (testing only)", replayable: false, offsetExample: "none", note: "Cannot replay: the docs mark it as not fault-tolerant." },
];

/* ── Event time, windows, watermarks (06.03) ──────────────────────────────────────────────── */

/** Minutes are counted from 10:00 on the lesson's day. */
export const BASE_HOUR = 10;
export const clock = (min: number): string => `${pad(BASE_HOUR + Math.floor(min / 60))}:${pad(((min % 60) + 60) % 60)}`;

export interface EventRec {
  id: string;
  /** Event time: minutes after 10:00 (when the order happened). */
  eventMin: number;
  /** Processing: the micro-batch (1-based; shown as batchId(40 + n)) that first sees it. */
  batch: number;
}

const ev = (id: string, eventMin: number, batch: number): EventRec => ({ id, eventMin, batch });

/** Illustrative orders in processing order, three per batch; o11, o15 and o18 arrive late (their event time is older than what earlier batches already saw). */
export const EVENTS: readonly EventRec[] = [
  ev("o1", 1, 1), ev("o2", 3, 1), ev("o3", 4, 1),
  ev("o4", 6, 2), ev("o5", 2, 2), ev("o6", 8, 2),
  ev("o7", 7, 3), ev("o8", 11, 3), ev("o9", 9, 3),
  ev("o10", 13, 4), ev("o11", 3, 4), ev("o12", 12, 4),
  ev("o13", 16, 5), ev("o14", 14, 5), ev("o15", 8, 5),
  ev("o16", 19, 6), ev("o17", 17, 6), ev("o18", 4, 6),
  ev("o19", 22, 7), ev("o20", 21, 7), ev("o21", 24, 7),
];

export const batchOfEvent = (e: EventRec): string => batchId(FIRST_BATCH - 1 + e.batch);

/** How many minutes older than the newest event time seen in EARLIER batches an event is (0 = not late). */
export function lateness(id: string): number {
  const e = EVENTS.find((x) => x.id === id);
  if (!e) return 0;
  const seen = Math.max(-Infinity, ...EVENTS.filter((x) => x.batch < e.batch).map((x) => x.eventMin));
  return Math.max(0, seen - e.eventMin);
}

/** The deliberately late events (more than 5 minutes behind). */
export const LATE_IDS: readonly string[] = EVENTS.filter((e) => lateness(e.id) > 5).map((e) => e.id);

export type WindowId = "tumbling" | "sliding";

export interface WindowDef {
  id: WindowId;
  label: string;
  sizeMin: number;
  slideMin: number;
  /** The grouping as written in PySpark. */
  code: string;
}

export const WINDOWS: Record<WindowId, WindowDef> = {
  tumbling: { id: "tumbling", label: "Tumbling, 5 minutes", sizeMin: 5, slideMin: 5, code: 'window("order_ts", "5 minutes")' },
  sliding: { id: "sliding", label: "Sliding, 10 minutes every 5", sizeMin: 10, slideMin: 5, code: 'window("order_ts", "10 minutes", "5 minutes")' },
};

export interface TimeWindow {
  startMin: number;
  /** Exclusive. */
  endMin: number;
}

export const windowLabel = (w: TimeWindow): string => `${clock(w.startMin)}-${clock(w.endMin)}`;

/** The windows an event time falls into: one for tumbling, size / slide for sliding (start <= t < end), oldest first. */
export function windowsOf(eventMin: number, def: WindowDef = WINDOWS.tumbling): TimeWindow[] {
  const out: TimeWindow[] = [];
  for (let s = Math.floor(eventMin / def.slideMin) * def.slideMin; s > eventMin - def.sizeMin; s -= def.slideMin) if (s >= 0) out.push({ startMin: s, endMin: s + def.sizeMin });
  return out.reverse();
}

/** Every window of the definition that starts in [fromMin, toMin). */
export function allWindows(def: WindowDef, fromMin: number, toMin: number): TimeWindow[] {
  const out: TimeWindow[] = [];
  for (let s = fromMin; s < toMin; s += def.slideMin) out.push({ startMin: s, endMin: s + def.sizeMin });
  return out;
}

export interface DroppedEvent {
  id: string;
  /** The windows that were already closed (the event is dropped from them). */
  closed: TimeWindow[];
}

export interface ModelStep {
  /** 1-based batch number inside the lesson's timeline (shown as batchId(40 + n)). */
  n: number;
  id: string;
  /** The watermark in effect for THIS batch: the newest event time of EARLIER batches minus the delay (null without a watermark, or before any data). */
  wmMin: number | null;
  /** The watermark after this batch (what the next batch will use). */
  wmAfterMin: number | null;
  /** Events counted, each with the windows it was added to. */
  counted: { id: string; windows: TimeWindow[] }[];
  dropped: DroppedEvent[];
  /** The state store after the batch: open windows and their counts. */
  state: { window: TimeWindow; count: number }[];
  /** Windows finalized and removed from the state in this batch (their end <= the watermark in effect). */
  emitted: { window: TimeWindow; count: number }[];
}

export interface ModelRun {
  delayMin: number | null;
  def: WindowDef;
  steps: ModelStep[];
}

/**
 * MODELLED stateful aggregation (count of orders per window), following the documented rules: the watermark of a batch is the newest event time
 * seen in earlier batches minus the delay and never moves back; an event is dropped from a window whose end is at or before the watermark; such a
 * window is final: in append mode it is emitted and its state removed. `delayMin = null` means no watermark: nothing is ever dropped or removed.
 */
export function runModel(delayMin: number | null, def: WindowDef = WINDOWS.tumbling, events: readonly EventRec[] = EVENTS): ModelRun {
  const steps: ModelStep[] = [];
  const state = new Map<number, number>();
  let wm: number | null = null;
  let maxSeen = -Infinity;
  const nBatches = Math.max(...events.map((e) => e.batch));
  for (let n = 1; n <= nBatches; n++) {
    const inWm = delayMin === null ? null : wm;
    const arriving = events.filter((x) => x.batch === n);
    const counted: ModelStep["counted"] = [];
    const dropped: DroppedEvent[] = [];
    for (const e of arriving) {
      const ws = windowsOf(e.eventMin, def);
      const open = ws.filter((w) => inWm === null || w.endMin > inWm);
      const closed = ws.filter((w) => !open.includes(w));
      open.forEach((w) => state.set(w.startMin, (state.get(w.startMin) ?? 0) + 1));
      if (open.length) counted.push({ id: e.id, windows: open });
      if (closed.length) dropped.push({ id: e.id, closed });
    }
    const emitted: ModelStep["emitted"] = [];
    if (inWm !== null) {
      for (const [start, count] of [...state.entries()].sort((a, b) => a[0] - b[0])) {
        if (start + def.sizeMin <= inWm) {
          emitted.push({ window: { startMin: start, endMin: start + def.sizeMin }, count });
          state.delete(start);
        }
      }
    }
    maxSeen = Math.max(maxSeen, ...arriving.map((x) => x.eventMin));
    if (delayMin !== null) wm = Math.max(wm ?? -Infinity, maxSeen - delayMin);
    steps.push({
      n,
      id: batchId(FIRST_BATCH - 1 + n),
      wmMin: inWm,
      wmAfterMin: delayMin === null ? null : wm,
      counted,
      dropped,
      state: [...state.entries()].sort((a, b) => a[0] - b[0]).map(([s, count]) => ({ window: { startMin: s, endMin: s + def.sizeMin }, count })),
      emitted,
    });
  }
  return { delayMin, def, steps };
}

/**
 * MODELLED memory: state rows after `minutes` of event time when every window keeps one row per key. Without a watermark it grows without
 * bound; with one it stays near (delay + size) / slide windows. `keys` = distinct keys per window (illustrative).
 */
export function stateRowsGrowth(minutes: number, def: WindowDef, delayMin: number | null, keys = 4): number {
  const windows = Math.ceil(minutes / def.slideMin);
  const kept = delayMin === null ? windows : Math.min(windows, Math.ceil((delayMin + def.sizeMin) / def.slideMin));
  return kept * keys;
}

/* ── Stream-stream join (06.03): orders and shipments ─────────────────────────────────────── */

/** Both sides must be within this many minutes of each other to match (the join's time constraint, illustrative). */
export const JOIN_RANGE_MIN = 10;

export interface JoinRow {
  /** `o1001` or `s1001`. */
  id: string;
  side: "order" | "shipment";
  /** The join key: order_id. */
  key: number;
  eventMin: number;
  batch: number;
}

const jr = (side: JoinRow["side"], key: number, eventMin: number, batch: number): JoinRow => ({ id: `${side === "order" ? "o" : "s"}${key}`, side, key, eventMin, batch });

/** Orders (`contoso.bronze.orders`) and shipments (`contoso.bronze.shipments`) in processing order. Illustrative. */
export const JOIN_ROWS: readonly JoinRow[] = [
  jr("order", 1001, 0, 1), jr("order", 1002, 2, 1),
  jr("shipment", 1001, 3, 2), jr("order", 1003, 5, 2),
  jr("shipment", 1002, 6, 3), jr("order", 1004, 7, 3), jr("shipment", 1004, 9, 3),
  jr("shipment", 1005, 12, 4),
  jr("order", 1005, 11, 5), jr("order", 1006, 13, 5),
  jr("order", 1007, 29, 8),
  jr("shipment", 1006, 31, 9), jr("order", 1008, 30, 9),
  jr("order", 1009, 41, 10),
];

export type JoinRowState = "pending" | "waiting" | "matched" | "expired";

export interface JoinStep {
  n: number;
  id: string;
  /** The watermark in effect for this batch (newest event time of earlier batches minus the delay). */
  wmMin: number | null;
  states: Record<string, JoinRowState>;
  /** Keys matched in this batch. */
  matched: number[];
}

export interface JoinRun {
  delayMin: number;
  rangeMin: number;
  steps: JoinStep[];
}

/**
 * MODELLED inner join of two streams on `key` with the time constraint |event time difference| <= rangeMin. Each side buffers its rows in state
 * until the partner arrives; a row is dropped from state (expired) once the watermark passes its event time plus the range.
 */
export function runJoin(delayMin: number, rangeMin: number = JOIN_RANGE_MIN): JoinRun {
  const nBatches = Math.max(...JOIN_ROWS.map((r) => r.batch));
  const steps: JoinStep[] = [];
  const state: Record<string, JoinRowState> = Object.fromEntries(JOIN_ROWS.map((r) => [r.id, "pending" as JoinRowState]));
  let wm: number | null = null;
  let maxSeen = -Infinity;
  for (let n = 1; n <= nBatches; n++) {
    const inWm = wm;
    const arriving = JOIN_ROWS.filter((r) => r.batch === n);
    arriving.forEach((r) => (state[r.id] = "waiting"));
    const matched: number[] = [];
    for (const r of arriving) {
      const partner = JOIN_ROWS.find((p) => p.key === r.key && p.side !== r.side && state[p.id] === "waiting" && Math.abs(p.eventMin - r.eventMin) <= rangeMin);
      if (partner && state[r.id] === "waiting") {
        state[r.id] = "matched";
        state[partner.id] = "matched";
        matched.push(r.key);
      }
    }
    if (inWm !== null) {
      for (const r of JOIN_ROWS) if (state[r.id] === "waiting" && r.eventMin + rangeMin < inWm) state[r.id] = "expired";
    }
    maxSeen = Math.max(maxSeen, ...arriving.map((r) => r.eventMin));
    wm = Math.max(wm ?? -Infinity, maxSeen - delayMin);
    steps.push({ n, id: batchId(FIRST_BATCH - 1 + n), wmMin: inWm, states: { ...state }, matched: [...new Set(matched)] });
  }
  return { delayMin, rangeMin, steps };
}
