import { artifact, ENGINE, type ModeRun, type ProgressEntry } from "../stream-artifacts";
import { FRESHNESS_STEPS, MODEL, latencyCost, type LatencyCost, type TrayStop } from "../conveyor-hall";
import type { MaxFiles, OutMode, QueryKind, ReportId, RunWho, TriggerId } from "./store";

/*
 * Lesson 06.01's data and timing. REAL: every batch id, offset, row count and output count comes from `../stream-artifacts` (Apache Spark
 * ENGINE.spark, local mode, JSON files into a folder, a count-and-sum by region): the five trigger reports, `batch-vs-streaming` and
 * `output-modes`. DOCUMENTED: the trigger and output-mode rules (Apache Spark docs). MODELLED / ILLUSTRATIVE: the pace of the trays, the file
 * arrival times of the default and interval triggers, and the latency / cost numbers of step 6 (constants of the kit's `MODEL`, invented).
 */

export const SPARK = ENGINE.spark;
export const FILE_ROWS = 24;
export const QUERY_SQL = artifact("batch-vs-streaming").query;
export const SOURCE_NOTE = `captured from a real run of open-source Apache Spark ${SPARK} on a laptop; Databricks prints more detail`;

/* ── Real batches (progress reports) ──────────────────────────────────────────────────────── */

export interface RealBatch {
  /** `batchId` */
  id: number;
  /** `numInputRows` */
  rows: number;
  /** `sink.numOutputRows` */
  out: number;
  /** `sources[0].startOffset` as the file source's `logOffset` (null = nothing read yet). */
  start: number | null;
  /** `sources[0].endOffset` */
  end: number;
  /** `durationMs.triggerExecution` */
  ms: number;
  raw: string;
}

const offsetOf = (text: string | null): number | null => (text === null ? null : (JSON.parse(text) as { logOffset: number }).logOffset);

/** The data batches of a trigger run (the engine also reports an idle, empty heartbeat before the first file: left out). */
const batchesOf = (events: readonly ProgressEntry[]): RealBatch[] =>
  events
    .filter((e) => e.summary.numInputRows > 0)
    .map((e) => {
      const s = e.summary;
      const src = s.sources[0];
      return { id: s.batchId, rows: s.numInputRows, out: s.sink.numOutputRows ?? 0, start: offsetOf(src.startOffset), end: offsetOf(src.endOffset) ?? 0, ms: s.durationMs.triggerExecution ?? 0, raw: e.raw };
    });

export const RUNS = {
  default: batchesOf(artifact("progress-default").events),
  now: batchesOf(artifact("progress-available-now").events),
  max: batchesOf(artifact("progress-available-now-max-files").events),
  again: batchesOf(artifact("progress-available-now-incremental").events),
} as const;

export const BACKLOG_FILES = artifact("progress-available-now").files.length;
export const NEW_FILES = artifact("progress-available-now-incremental").files.length;

/** The reports step 7 opens: one batch of each real run. */
export const REPORTS: Record<ReportId, { label: string; tab: string; batch: RealBatch; what: string }> = {
  default: { label: "Default", tab: "Default trigger · batch 2", batch: RUNS.default[2], what: "default trigger, one file per batch" },
  now: { label: "Drain", tab: "availableNow · batch 0", batch: RUNS.now[0], what: "availableNow over a backlog of 6 files" },
  max: { label: "Drain · 2", tab: "availableNow, 2 files per batch · batch 1", batch: RUNS.max[1], what: "availableNow with maxFilesPerTrigger = 2" },
};
export const REPORT_ORDER: readonly ReportId[] = ["default", "now", "max"];

/* ── Batch vs streaming (step 1) ──────────────────────────────────────────────────────────── */

export const BVS = artifact("batch-vs-streaming");
export const BVS_ROWS = BVS.files.reduce((s, f) => s + f.rows, 0);

/* ── Output modes (step 4) ────────────────────────────────────────────────────────────────── */

const MODES = artifact("output-modes");
export const MODE_INPUTS = MODES.inputs;

/** The captured run for a query and an output mode, or null when that combination was not captured. */
export const modeRun = (q: QueryKind, m: OutMode): ModeRun | null => MODES.runs.find((r) => r.stateless === (q === "filter") && r.mode === m) ?? null;

export type ModeVerdict = "captured" | "refused" | "documented-ok" | "documented-no";
/** What happens: the captured run, the engine's refusal, or the docs' rule where nothing was captured. */
export function verdictOf(q: QueryKind, m: OutMode): ModeVerdict {
  const run = modeRun(q, m);
  if (run) return run.error ? "refused" : "captured";
  return q === "filter" && m === "update" ? "documented-ok" : "documented-no";
}

