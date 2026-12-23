import { backfillScope, CHAIN_NODES, factoryState, fmtMs, STORY, type ChainNodeId, type FactoryState, type FixId } from "../repair-bay";
import { schemaCase, schemaMismatch } from "../repair-artifacts";
import { lineageNode } from "../security-office/estate";
import { skewStrategy, stageDurationVsBaseline, type SkewStrategyKey } from "../tuning-artifacts";

/*
 * Lesson 14.05 · the 2 a.m. Incident Drill: the lesson's own data and pure rules, on top of the Repair Bay estate (../repair-bay/estate.ts: STORY, CHAIN_NODES, FIXES, chainState,
 * factoryState, RCA_FIELDS, rcaProgress, backfillScope). REAL: the schema-mismatch error text (../repair-artifacts, Delta Lake 4.0.0 on Spark 4.0.1, local mode) and the skew numbers
 * (../tuning-artifacts, the 11.04 capture). DOCUMENTED SHAPE with placeholder values: the job run history, the pipeline event log, the lineage rows, `system.billing.usage`.
 * ILLUSTRATIVE: every name, time, DBU figure and count of the story; MODELLED: the "Workers" result of step 8.
 */

export const ALL_FIXES: readonly FixId[] = ["evolve-schema", "repair-run", "skew-fix", "stop-cluster"];

/** The fixes already applied when a step opens. */
export function fixedAtEntry(n: number): FixId[] {
  if (n <= 5) return [];
  if (n <= 8) return ["evolve-schema", "repair-run"];
  if (n === 9) return ["evolve-schema", "repair-run", "skew-fix"];
  return [...ALL_FIXES];
}

/** The factory strip for a step: the clues found so far decide what is visible in steps 1 and 2; the idle cluster's bill stays hidden until step 9. */
export function stripOf(n: number, fixed: readonly FixId[], found: readonly string[]): FactoryState {
  if (n <= 2) return { dock: found.includes("event-log") ? "failed" : "ok", tower: found.includes("run-history") ? "failed" : "ok", line: "ok", counter: "failed", dashboard: "stale", bill: "normal" };
  const s = factoryState(fixed);
  const bill: FactoryState["bill"] = n === 9 && !fixed.includes("stop-cluster") ? "spike" : "normal";
  return { ...s, bill };
}

/** The fixes after a step-5 action: evolve and restart restore the dock, a repair run restores the tower. */
export function fixedFrom(evolved: boolean, restarted: boolean, repaired: boolean): FixId[] {
  return [...(evolved && restarted ? (["evolve-schema"] as const) : []), ...(repaired ? (["repair-run"] as const) : [])];
}

export const stationOfNode = (id: ChainNodeId) => CHAIN_NODES.find((n) => n.id === id)?.station ?? "dock";

/* ── Step 2: the clues ─────────────────────────────────────────────────────────────────────── */

export const DOC_SHAPE = "shape from the Azure Databricks docs; values are placeholders";

export interface RunTaskRow {
  id: string;
  task: string;
  status: string;
  attempt: string;
  /** The first failure of the run: the one clue to pick. */
  first?: boolean;
}

export const RUN_TASKS: readonly RunTaskRow[] = [
  { id: "t1", task: "ingest_landing", status: "Failed", attempt: "3 (the last of 2 retries)", first: true },
  { id: "t2", task: "bronze_to_silver", status: "Upstream failed", attempt: "not started" },
  { id: "t3", task: "dq_check", status: "Upstream failed", attempt: "not started" },
  { id: "t4", task: "silver_to_gold", status: "Upstream failed", attempt: "not started" },
  { id: "t5", task: "refresh_views", status: "Upstream failed", attempt: "not started" },
];

export const RUN_ATTEMPTS = ["attempt 1 failed 00:43", "attempt 2 failed 00:50", "attempt 3 failed 01:00 (retries used up)"] as const;

export interface RunRow {
  start: string;
  status: string;
  duration: string;
}

export const RUNS: readonly RunRow[] = [
  { start: "tonight 00:30", status: "Failed", duration: "30 min" },
  { start: "yesterday 00:30", status: "Succeeded", duration: "34 min" },
  { start: "2 days ago 00:30", status: "Succeeded", duration: "33 min" },
];

export interface EventRowData {
  id: string;
  time: string;
  type: string;
  level: "INFO" | "ERROR";
  message: string;
  /** The earliest error: the first failure of the log. */
  first?: boolean;
}

const NEW_COL = STORY.newColumn;

