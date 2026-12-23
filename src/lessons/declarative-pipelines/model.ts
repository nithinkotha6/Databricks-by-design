import {
  BRONZE_ID,
  eventLogOf,
  eventRowOf,
  GOLD_ID,
  inferGraph,
  modeModel,
  PIPELINE_DEFS,
  refreshWork,
  SILVER_ID,
  updateTimeline,
  VIEW_DEF,
  type DatasetDef,
  type EventRow,
  type PipelineGraph,
} from "../pipeline-line";
import { capturedUpdate, linesOf, rowOf, textOf, toneOf, type CapLine } from "./captured";
import type { DatasetPick, FailMode, RefreshPick, RunMode, RunsPerDay } from "./store";

/*
 * Lesson 09.01 data and pure functions. Real: the captured update lines (./captured.ts). From the docs: dataset kinds, update states, retry and
 * mode facts (via ../pipeline-line). MODELLED or ILLUSTRATIVE (said so on screen): the hand-written runbook, every duration, the event-log
 * values, compute hours, freshness and rows per refresh.
 */

/* ── Step 1: the imperative runbook (ILLUSTRATIVE) ────────────────────────────────────────── */

export type RunbookAt = "panel" | "intake" | "bronze" | "flow0" | "silver" | "flow1";

export interface RunbookStep {
  id: string;
  /** What you write, on the runbook card. */
  text: string;
  at: RunbookAt;
  factory: string[];
  technical: string[];
}

/** The steps someone writes by hand to run the three tables in order (illustrative: a count for the before/after, not a measurement). */
export const RUNBOOK: readonly RunbookStep[] = [
  { id: "start", text: "Start the cluster", at: "panel", factory: ["YOU START THE COMPUTE", "A STEP YOU WRITE"], technical: ["Start the cluster", "a step you write"] },
  { id: "load", text: "Load the new files into bronze", at: "intake", factory: ["YOU LOAD THE FILES", "AND TRACK WHICH ARE NEW"], technical: ["Load new files", "you track which are new"] },
  { id: "ckpt1", text: "Keep bronze's checkpoint", at: "bronze", factory: ["YOU KEEP THE CHECKPOINT", "A PATH YOU CHOOSE"], technical: ["Checkpoint location", "a path you choose and keep"] },
  { id: "order1", text: "Run silver after bronze", at: "flow0", factory: ["YOU WIRE THE ORDER", "SILVER WAITS FOR BRONZE"], technical: ["Dependency", "silver runs after bronze"] },
  { id: "ckpt2", text: "Keep silver's checkpoint", at: "silver", factory: ["YOU KEEP THE CHECKPOINT", "ONE PER STREAMING TABLE"], technical: ["Checkpoint location", "one per streaming table"] },
  { id: "order2", text: "Refresh gold after silver", at: "flow1", factory: ["YOU WIRE THE ORDER", "GOLD WAITS FOR SILVER"], technical: ["Dependency", "gold runs after silver"] },
  { id: "retry", text: "Write the retry rule", at: "silver", factory: ["YOU WRITE THE RETRY RULE", "AND WHAT FAILS NEXT"], technical: ["Retry and failure rule", "what happens after a failure"] },
  { id: "stop", text: "Stop the cluster", at: "panel", factory: ["YOU STOP THE COMPUTE", "A STEP YOU WRITE"], technical: ["Stop the cluster", "a step you write"] },
];

/** The arrows you have drawn after `wired` steps: load (2), silver after bronze (4), gold after silver (6). */
export const arrowsWired = (wired: number): number => [2, 4, 6].filter((n) => wired >= n).length;

export const HAND_STEPS = RUNBOOK.length;
export const DECLARED = PIPELINE_DEFS.length;

/* ── Datasets ─────────────────────────────────────────────────────────────────────────────── */

export const defOf = (id: string): DatasetDef | undefined => [...PIPELINE_DEFS, VIEW_DEF].find((d) => d.id === id);

export const DATASET_DEF: Record<DatasetPick, DatasetDef> = {
  bronze: PIPELINE_DEFS[0] as DatasetDef,
  silver: PIPELINE_DEFS[1] as DatasetDef,
  gold: PIPELINE_DEFS[2] as DatasetDef,
  view: VIEW_DEF,
};

export const DROP_LABEL: Record<string, string> = { [BRONZE_ID]: "bronze", [SILVER_ID]: "silver", [GOLD_ID]: "gold" };
export const DROP_SHORT: Record<string, string> = { [BRONZE_ID]: "Bronze", [SILVER_ID]: "Silver", [GOLD_ID]: "Gold" };

/** The graph inferred from whatever has been dropped so far (the order dropped does not matter). */
export const graphOf = (dropped: readonly string[]): PipelineGraph => inferGraph(dropped.flatMap((id) => defOf(id) ?? []));

export const FULL_GRAPH: PipelineGraph = inferGraph([...PIPELINE_DEFS, VIEW_DEF]);

