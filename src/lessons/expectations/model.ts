import {
  ACTIONS,
  constraintSql,
  detailsOf,
  eventLogOf,
  eventRowOf,
  qualityEvent,
  qualityMetrics,
  quarantineSplit,
  QC_ROWS,
  RULES,
  rowOutcomes,
  runExpectations,
  settingsOf,
  SILVER_ID,
  updateTimeline,
  violationMessage,
  type EventLogEntry,
  type EventRow,
  type ExpectAction,
  type ExpectationRun,
  type QcRow,
  type Rule,
} from "../pipeline-line";

/*
 * The scenario model of lesson 09.03 (Expectations). Everything here is pure. The rules, the 12 sample orders, the action semantics and the
 * quality-metrics shape come from the pipeline-line estate (`RULES`, `QC_ROWS`: ILLUSTRATIVE rows; syntax and actions from the Azure Databricks
 * expectations docs). The gate's own counters count rows against the rule on screen; the event-log metrics (step 5) use ONE rule per run, so the
 * lesson never has to say whether a dropped row is still counted by a later rule.
 */

export type RuleName = "valid_amount" | "valid_customer" | "valid_order_ts";
export type BadRows = "drop" | "divert";
export type Fate = "pass" | "warn" | "drop" | "fail" | "divert" | "unseen";

const RULE_LABEL: Record<RuleName, string> = { valid_amount: "Amount", valid_customer: "Customer", valid_order_ts: "Timestamp" };
export const RULE_OPTIONS = RULES.map((r) => ({ value: r.name as RuleName, label: RULE_LABEL[r.name as RuleName] }));
export const ruleNamed = (name: RuleName): Rule => RULES.find((r) => r.name === name) ?? RULES[0];

/** Timing of the batch (ms on the playhead): a row enters every ROW_MS, walks WALK to the gate, then EXIT to its destination. */
export const ROW_MS = 450;
export const WALK = 900;
export const EXIT = 500;
export const HOLD = 380;
export const gateTime = (i: number): number => i * ROW_MS + WALK;
/** Long enough for the whole batch to leave the gate (12 rows). */
export const BATCH_END = gateTime(QC_ROWS.length - 1) + EXIT + 700;

export interface RowPlan {
  i: number;
  row: QcRow;
  /** Rules this row breaks. */
  breaks: readonly string[];
  bad: boolean;
  fate: Fate;
  gateT: number;
  /** The value the gate looks at, as printed on the slip. */
  value: string;
}

const valueFor = (rule: Rule | null) => (row: QcRow): string =>
  !rule ? String(row.order_id) : rule.name === "valid_amount" ? String(row.amount) : rule.name === "valid_customer" ? String(row.customer_id ?? "null") : row.order_ts.slice(0, 10);

/** What the gate does to each of the 12 rows for one rule at one action (rows after a failed update are `unseen`). */
export function planAction(rule: Rule, action: ExpectAction): RowPlan[] {
  const value = valueFor(rule);
  return rowOutcomes(QC_ROWS, [{ rule, action }]).map((r, i) => ({
    i,
    row: r.row,
    breaks: r.breaks,
    bad: r.breaks.length > 0,
    fate: r.processed ? r.outcome : "unseen",
    gateT: gateTime(i),
    value: value(r.row),
  }));
}

/** All three rules together: a row that breaks any of them is dropped or diverted (the documented quarantine flags `NOT (all rules hold)`). */
export function planBad(bad: BadRows): RowPlan[] {
  const { breaks } = quarantineSplit(QC_ROWS, RULES);
  const value = valueFor(null);
  return QC_ROWS.map((row, i) => ({ i, row, breaks: breaks[row.n], bad: breaks[row.n].length > 0, fate: breaks[row.n].length ? bad : "pass", gateT: gateTime(i), value: value(row) }));
}

export interface Tally {
  seen: number;
  passed: number;
  bad: number;
  warned: number;
  dropped: number;
  diverted: number;
  /** Rows written to silver (none when the update failed: it is rolled back). */
  written: number;
  failedUpdate: boolean;
}