export const EVENT_ROWS: readonly EventRowData[] = [
  { id: "e0", time: "00:42:30", type: "flow_progress", level: "INFO", message: "bronze.orders RUNNING: reading orders_20261204_0004.json" },
  { id: "e1", time: "00:43:07", type: "flow_progress", level: "ERROR", message: `bronze.orders FAILED: [UNKNOWN_FIELD_EXCEPTION] Encountered unknown field(s) during parsing: ${NEW_COL}`, first: true },
  { id: "e2", time: "00:43:08", type: "update_progress", level: "ERROR", message: "update FAILED" },
  { id: "e3", time: "00:50:19", type: "flow_progress", level: "ERROR", message: "retry: the write into bronze.orders was refused: schema mismatch (the captured text is on the third tab)" },
  { id: "e4", time: "01:00:21", type: "update_progress", level: "ERROR", message: "update FAILED again: retries used up" },
];

/** The short rows printed by the event roll in the scene. */
export const ROLL_ROWS = EVENT_ROWS.map((e) => ({ id: e.id, text: `${e.time.slice(0, 5)} ${e.type.replace("_progress", "")} ${e.level === "ERROR" ? "FAILED" : "RUNNING"}`, tone: e.level === "ERROR" ? ("error" as const) : ("info" as const) }));

const cap = schemaCase("appendNewColumn");
const capMeta = schemaMismatch().meta;
export const CAPTURED_ERROR = {
  message: cap.error?.message ?? "",
  errorClass: cap.error?.errorClass ?? "",
  provenance: `captured from a real run of Delta Lake ${capMeta.deltaVersion} on Apache Spark ${capMeta.sparkVersion} (local mode, one laptop): 1,000 invented rows, appended from a source with an extra column called channel. Ours is ${NEW_COL}. A Databricks run prints more detail and may name the error class differently.`,
  fixLine: "mergeSchema = true on the write: the table gains the column, and the rows written before it read NULL",
  nullRows: schemaCase("appendNewColumnMergeSchema").nullChannelRowsAfter ?? 0,
};

/* ── Step 6: lineage ───────────────────────────────────────────────────────────────────────── */

export interface LineageRowData {
  id: string;
  source: string;
  target: string;
  entity: string;
  /** A table holds data: it needs the missing window reloaded. A view or a dashboard follows by itself. */
  needsBackfill: boolean;
}

const SCOPE = backfillScope("t_bronze_orders");
export const LINEAGE_ROWS: readonly LineageRowData[] = SCOPE.map((n, i) => {
  const prev = i === 0 ? "t_bronze_orders" : SCOPE[i - 1].id;
  const kind = lineageNode(n.id)?.kind;
  return {
    id: n.id,
    source: lineageNode(prev)?.label ?? prev,
    target: n.full ?? n.label,
    entity: kind === "table" ? "NOTEBOOK / PIPELINE" : kind === "view" ? "VIEW" : "DASHBOARD",
    needsBackfill: kind === "table",
  };
});
export const TABLES_TO_RELOAD = LINEAGE_ROWS.filter((r) => r.needsBackfill).length;

/* ── Steps 7 and 8: the backfill's skew ────────────────────────────────────────────────────── */

export type SkewFixId = "aqe" | "null" | "workers";

export interface SkewFixDef {
  id: SkewFixId;
  label: string;
  title: string;
  key: SkewStrategyKey | null;
  how: string;
}

export const SKEW_FIXES: readonly SkewFixDef[] = [
  { id: "aqe", label: "AQE skew", title: "AQE skew join", key: "aqe-skew-join", how: "AQE splits the skewed partition into smaller tasks" },
  { id: "null", label: "Split NULL", title: "Split the NULL keys off", key: "filter-null", how: "NULL keys take their own path; customer 777 stays in the join" },
  { id: "workers", label: "Workers", title: "Add more workers", key: null, how: "more machines, the same partitions" },
];

export interface SkewResult {
  tasks: number;
  longestMs: number;
  medianMs: number;
  /** Max ÷ median task time. */
  ratio: number;
  spilled: number;
  /** Stage time relative to the baseline (laptop timing: shown as a ratio). */
  stageVs: number;
  basis: "captured" | "modelled";
  /** No task far above the median: what the Spark UI check looks for. */
  ok: boolean;
}