/** The documented rule for the query type (Apache Spark docs, compatibility matrix). */
export const MODE_RULE: Record<QueryKind, string> = {
  count: "Aggregation without a watermark: Update and Complete. Append is not supported, because the counts can still change.",
  filter: "Select, where and filter only: Append and Update. Complete is not supported, because the whole input would have to be kept.",
};

/* ── The tray's journey (steps 1, 3, 4, 5, 7) ─────────────────────────────────────────────── */

/** Pace of the picture in ms (MODELLED: a real batch is not this slow). */
export const LEG = 300;
export const GATE_MS = 160;
export const DWELL = 220;
export const SINK_MS = 900;
export const WAIT = 700;
/** From the gate opening to the result landing in the sink. */
export const CYCLE = 5 * LEG + GATE_MS + 3 * DWELL;

export interface TrayPlan {
  /** The number printed on the tray (`B2`), or null with a label. */
  n: number;
  rows: number;
  /** Playhead ms at which the gate opens for it. */
  t0: number;
  label?: string;
  /** Crates it adds to the silver table. */
  crates?: number;
}

export interface Dwell {
  stop: TrayStop;
  t0: number;
  t1: number;
  /** The workstation working on it (0-2), or null. */
  active: number | null;
}

export interface Journey {
  legs: { from: TrayStop; to: TrayStop; t0: number; t1: number }[];
  dwells: Dwell[];
  openAt: number;
  closeAt: number;
  arriveAt: number;
}

const STOPS: TrayStop[] = ["form", "gate", "line0", "line1", "line2", "sink"];

/** Where and when a tray stands: planned before the gate, through it, one workstation at a time, then committed in the sink. */
export function journey(t0: number): Journey {
  const legs: Journey["legs"] = [];
  const dwells: Dwell[] = [{ stop: "form", t0: t0 - WAIT, t1: t0, active: null }];
  let t = t0;
  for (let i = 1; i < STOPS.length; i++) {
    legs.push({ from: STOPS[i - 1], to: STOPS[i], t0: t, t1: t + LEG });
    t += LEG;
    if (i < STOPS.length - 1) {
      const d = i === 1 ? GATE_MS : DWELL;
      dwells.push({ stop: STOPS[i], t0: t, t1: t + d, active: i >= 2 ? i - 2 : null });
      t += d;
    }
  }
  dwells.push({ stop: "sink", t0: t, t1: t + SINK_MS, active: null });
  return { legs, dwells, openAt: t0, closeAt: t0 + LEG + GATE_MS, arriveAt: t };
}

/** Slips drawn on a tray (0-6) for a row count. */
export const slipsOf = (rows: number): number => Math.min(6, Math.max(1, Math.ceil(rows / 6)));

/* ── Triggers (step 5) ────────────────────────────────────────────────────────────────────── */

export const LEAD = 900;
/** Interval of the picture's `processingTime` (stands for 1 minute: ILLUSTRATIVE). */
export const TICK = 3000;
/** ILLUSTRATIVE file arrival times for the default and interval triggers (file 0 is there at the start; files 1 and 2 land inside one interval). */
export const ARRIVALS = [LEAD, 3000, 3600, 6000] as const;

export interface PlanBatch {
  n: number;
  rows: number;
  files: number;
  t0: number;
  start: number | null;
  end: number;
}

export interface TriggerPlan {
  batches: PlanBatch[];
  /** When files land (ms), for the timeline. */
  arrivals: readonly number[];
  /** Interval ticks (ms), interval only. */
  ticks: readonly number[];
  /** Files already in the table when the query starts (availableNow). */
  backlog: number;
  /** Batches already done before this run: the logbook and the silver table start with them. */
  seeded: number;
  /** When availableNow has nothing left and the belt stops, or null. */
  drainedAt: number | null;
  /** The real run behind the numbers, or a statement that it is modelled. */
  basis: string;
}