export function tally(plan: readonly RowPlan[]): Tally {
  const seen = plan.filter((p) => p.fate !== "unseen");
  const n = (f: Fate) => seen.filter((p) => p.fate === f).length;
  const failedUpdate = n("fail") > 0;
  return { seen: seen.length, passed: n("pass"), bad: seen.filter((p) => p.bad).length, warned: n("warn"), dropped: n("drop"), diverted: n("divert"), written: failedUpdate ? 0 : n("pass") + n("warn"), failedUpdate };
}

/* ── Code shown on the step cards ─────────────────────────────────────────────────────────── */

export const sqlOf = (rule: Rule, action: ExpectAction): string => constraintSql(rule, action);
/** The Python decorator for the same expectation (names from the docs: `dp.expect`, `dp.expect_or_drop`, `dp.expect_or_fail`). */
export const pythonOf = (rule: Rule, action: ExpectAction): string => `@${ACTIONS[action].python}("${rule.name}", "${rule.expr}")`;

/** The two views of the documented quarantine pattern (names are illustrative). */
export const QUARANTINE_VIEWS = ["valid_orders: WHERE is_quarantined = FALSE", "invalid_orders: WHERE is_quarantined = TRUE"] as const;
export const QUARANTINE_FLAG = "is_quarantined = NOT (every rule holds)";

/* ── Step 5: the event log ────────────────────────────────────────────────────────────────── */

export const INSPECT_RULE = RULES[0];

export interface InspectLog {
  run: ExpectationRun;
  /** The rows the event roll prints, oldest first. */
  rows: EventRow[];
  /** The `flow_progress` row the drawer shows (COMPLETED with data quality, or FAILED with the error). */
  focus: EventLogEntry;
  metrics: ReturnType<typeof qualityMetrics> | null;
  error: string | null;
}

type Details = { update_progress?: { state?: string }; flow_progress?: { status?: string } };
const stateOf = (e: EventLogEntry): string | undefined => (detailsOf(e) as Details).update_progress?.state;
const statusOf = (e: EventLogEntry): string | undefined => (detailsOf(e) as Details).flow_progress?.status;

/** Placeholder event-log rows for one run of the silver table with `valid_amount` at the given action (shape from the docs; values are placeholders). */
export function inspectLog(action: ExpectAction): InspectLog {
  const run = runExpectations(QC_ROWS, settingsOf({ [INSPECT_RULE.name]: action }, [INSPECT_RULE]));
  const quality = qualityEvent(run);
  const all = eventLogOf(updateTimeline());
  const silver = all.filter((e) => e.event_type === "flow_progress" && e.origin.flow_name === SILVER_ID && statusOf(e) !== "SKIPPED");
  const running = all.find((e) => e.event_type === "update_progress" && stateOf(e) === "RUNNING") as EventLogEntry;
  const done = all.find((e) => e.event_type === "update_progress" && stateOf(e) === "COMPLETED") as EventLogEntry;
  const completed = silver.find((e) => statusOf(e) === "COMPLETED") as EventLogEntry;
  const lead = silver.filter((e) => statusOf(e) !== "COMPLETED");
  let focus: EventLogEntry;
  let tail: EventLogEntry[];
  let error: string | null = null;
  if (quality) {
    focus = { ...completed, details: quality.details };
    tail = [focus, done];
  } else {
    error = violationMessage(run);
    focus = { ...completed, level: "ERROR", message: `Flow '${SILVER_ID}' is FAILED.`, error, details: JSON.stringify({ flow_progress: { status: "FAILED" } }) };
    tail = [focus, { ...done, level: "ERROR", message: `Update ${done.origin.update_id} is FAILED.`, details: JSON.stringify({ update_progress: { state: "FAILED" } }) }];
  }
  const rows = [running, ...lead, ...tail].map((e, i) => ({ ...eventRowOf(e), id: `ev-${action}-${i}` }));
  return { run, rows, focus, metrics: quality ? qualityMetrics(run) : null, error };
}

export const prettyDetails = (e: EventLogEntry): string => JSON.stringify(detailsOf(e), null, 2);

export const INSPECT_QUERY = `SELECT
  timestamp,
  details:flow_progress.data_quality.dropped_records AS dropped_records,
  details:flow_progress.data_quality.expectations AS expectations
FROM event_log_raw
WHERE event_type = 'flow_progress'
  AND details:flow_progress.data_quality IS NOT NULL;`;