const base = skewStrategy("baseline");
export const BASELINE_SKEW: SkewResult = { tasks: base.numTasks, longestMs: base.maxTaskMs, medianMs: base.medianTaskMs, ratio: base.maxOverMedianMs, spilled: base.tasksThatSpilled, stageVs: 1, basis: "captured", ok: false };
/** The index of the captured slowest task (it is also the one that spilled). */
export const HOT_TASK = base.tasks[0].index;

export function skewResult(id: SkewFixId | null): SkewResult {
  const def = SKEW_FIXES.find((f) => f.id === id);
  if (!def || !def.key) return { ...BASELINE_SKEW, basis: "modelled" };
  const s = skewStrategy(def.key);
  return { tasks: s.numTasks, longestMs: s.maxTaskMs, medianMs: s.medianTaskMs, ratio: s.maxOverMedianMs, spilled: s.tasksThatSpilled, stageVs: stageDurationVsBaseline(def.key), basis: "captured", ok: s.maxOverMedianMs <= 2 };
}

export const ratioText = (v: number): string => `${v.toFixed(1)}×`;
export const fmtLong = (ms: number): string => fmtMs(ms);

/* ── Step 9: the bill ──────────────────────────────────────────────────────────────────────── */

export const CLUSTER_ID = "1206-021533-aq7vd2kz";
export const CLUSTER_NAME = "ad-hoc-investigation";
export const IDLE_DBU_PER_HOUR = 8.8;

export interface UsageDay {
  date: string;
  dbu: number;
  note: string;
}

/** ILLUSTRATIVE: the cluster was left running from 16:00 on 5 December, at 8.8 DBU an hour. */
export const USAGE_DAYS: readonly UsageDay[] = [
  { date: "2026-12-03", dbu: 17.6, note: "2 working hours" },
  { date: "2026-12-04", dbu: 17.6, note: "2 working hours" },
  { date: "2026-12-05", dbu: 70.4, note: "left running from 16:00" },
  { date: "2026-12-06", dbu: 17.6, note: "00:00 to 02:00, still running" },
];

export interface UsageHour {
  start: string;
  dbu: number;
}

export const USAGE_HOURS: readonly UsageHour[] = [...Array.from({ length: 8 }, (_, i) => `2026-12-05 ${16 + i}:00`), "2026-12-06 00:00", "2026-12-06 01:00"].map((start) => ({ start, dbu: IDLE_DBU_PER_HOUR }));

export const BILLING_SQL = [
  "SELECT usage_date, usage_metadata.cluster_id, SUM(usage_quantity) AS dbus",
  "FROM system.billing.usage",
  "WHERE billing_origin_product = 'ALL_PURPOSE'",
  "GROUP BY usage_date, usage_metadata.cluster_id",
] as const;

/* ── Step 10: the RCA ──────────────────────────────────────────────────────────────────────── */

export type RcaField = "detect" | "diagnose" | "fix" | "prevent";

export interface RcaChipDef {
  id: string;
  label: string;
  field: RcaField;
  /** The one line it writes on the card. */
  line: string;
  hint: string;
}

export const RCA_CHIPS: readonly RcaChipDef[] = [
  { id: "page", label: "Paged at 02:07", field: "detect", line: `${STORY.page} paged: the dashboard shows data from ${STORY.staleSince}`, hint: "That is how the incident was detected: it goes under Detect." },
  { id: "gap", label: "No alert at 01:00", field: "detect", line: "Gap: the 01:00 failure raised no alert", hint: "A missing alert is a detection gap: it goes under Detect." },
  { id: "cause", label: "A new column", field: "diagnose", line: `${STORY.schemaChange} source added ${NEW_COL}: stream stopped`, hint: "The cause of the failure goes under Diagnose." },
  { id: "chain", label: "Retries ran out", field: "diagnose", line: `${STORY.retriesOut} retries ran out: gold never refreshed`, hint: "How the fault spread is part of the diagnosis." },
  { id: "evolve", label: "Evolve and repair", field: "fix", line: "Evolved schema, restarted stream, repaired the run", hint: "What was done to restore the factory goes under Fix." },
  { id: "skew", label: "Skew fix, cluster off", field: "fix", line: "AQE skew join for the backfill; idle cluster stopped", hint: "These were done during the incident: they go under Fix." },
  { id: "alert", label: "Alert on first failure", field: "prevent", line: "Alert on the first failed task, not the dashboard", hint: "A change that stops it happening again goes under Prevent." },
  { id: "policy", label: "Auto-terminate policy", field: "prevent", line: "Cluster policy requires auto-termination", hint: "A rule that keeps it from happening again goes under Prevent." },
];