/** Schedule the default and interval triggers over the illustrative arrivals (the documented rules). */
function livePlan(kind: "default" | "interval"): TriggerPlan {
  const batches: PlanBatch[] = [];
  const ticks: number[] = [];
  let next = 0;
  let free = 0;
  let offset = 0;
  const take = (t: number) => {
    let n = 0;
    while (next < ARRIVALS.length && ARRIVALS[next] <= t) {
      next++;
      n++;
    }
    return n;
  };
  for (let guard = 0; guard < 30 && next < ARRIVALS.length; guard++) {
    let t: number;
    if (kind === "default") t = Math.max(free, ARRIVALS[next]);
    else {
      const k = Math.ceil((Math.max(free, ARRIVALS[next]) - LEAD) / TICK - 1e-9);
      t = LEAD + Math.max(0, k) * TICK;
      for (let x = LEAD; x <= t; x += TICK) if (!ticks.includes(x)) ticks.push(x);
    }
    const files = take(t);
    if (files === 0) continue;
    batches.push({ n: batches.length, rows: files * FILE_ROWS, files, t0: t, start: offset === 0 ? null : offset - 1, end: offset + files - 1 });
    offset += files;
    free = t + CYCLE;
  }
  if (kind === "interval") for (let x = LEAD; x <= free + TICK; x += TICK) if (!ticks.includes(x)) ticks.push(x);
  return { batches, arrivals: ARRIVALS, ticks: ticks.sort((a, b) => a - b), backlog: 0, seeded: 0, drainedAt: null, basis: "modelled: the documented rule over illustrative arrival times" };
}

/** The availableNow runs: the real batches of the captured runs, one after the other, then the belt stops (DRAINED). */
function drainPlan(max: MaxFiles, again: boolean): TriggerPlan {
  const real = again ? RUNS.again : max === "2" ? RUNS.max : RUNS.now;
  const batches = real.map((b, i): PlanBatch => ({ n: b.id, rows: b.rows, files: b.rows / FILE_ROWS, t0: LEAD + i * CYCLE, start: b.start, end: b.end }));
  const last = batches[batches.length - 1].t0 + CYCLE;
  return {
    batches,
    arrivals: [],
    ticks: [],
    backlog: again ? NEW_FILES : BACKLOG_FILES,
    seeded: again ? RUNS.max.length : 0,
    drainedAt: last,
    basis: again ? "captured: availableNow on the same checkpoint after 3 more files" : max === "2" ? "captured: availableNow with maxFilesPerTrigger = 2" : "captured: availableNow, default options",
  };
}

export const planOf = (trigger: TriggerId, max: MaxFiles, again: boolean): TriggerPlan => (trigger === "now" ? drainPlan(max, again && max === "2") : livePlan(trigger));

/* ── Trade-off (step 6) ───────────────────────────────────────────────────────────────────── */

export const FRESH = FRESHNESS_STEPS;
export const SECONDS_PER_DAY = 86400;

export interface Trade extends LatencyCost {
  /** Runs per day of a scheduled query (0 for an always-on one). */
  runs: number;
  /** Seconds a cluster is up per run (a scheduled run: start-up plus the work). */
  busySec: number;
}

const batchSec = (rows: number) => MODEL.batchOverheadSec + rows * 0.02;

/** MODELLED. `fit` = the kit's rule (always-on up to 5 minutes, a scheduled availableNow run above); `always` keeps a stream on at any target. */
export function tradeOf(freshIdx: number, who: RunWho): Trade {
  const f = FRESH[freshIdx];
  const fit = latencyCost(f);
  if (who === "fit" || fit.mode === "always-on") {
    const busy = fit.mode === "scheduled" ? MODEL.startupSec + batchSec(MODEL.rowsPerSec * f) : 0;
    return { ...fit, runs: fit.mode === "scheduled" ? SECONDS_PER_DAY / f : 0, busySec: busy };
  }
  const proc = batchSec(MODEL.rowsPerSec * f);
  return { trigger: "processingTime", mode: "always-on", avgLatencySec: f / 2 + proc, worstLatencySec: f + proc, clusterHours: 24, costRel: 1, runs: 0, busySec: 0 };
}

export function fmtDur(sec: number): string {
  if (sec < 90) return `${Math.round(sec)} s`;
  if (sec < 5400) return `${Math.round(sec / 60)} min`;
  return `${(sec / 3600).toFixed(1)} h`;
}
export const fmtFresh = (sec: number): string => (sec < 60 ? `${sec} s` : sec < 3600 ? `${sec / 60} min` : `${sec / 3600} h`);
export const fmtHours = (h: number): string => (h < 1 ? `${(h * 60).toFixed(0)} min` : `${h.toFixed(h < 10 ? 1 : 0)} h`);
export const fmtPct = (x: number): string => `${(x * 100).toFixed(x < 0.1 ? 1 : 0)}%`;