/** The lines of a definition's SQL that carry its reference (highlighted in the card). */
export const refLine = (sql: string): number => sql.split("\n").findIndex((l) => /\bFROM\b/i.test(l));

/* ── Step 4: the update (MODELLED durations, PLACEHOLDER event-log values) ────────────────── */

export const START = 1000;
export const UPDATE_TL = updateTimeline(PIPELINE_DEFS);
export const UPDATE_LOG = eventLogOf(UPDATE_TL);
export const UPDATE_ROWS: readonly EventRow[] = UPDATE_LOG.map(eventRowOf);
export const UPDATE_END = START + UPDATE_TL.total;

/* ── Step 6: the failing flow ─────────────────────────────────────────────────────────────── */

export const FAIL_GAP = 650;
export const FAIL_START = 900;

export interface ScriptEvent {
  t: number;
  flow: string;
  status: string;
  detail: string;
  row: EventRow;
}

const modelled = (flow: string, status: string, detail = ""): CapLine => ({ time: "modelled", flow, status, detail });

/** The modelled variant: the silver flow fails once, the retry succeeds (the documented default allows two retries). */
const ONCE: readonly CapLine[] = [
  modelled("bronze_orders", "STARTING"),
  modelled("bronze_orders", "RUNNING"),
  modelled("bronze_orders", "COMPLETED"),
  modelled("silver_orders", "STARTING"),
  modelled("silver_orders", "RUNNING"),
  modelled("silver_orders", "FAILED", "retryable error, will run again"),
  modelled("silver_orders", "STARTING"),
  modelled("silver_orders", "RUNNING"),
  modelled("silver_orders", "COMPLETED"),
  modelled("gold_region_sales", "STARTING"),
  modelled("gold_region_sales", "RUNNING"),
  modelled("gold_region_sales", "COMPLETED"),
];

const toScript = (lines: readonly CapLine[]): ScriptEvent[] =>
  lines.map((l, i) => ({ t: FAIL_START + i * FAIL_GAP, flow: l.flow ?? "run", status: l.status, detail: l.detail, row: l.time === "modelled" ? { id: `mod-${i}`, text: `modelled ${textOf({ ...l, time: "" }).trim()}`, tone: toneOf(l) } : rowOf(l, i) }));

/** The lines of the CAPTURED "silver fails" update (the engine's own text), or the modelled variant. */
export const failScript = (mode: FailMode): ScriptEvent[] => {
  if (mode === "once") return toScript(ONCE);
  const lines = linesOf(capturedUpdate("silver-fails"));
  return toScript(lines);
};

export const scriptEnd = (events: readonly ScriptEvent[]): number => (events.length ? (events[events.length - 1] as ScriptEvent).t + 1200 : FAIL_START + 1200);

export interface FlowRun {
  status: string;
  /** STARTING lines printed so far: the attempt the flow is on. */
  starts: number;
  /** FAILED lines printed so far. */
  failures: number;
  /** The last FAILED line said the flow will not be restarted. */
  final: boolean;
  skipped: boolean;
}

export function runAt(events: readonly ScriptEvent[], now: number): Record<string, FlowRun> {
  const out: Record<string, FlowRun> = {};
  for (const e of events) {
    if (e.t > now) break;
    const r = out[e.flow] ?? { status: "QUEUED", starts: 0, failures: 0, final: false, skipped: false };
    r.status = e.status;
    if (e.status === "STARTING") r.starts += 1;
    if (e.status === "FAILED") {
      r.failures += 1;
      if (/will not be restarted/.test(e.detail)) r.final = true;
    }
    if (e.status === "SKIPPED") r.skipped = true;
    out[e.flow] = r;
  }
  return out;
}

/** The documented default: `pipelines.maxFlowRetryAttempts` is 2, so a flow gets three attempts counting the first. */
export const ATTEMPTS_ALLOWED = 3;

/* ── Step 7: triggered vs continuous, incremental vs full (MODELLED, ILLUSTRATIVE) ────────── */

export const UPDATE_MIN = 6;
export const INTERVAL_SEC = 30;
export const SILVER_ROWS = 12480;
export const CHANGED_ROWS = 240;

export interface Tradeoff {
  computeHours: number;
  freshnessMin: number;
  rows: number;
}

export function tradeoff(mode: RunMode, runs: RunsPerDay, refresh: RefreshPick): Tradeoff {
  const m = modeModel(mode, { runsPerDay: Number(runs), updateMin: UPDATE_MIN, intervalSec: INTERVAL_SEC });
  return { computeHours: m.computeHours, freshnessMin: m.freshnessMin, rows: refreshWork(SILVER_ROWS, CHANGED_ROWS, refresh) };
}

export const fmtHours = (h: number): string => `${Math.round(h * 10) / 10} h`;
export const fmtMin = (m: number): string => (m < 1 ? `${Math.round(m * 60)} s` : `${Math.round(m * 10) / 10} min`);
export const fmtRows = (n: number): string => n.toLocaleString("en-US");
