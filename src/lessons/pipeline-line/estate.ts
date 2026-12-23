import { LANDING, TARGET } from "../receiving-docks/estate";
import type { MedalLayer } from "../security-office/estate";

/*
 * The Self-Building Line estate: the single data truth of 09.01 to 09.03 (declarative pipelines, streaming tables vs materialized views,
 * expectations). Pure data and pure functions, no React. Names, SQL syntax, states and defaults come from the Azure Databricks docs (read Dec 2026:
 * ldp/updates, ldp/monitor-event-log-schema, ldp/expectations, ldp/expectation-patterns, ldp/incremental-refresh, ldp/concepts/refresh,
 * ldp/concepts/pipeline-mode, ldp/properties, ldp/developer/ldp-sql-ref-*). Everything else is ILLUSTRATIVE or MODELLED: put those words on screen
 * wherever a value is shown as if it were measured. The pipeline's orders feed carries the columns order_id, customer_id, region, price, qty,
 * order_ts: the real tables (`../security-office/estate.ts`) have order_id, price, qty, order_ts; customer_id and region are illustrative additions.
 *
 *   Definitions    PIPELINE (name, catalog, source) · PIPELINE_DEFS (bronze streaming table, silver streaming table, gold materialized view: the exact
 *                  SQL) · VIEW_DEF (a persisted `CREATE VIEW`) · SIBLING_DEF (an independent second source for the failure scenario) · DatasetDef ·
 *                  DatasetKind · datasetOf(id) · BRONZE_ID / SILVER_ID / GOLD_ID · KIND_FACTS (what each dataset kind is, from the docs) · FLOW_FACTS
 *                  · flowsOf(defs)
 *   Graph          inferGraph(defs) → PipelineGraph {nodes, edges, order, levels, cycle}: parses FROM / JOIN / STREAM(...) / read_files('...') in each
 *                  definition's SQL; the result does not depend on the order the definitions are given in (topological order, ties by name)
 *                  · PIPELINE_GRAPH (of PIPELINE_DEFS) · upstreamOf(graph, id) · downstreamOf(graph, id)
 *   Update         UPDATE_PHASES (the five strip segments with the docs' state names) · OTHER_UPDATE_STATES · PhaseId · phaseIndex(id)
 *                  · updateTimeline(defs, opts?) → UpdateTimeline {phases, flows (FlowRun with attempts), total, outcome} (MODELLED durations)
 *                  · phaseAt(tl, t) · flowStatusAt(tl, id, t) · attemptAt(tl, id, t) · TIMING (the modelled constants)
 *   Failure        FAILURE (which flow fails, the documented retry defaults, illustrative error) · FAILURE_DEFS · flowAttempts(failedAttempts, maxRetries?)
 *                  · failingTimeline(failedAttempts) (updateTimeline over FAILURE_DEFS) · RETRY_FACTS (docs)
 *   Event log      EVENT_LOG_NOTE · EVENT_LOG_COLUMNS (the PipelineEvent fields) · EVENT_TYPES (documented event types) · EventLogRow ·
 *                  eventLogOf(tl, defs?) → EventLogEntry[] (rows with `t` ms on the timeline; PLACEHOLDER values) · eventsUpTo(entries, t) · detailsOf(row)
 *   Modes          PIPELINE_MODES (triggered vs continuous: docs table) · REFRESH_TYPES (refresh / full refresh / reset checkpoints, docs)
 *                  · modeModel(mode, opts) (MODELLED compute hours and freshness) · refreshWork(totalRows, changedRows, kind) (MODELLED rows processed)
 *   ST vs MV       CUSTOMERS · ORDER_BATCHES · CORRECTION · CORRECTION_STAGES · correctionState(stage) → CorrectionState {st rows, mv rows, mvFresh,
 *                  staleIds} · fullRefreshOfSt(stage) · revenueByRegion(rows) · ST_SQL / MV_SQL · QUERY_SHAPES (documented incremental-refresh support
 *                  per query shape) · shapeOf(id) · refreshOf(shapeId, {serverless}) → {badge, eligible, reason} · COST_MODEL_REJECTIONS (docs)
 *   Expectations   QC_ROWS (12 invented order rows, 5 of them bad) · RULES (3 rules) · ruleOf(name) · ACTIONS · settingsOf(actions) · constraintSql(rule,
 *                  action) · silverSqlWith(settings) · rowOutcomes(rows, settings) (per row: pass / warn / drop / fail, in processing order)
 *                  · runExpectations(rows, settings) → ExpectationRun (counts per rule, kept, dropped, failed update) · quarantineSplit(rows, rules)
 *                  · QUARANTINE_SQL · qualityMetrics(run, dataset) (the DataQualityMetrics shape) · qualityEvent(run, dataset) (a flow_progress row)
 *                  · violationMessage(run)
 */

/* ── Labels ───────────────────────────────────────────────────────────────────────────────── */

export const ILLUSTRATIVE = "illustrative";
export const MODELLED = "modelled";
export const EVENT_LOG_NOTE = "shape from the Azure Databricks docs; values are placeholders";

/* ── Definitions ──────────────────────────────────────────────────────────────────────────── */

export type DatasetKind = "streaming-table" | "materialized-view" | "view";

export interface DatasetDef {
  /** Fully qualified name: `contoso.silver.orders`. */
  id: string;
  /** Last part: `orders`. */
  short: string;
  layer: MedalLayer;
  kind: DatasetKind;
  /** The exact SQL text of the definition (what the spec sheet lists). */
  sql: string;
  blurb: string;
}

/** The pipeline of 09.01 (names illustrative; the catalog and schemas are the estate's). */
export const PIPELINE = {
  name: "orders_pipeline",
  catalog: "contoso",
  /** Auto Loader's source: the landing zone of the Receiving Docks (an illustrative scenario: Qlik Replicate writes change records as files). */
  source: LANDING.url,
  sourceLabel: LANDING.scenarioLabel,
  /** The columns of the pipeline's orders feed (customer_id and region are illustrative additions to the real orders columns). */
  columns: ["order_id", "customer_id", "region", "price", "qty", "order_ts"],
} as const;

const def = (id: string, layer: MedalLayer, kind: DatasetKind, blurb: string, sql: string): DatasetDef => ({ id, short: id.split(".").pop() ?? id, layer, kind, blurb, sql });

export const BRONZE_ID = "contoso.bronze.orders";
export const SILVER_ID = "contoso.silver.orders";
export const GOLD_ID = "contoso.gold.revenue";

/** The three definitions the learner drops on the empty floor. `STREAM read_files(...)` is Auto Loader; `STREAM(table)` reads a table as a stream. */
export const PIPELINE_DEFS: readonly DatasetDef[] = [
  def(
    BRONZE_ID,
    "bronze",
    "streaming-table",
    "Raw orders, as they arrive: Auto Loader reads new files from the landing zone",
    `CREATE OR REFRESH STREAMING TABLE ${BRONZE_ID}\nAS SELECT *\nFROM STREAM read_files(\n  '${PIPELINE.source}',\n  format => 'parquet'\n);`,
  ),
  def(
    SILVER_ID,
    "silver",
    "streaming-table",
    "Cleaned orders: every bronze row processed once, with the amount computed",
    `CREATE OR REFRESH STREAMING TABLE ${SILVER_ID}\nAS SELECT order_id, customer_id, region, price * qty AS amount, order_ts\nFROM STREAM(${BRONZE_ID})\nWHERE order_id IS NOT NULL;`,
  ),
  def(
    GOLD_ID,
    "gold",
    "materialized-view",
    "Revenue per day and region: always matches the current silver table",
    `CREATE OR REFRESH MATERIALIZED VIEW ${GOLD_ID}\nAS SELECT CAST(order_ts AS DATE) AS order_date, region, SUM(amount) AS amount\nFROM ${SILVER_ID}\nGROUP BY CAST(order_ts AS DATE), region;`,
  ),
];

/** A persisted view over the gold table (the one Power BI reads in the estate). Views hold no data and cannot be streaming or carry expectations (docs). */
export const VIEW_DEF: DatasetDef = def(
  "contoso.gold.v_revenue_daily",
  "gold",
  "view",
  "A projection of the gold table: it holds no data of its own",
  `CREATE VIEW contoso.gold.v_revenue_daily\nAS SELECT order_date, region, SUM(amount) AS revenue\nFROM ${GOLD_ID}\nGROUP BY order_date, region;`,
);

/** An independent second source for the failure scenario (ILLUSTRATIVE: customers files in a CSV drop folder of the landing zone). */
export const SIBLING_DEF: DatasetDef = def(
  "contoso.bronze.customers",
  "bronze",
  "streaming-table",
  "Raw customers: a second, independent flow (illustrative)",
  `CREATE OR REFRESH STREAMING TABLE contoso.bronze.customers\nAS SELECT *\nFROM STREAM read_files(\n  'abfss://landing@${LANDING.account}.dfs.core.windows.net/customers/',\n  format => 'csv'\n);`,
);

export const datasetOf = (id: string, defs: readonly DatasetDef[] = PIPELINE_DEFS): DatasetDef | undefined => defs.find((d) => d.id === id);

/** What each dataset kind is (docs: ldp concepts and the SQL references). */
export const KIND_FACTS: Record<DatasetKind, { real: string; text: string }> = {
  "streaming-table": {
    real: "Streaming table",
    text: "A Delta table with one or more streaming flows writing to it. It processes each input row once, so it suits ingestion and append flows.",
  },
  "materialized-view": {
    real: "Materialized view",
    text: "A Delta table whose results match the defining query over the current inputs. Azure Databricks refreshes it incrementally when it can.",
  },
  view: {
    real: "View",
    text: "A saved query: it holds no data. In a pipeline a view cannot be a streaming query, be a streaming source, or carry expectations.",
  },
};

/** What a flow is (docs): a flow reads a source, applies the logic, and writes a target. A dataset's default flow has the dataset's name. */
export const FLOW_FACTS = {
  real: "Flow",
  text: "A flow is a query that reads from a source and writes to a target dataset. Defining a dataset defines its default flow, named after the dataset.",
  /** `flow_type` values in the event log's `flow_definition` event (docs). */
  flowTypes: { "streaming-table": "APPEND", "materialized-view": "MATERIALIZED_VIEW", view: "VIEW" } as Record<DatasetKind, string>,
} as const;

export interface Flow {
  /** The flow's name (the target's name for a default flow). */
  id: string;
  from: readonly string[];
  to: string;
  kind: DatasetKind;
  flowType: string;
}

/** The default flow of every dataset: what it reads (resolved from the SQL) and where it writes. */
export const flowsOf = (defs: readonly DatasetDef[] = PIPELINE_DEFS): readonly Flow[] => {
  const g = inferGraph(defs);
  return defs.map((d) => ({ id: d.id, from: g.edges.filter((e) => e.to === d.id).map((e) => e.from), to: d.id, kind: d.kind, flowType: FLOW_FACTS.flowTypes[d.kind] }));
};

/* ── The inferred graph ───────────────────────────────────────────────────────────────────── */

export type NodeKind = DatasetKind | "files" | "table";

export interface GraphNode {
  id: string;
  label: string;
  kind: NodeKind;
  /** 0 for sources outside the pipeline (files, external tables); 1 for datasets with no pipeline inputs; and so on. */
  level: number;
}

export interface GraphEdge {
  from: string;
  to: string;
  /** `stream` when the reference is wrapped in STREAM(...) or STREAM read_files(...). */
  via: "stream" | "batch";
}

export interface PipelineGraph {
  nodes: readonly GraphNode[];
  edges: readonly GraphEdge[];
  /** Dataset ids in a valid run order (every dataset after the datasets it reads); ties broken by name. Empty when there is a cycle. */
  order: readonly string[];
  levels: Readonly<Record<string, number>>;
  /** Ids on or behind a dependency cycle (a pipeline cannot run), or null. */
  cycle: readonly string[] | null;
}

interface Ref {
  name: string;
  via: "stream" | "batch";
  files: boolean;
}

/** The names a definition reads, from its SQL: `FROM`/`JOIN` targets, `STREAM(t)`, and the path of `read_files('...')`. CTE names are not resolved. */
const refsOf = (sql: string): Ref[] => {
  const files: Ref[] = [...sql.matchAll(/read_files\s*\(\s*'([^']+)'/gi)].map((m) => ({ name: m[1], via: "stream" as const, files: true }));
  const text = sql.replace(/--[^\n]*/g, " ").replace(/'[^']*'/g, "''");
  const refs: Ref[] = [];
  for (const m of text.matchAll(/\b(?:FROM|JOIN)\s+(STREAM\s*\(\s*)?([A-Za-z_]\w*(?:\.[A-Za-z_]\w*){0,2})(\s*\()?/gi)) {
    if (!m[1] && (m[3] || m[2].toUpperCase() === "STREAM")) continue;
    refs.push({ name: m[2], via: m[1] ? "stream" : "batch", files: false });
  }
  return [...files, ...refs];
};

/**
 * The pipeline's dependency graph, inferred from the definitions' table references (nothing is wired by hand). A reference to a dataset defined in
 * the pipeline is an edge; `read_files('path')` is a files source; any other table is an external source. The result is the same for any order of
 * `defs`: `order` is a topological order with ties broken by name.
 */
export function inferGraph(defs: readonly DatasetDef[]): PipelineGraph {
  const ids = new Set(defs.map((d) => d.id));
  const nodes = new Map<string, GraphNode>(defs.map((d) => [d.id, { id: d.id, label: d.short, kind: d.kind, level: 1 }]));
  const edges: GraphEdge[] = [];
  for (const d of defs) {
    for (const ref of refsOf(d.sql)) {
      if (!ref.files && !ids.has(ref.name)) {
        const match = defs.filter((x) => x.id.endsWith(`.${ref.name}`));
        if (match.length === 1) ref.name = match[0].id;
      }
      if (!ids.has(ref.name) && !nodes.has(ref.name)) {
        const label = ref.files ? ref.name.replace(/^.*\.net\//, "").replace(/\/$/, "") : ref.name;
        nodes.set(ref.name, { id: ref.name, label, kind: ref.files ? "files" : "table", level: 0 });
      }
      if (ref.name !== d.id && !edges.some((e) => e.from === ref.name && e.to === d.id)) edges.push({ from: ref.name, to: d.id, via: ref.via });
    }
  }
  const sorted = defs.map((d) => d.id).sort();
  const indeg = new Map(sorted.map((id) => [id, edges.filter((e) => e.to === id && ids.has(e.from)).length]));
  const order: string[] = [];
  const ready = sorted.filter((id) => indeg.get(id) === 0);
  while (ready.length) {
    ready.sort();
    const id = ready.shift() as string;
    order.push(id);
    for (const e of edges) {
      if (e.from !== id || !ids.has(e.to)) continue;
      const n = (indeg.get(e.to) ?? 0) - 1;
      indeg.set(e.to, n);
      if (n === 0) ready.push(e.to);
    }
  }
  const cyclic = order.length < sorted.length;
  const levels: Record<string, number> = {};
  for (const n of nodes.values()) if (!ids.has(n.id)) levels[n.id] = 0;
  for (const id of order) levels[id] = 1 + Math.max(0, ...edges.filter((e) => e.to === id && ids.has(e.from)).map((e) => levels[e.from] ?? 0));
  return {
    nodes: [...nodes.values()].map((n) => ({ ...n, level: levels[n.id] ?? 1 })).sort((a, b) => a.level - b.level || a.id.localeCompare(b.id)),
    edges,
    order: cyclic ? [] : order,
    levels,
    cycle: cyclic ? sorted.filter((id) => !order.includes(id)) : null,
  };
}

export const PIPELINE_GRAPH: PipelineGraph = inferGraph(PIPELINE_DEFS);

/** Everything a dataset reads, directly (ids, including sources outside the pipeline). */
export const upstreamOf = (g: PipelineGraph, id: string): string[] => g.edges.filter((e) => e.to === id).map((e) => e.from);

/** Every dataset that depends on `id`, directly or not (ids, in run order). */
export const downstreamOf = (g: PipelineGraph, id: string): string[] => {
  const hit = new Set<string>();
  const walk = (x: string) => {
    for (const e of g.edges) {
      if (e.from === x && !hit.has(e.to)) {
        hit.add(e.to);
        walk(e.to);
      }
    }
  };
  walk(id);
  return g.order.filter((x) => hit.has(x));
};

/* ── The update ───────────────────────────────────────────────────────────────────────────── */

export type PhaseId = "initializing" | "setting-up-tables" | "running" | "completed" | "failed";

export interface UpdatePhaseInfo {
  id: PhaseId;
  label: string;
  /** The `update_progress` state in the event log (docs). */
  state: string;
  does: string;
}

/** The five segments of the update strip (the docs list more states: OTHER_UPDATE_STATES). */
export const UPDATE_PHASES: readonly UpdatePhaseInfo[] = [
  { id: "initializing", label: "Initializing", state: "INITIALIZING", does: "Starts the compute, then finds every table and view in the source code and checks for errors such as invalid column names and missing dependencies." },
  { id: "setting-up-tables", label: "Setting up tables", state: "SETTING_UP_TABLES", does: "Prepares the tables and views the flows write to." },
  { id: "running", label: "Running", state: "RUNNING", does: "Runs the flows in dependency order and refreshes the tables and views." },
  { id: "completed", label: "Completed", state: "COMPLETED", does: "Every flow finished." },
  { id: "failed", label: "Failed", state: "FAILED", does: "The update ended with an error." },
];

/** Other `update_progress` states the docs list; the strip does not draw them. */
export const OTHER_UPDATE_STATES: readonly string[] = ["QUEUED", "CREATED", "WAITING_FOR_RESOURCES", "RESETTING", "STOPPING", "CANCELED"];

export const phaseIndex = (id: PhaseId): number => UPDATE_PHASES.findIndex((p) => p.id === id);

export type FlowStatus = "QUEUED" | "STARTING" | "RUNNING" | "COMPLETED" | "FAILED" | "SKIPPED";

/** MODELLED durations in ms (nothing here is measured). */
export const TIMING = { init: 1800, setup: 1500, streamingTable: 2400, materializedView: 3000, view: 0, gap: 300, retryGap: 700, failedAttemptShare: 0.6, final: 800, starting: 250 } as const;

export interface Attempt {
  n: number;
  t0: number;
  t1: number;
  outcome: "failed" | "succeeded";
}

export interface FlowRun {
  id: string;
  kind: DatasetKind;
  level: number;
  t0: number;
  t1: number;
  status: FlowStatus;
  attempts: readonly Attempt[];
}

export interface UpdateTimeline {
  phases: readonly { phase: PhaseId; t0: number; t1: number }[];
  flows: readonly FlowRun[];
  total: number;
  outcome: "completed" | "failed";
}

export interface UpdateOptions {
  /** A flow that fails: `failedAttempts` attempts fail (1 = one retry succeeds; 3 or more exhausts the default two retries). */
  failing?: { id: string; failedAttempts: number; maxRetries?: number };
}

/** How the attempts of a failing flow play out: `failedAttempts` failures in a row, then success if the retries allow it (`maxRetries` defaults to the documented 2). */
export function flowAttempts(failedAttempts: number, maxRetries = 2): { attempts: readonly ("failed" | "succeeded")[]; outcome: "succeeded" | "failed" } {
  const failures = Math.max(0, failedAttempts);
  if (failures > maxRetries) return { attempts: Array.from({ length: maxRetries + 1 }, () => "failed" as const), outcome: "failed" };
  return { attempts: [...Array.from({ length: failures }, () => "failed" as const), "succeeded" as const], outcome: "succeeded" };
}

const baseMs = (kind: DatasetKind): number => (kind === "streaming-table" ? TIMING.streamingTable : kind === "materialized-view" ? TIMING.materializedView : TIMING.view);

/**
 * The update of a pipeline as a timeline (MODELLED durations): initializing, setting up tables, then every flow in dependency order (a flow starts
 * when what it reads has finished; flows that read nothing in the pipeline start together), then completed, or failed when a flow exhausted its
 * retries. A flow whose input failed is SKIPPED; flows that do not depend on the failure still complete (the failure is contained). Views are not run.
 */
export function updateTimeline(defs: readonly DatasetDef[] = PIPELINE_DEFS, opts: UpdateOptions = {}): UpdateTimeline {
  const g = inferGraph(defs);
  const t1 = TIMING.init;
  const t2 = t1 + TIMING.setup;
  const runs = new Map<string, FlowRun>();
  for (const id of g.order) {
    const d = datasetOf(id, defs) as DatasetDef;
    if (d.kind === "view") continue;
    const inputs = upstreamOf(g, id).map((x) => runs.get(x)).filter((x): x is FlowRun => !!x);
    const start = Math.max(t2, ...inputs.map((x) => x.t1 + TIMING.gap));
    const level = g.levels[id] ?? 1;
    if (inputs.some((x) => x.status === "FAILED" || x.status === "SKIPPED")) {
      runs.set(id, { id, kind: d.kind, level, t0: start, t1: start, status: "SKIPPED", attempts: [] });
      continue;
    }
    const base = baseMs(d.kind);
    const plan = opts.failing?.id === id ? flowAttempts(opts.failing.failedAttempts, opts.failing.maxRetries) : flowAttempts(0);
    let t = start;
    const attempts: Attempt[] = plan.attempts.map((outcome, i) => {
      const dur = outcome === "failed" ? Math.round(base * TIMING.failedAttemptShare) : base;
      const a: Attempt = { n: i + 1, t0: t, t1: t + dur, outcome };
      t = a.t1 + (outcome === "failed" ? TIMING.retryGap : 0);
      return a;
    });
    runs.set(id, { id, kind: d.kind, level, t0: start, t1: attempts[attempts.length - 1].t1, status: plan.outcome === "failed" ? "FAILED" : "COMPLETED", attempts });
  }
  const flows = g.order.map((id) => runs.get(id)).filter((x): x is FlowRun => !!x);
  const end = Math.max(t2, ...flows.map((f) => f.t1));
  const failed = flows.some((f) => f.status === "FAILED");
  return {
    phases: [
      { phase: "initializing", t0: 0, t1 },
      { phase: "setting-up-tables", t0: t1, t1: t2 },
      { phase: "running", t0: t2, t1: end },
      { phase: failed ? "failed" : "completed", t0: end, t1: end + TIMING.final },
    ],
    flows,
    total: end + TIMING.final,
    outcome: failed ? "failed" : "completed",
  };
}

/** The phase at time t (ms): "idle" before the update starts (t < 0). The terminal phase holds after the end. */
export function phaseAt(tl: UpdateTimeline, t: number): PhaseId | "idle" {
  if (t < 0) return "idle";
  let last: PhaseId = "initializing";
  for (const p of tl.phases) if (t >= p.t0) last = p.phase;
  return last;
}

/** A flow's status at time t: QUEUED until it starts, STARTING briefly, RUNNING, then its final status. Unknown ids (views) are QUEUED. */
export function flowStatusAt(tl: UpdateTimeline, id: string, t: number): FlowStatus {
  const f = tl.flows.find((x) => x.id === id);
  if (!f || t < f.t0) return "QUEUED";
  if (f.status === "SKIPPED") return "SKIPPED";
  if (t < f.t1) return t < f.t0 + TIMING.starting ? "STARTING" : "RUNNING";
  return f.status;
}

/** The attempt a flow is on at time t (1-based; 0 when it has not started or was skipped), and whether that attempt has failed already. */
export function attemptAt(tl: UpdateTimeline, id: string, t: number): { n: number; failed: boolean } {
  const f = tl.flows.find((x) => x.id === id);
  if (!f || !f.attempts.length || t < f.t0) return { n: 0, failed: false };
  const a = [...f.attempts].reverse().find((x) => t >= x.t0) ?? f.attempts[0];
  return { n: a.n, failed: a.outcome === "failed" && t >= a.t1 };
}

/* ── The failing flow ─────────────────────────────────────────────────────────────────────── */

export const FAILURE_DEFS: readonly DatasetDef[] = [...PIPELINE_DEFS, SIBLING_DEF];

export const FAILURE = {
  /** The flow that fails: the silver streaming table. */
  id: SILVER_ID,
  /** A flow that never reads the failing one: it finishes anyway. */
  sibling: SIBLING_DEF.id,
  /** `pipelines.maxFlowRetryAttempts`: default 2 retries, so three attempts including the original (docs, ldp/properties). */
  maxFlowRetryAttempts: 2,
  attemptsAllowed: 3,
  /** ILLUSTRATIVE error text: not a real message. */
  error: "illustrative: a retryable storage error while reading the bronze table",
} as const;

/** The timeline of the failure scenario: `failedAttempts` attempts of the silver flow fail (3 exhausts the retries: gold is skipped, the sibling completes). */
export const failingTimeline = (failedAttempts: number): UpdateTimeline => updateTimeline(FAILURE_DEFS, { failing: { id: FAILURE.id, failedAttempts, maxRetries: FAILURE.maxFlowRetryAttempts } });

/** What the docs say about retries and failures. */
export const RETRY_FACTS = {
  flowRetries: "If a retryable failure occurs, the flow is retried: `pipelines.maxFlowRetryAttempts` defaults to 2 (three attempts including the original).",
  updateRetries: "`pipelines.numUpdateRetryAttempts` bounds retries of the whole update: five for triggered pipelines, unlimited for continuous ones. It applies to updates started from a job or the API, not to ad-hoc runs from the editor.",
  contained: "In a triggered pipeline the failure of a single flow does not cause other parallel flows to fail (docs, expectations page). In a continuous pipeline an expectation failure stops the flow and all dependent flows.",
  refreshFailed: "After a failed update, `Refresh failed tables` updates only the failed tables and their downstream dependencies.",
} as const;

/* ── The event log ────────────────────────────────────────────────────────────────────────── */

/** The `PipelineEvent` fields (docs: ldp/monitor-event-log-schema). */
export const EVENT_LOG_COLUMNS: readonly { name: string; type: string; doc: string }[] = [
  { name: "id", type: "string", doc: "A unique identifier for the event log record." },
  { name: "sequence", type: "string (JSON)", doc: "Metadata to identify and order events." },
  { name: "origin", type: "string (JSON)", doc: "Where the event came from: cloud, region, user, pipeline, update, flow." },
  { name: "timestamp", type: "timestamp", doc: "When the event was recorded, in UTC." },
  { name: "message", type: "string", doc: "A human-readable message describing the event." },
  { name: "level", type: "string", doc: "INFO, WARN, ERROR or METRICS." },
  { name: "maturity_level", type: "string", doc: "STABLE, EVOLVING or DEPRECATED (NULL on old records)." },
  { name: "error", type: "string", doc: "If an error occurred, the details." },
  { name: "details", type: "string (JSON)", doc: "Structured details of the event: the main field for analysis. Its shape depends on event_type." },
  { name: "event_type", type: "string", doc: "The event type." },
];

/** A few event types and what their `details` carry (docs). */
export const EVENT_TYPES: readonly { type: string; does: string }[] = [
  { type: "create_update", does: "The configuration an update started with." },
  { type: "user_action", does: "A user action on the pipeline, such as START or CREATE." },
  { type: "update_progress", does: "The update's lifecycle: its `state` (INITIALIZING, SETTING_UP_TABLES, RUNNING, COMPLETED, FAILED ...)." },
  { type: "flow_definition", does: "The inputs, output and flow type of a flow: the edges of the graph." },
  { type: "dataset_definition", does: "A dataset's type, the number of flows writing to it, and its expectations." },
  { type: "flow_progress", does: "A flow's lifecycle (`status`) with its metrics and data-quality metrics." },
  { type: "planning_information", does: "Why a materialized view was refreshed incrementally or fully." },
];

export type EventLevel = "INFO" | "WARN" | "ERROR" | "METRICS";

export interface EventLogRow {
  id: string;
  sequence: string;
  origin: { pipeline_id: string; pipeline_name: string; update_id: string; flow_name?: string };
  timestamp: string;
  message: string;
  level: EventLevel;
  maturity_level: "STABLE" | null;
  error: string | null;
  /** A JSON string, as in the table. */
  details: string;
  event_type: string;
}

/** An event-log row plus the time (ms on the update timeline) it is printed at. `t` is not a column. */
export interface EventLogEntry extends EventLogRow {
  t: number;
}

const ORIGIN = { pipeline_id: "pl-0001", pipeline_name: PIPELINE.name, update_id: "up-0001" } as const;
const BASE_TS = Date.UTC(2026, 11, 5, 14, 2, 0);
const stamp = (t: number): string => new Date(BASE_TS + t).toISOString();
/** ILLUSTRATIVE row counts printed in flow_progress metrics. */
const ROWS: Record<string, number> = { [BRONZE_ID]: 12480, [SILVER_ID]: 12480, [GOLD_ID]: 28, "contoso.bronze.customers": 2150 };

/** Placeholder event-log rows for an update timeline (see EVENT_LOG_NOTE): create/definition events at the start, update_progress at each phase, flow_progress per flow status change. */
export function eventLogOf(tl: UpdateTimeline, defs: readonly DatasetDef[] = PIPELINE_DEFS): EventLogEntry[] {
  const out: EventLogEntry[] = [];
  const add = (t: number, event_type: string, level: EventLevel, message: string, details: unknown, flow?: string, error: string | null = null) =>
    out.push({
      t,
      id: `ev-${String(out.length + 1).padStart(3, "0")}`,
      sequence: `{"seq":${out.length + 1}}`,
      origin: { ...ORIGIN, ...(flow ? { flow_name: flow } : {}) },
      timestamp: stamp(t),
      message,
      level,
      maturity_level: "STABLE",
      error,
      details: JSON.stringify(details),
      event_type,
    });
  add(0, "user_action", "INFO", "User action: START", { user_action: { action: "START" } });
  add(0, "create_update", "INFO", `Update ${ORIGIN.update_id} started`, { create_update: { cause: "USER_ACTION" } });
  const state = (t: number, s: string, level: EventLevel = "INFO") => add(t, "update_progress", level, `Update ${ORIGIN.update_id} is ${s}.`, { update_progress: { state: s } });
  state(0, "INITIALIZING");
  const g = inferGraph(defs);
  const t1 = tl.phases[1].t0;
  for (const id of g.order) {
    const d = datasetOf(id, defs) as DatasetDef;
    add(t1 - 200, "flow_definition", "INFO", `Flow '${id}' is defined.`, { flow_definition: { output_dataset: id, input_datasets: upstreamOf(g, id), flow_type: FLOW_FACTS.flowTypes[d.kind] } }, id);
  }
  state(t1, "SETTING_UP_TABLES");
  state(tl.phases[2].t0, "RUNNING");
  const fp = (t: number, f: FlowRun, status: FlowStatus, extra: Record<string, unknown> = {}, level: EventLevel = "INFO", error: string | null = null) =>
    add(t, "flow_progress", level, `Flow '${f.id}' is ${status}.`, { flow_progress: { status, ...extra } }, f.id, error);
  for (const f of tl.flows) {
    if (f.status === "SKIPPED") {
      fp(f.t0, f, "SKIPPED");
      continue;
    }
    fp(f.t0, f, "STARTING");
    fp(f.t0 + TIMING.starting, f, "RUNNING");
    for (const a of f.attempts) {
      if (a.outcome !== "failed") continue;
      if (a.n < f.attempts.length) add(a.t1, "flow_progress", "WARN", `Flow '${f.id}' hit a retryable error and will run again (illustrative text).`, { flow_progress: { status: "RUNNING" } }, f.id, FAILURE.error);
      else fp(a.t1, f, "FAILED", {}, "ERROR", FAILURE.error);
    }
    if (f.status === "COMPLETED") fp(f.t1, f, "COMPLETED", { metrics: { num_output_rows: ROWS[f.id] ?? 0 } });
  }
  const end = tl.phases[3];
  state(end.t0, end.phase === "failed" ? "FAILED" : "COMPLETED", end.phase === "failed" ? "ERROR" : "INFO");
  return out.sort((a, b) => a.t - b.t);
}

/** The rows printed by time t (ms), oldest first. */
export const eventsUpTo = (entries: readonly EventLogEntry[], t: number): readonly EventLogEntry[] => entries.filter((e) => e.t <= t);

/** The parsed `details` of a row. */
export const detailsOf = (row: Pick<EventLogRow, "details">): Record<string, unknown> => JSON.parse(row.details) as Record<string, unknown>;

/* ── Triggered vs continuous, refresh types ───────────────────────────────────────────────── */

export type PipelineModeId = "triggered" | "continuous";

/** The documented differences (docs: ldp/concepts/pipeline-mode). */
export const PIPELINE_MODES: Record<PipelineModeId, { label: string; stops: string; processes: string; trigger: string; freshness: string; compute: string }> = {
  triggered: {
    label: "Triggered",
    stops: "Automatically when complete",
    processes: "The data available when the update starts",
    trigger: "AvailableNow (each flow processes what is available, then stops)",
    freshness: "Best for updates every 10 minutes, hourly or daily",
    compute: "The cluster runs only long enough to update the pipeline",
  },
  continuous: {
    label: "Continuous",
    stops: "Runs until manually stopped",
    processes: "All data as it arrives at the sources",
    trigger: "Processing time: a micro-batch every `pipelines.trigger.interval`",
    freshness: "Best for updates between every 10 seconds and a few minutes",
    compute: "An always-running cluster: more expensive, lower latency",
  },
};

export type RefreshKind = "refresh" | "full" | "reset";

/** Refresh types per dataset kind (docs: ldp/concepts/refresh). */
export const REFRESH_TYPES: Record<RefreshKind, { label: string; materializedView: string; streamingTable: string }> = {
  refresh: {
    label: "Refresh (default)",
    materializedView: "Reflects the current results of the defining query; Azure Databricks picks an incremental refresh when it is more efficient.",
    streamingTable: "Processes the new records through the flow's logic. Older records are not reprocessed.",
  },
  full: {
    label: "Full refresh",
    materializedView: "Recomputes the whole result (same data as a refresh).",
    streamingTable: "Clears the table and the flow's checkpoints and reprocesses every record the source still has (rows the source no longer holds are lost).",
  },
  reset: {
    label: "Reset checkpoints",
    materializedView: "Not applicable.",
    streamingTable: "Clears the flow's checkpoints but keeps the table's data, then reprocesses the source (REST API).",
  },
};

/** MODELLED: compute hours per day and average data age for a pipeline mode. `intervalSec` is the continuous trigger interval; `runsPerDay` and `updateMin` describe triggered runs. */
export function modeModel(mode: PipelineModeId, opts: { runsPerDay?: number; updateMin?: number; intervalSec?: number } = {}): { computeHours: number; freshnessMin: number } {
  if (mode === "continuous") return { computeHours: 24, freshnessMin: (opts.intervalSec ?? 30) / 60 };
  const runs = Math.max(1, opts.runsPerDay ?? 24);
  const update = opts.updateMin ?? 6;
  return { computeHours: Math.min(24, (runs * update) / 60), freshnessMin: Math.round((1440 / runs / 2 + update) * 10) / 10 };
}

/** MODELLED: rows a refresh touches. Incremental processes the changeset; a full recompute processes the whole source. */
export const refreshWork = (totalRows: number, changedRows: number, kind: "incremental" | "full"): number => (kind === "full" ? totalRows : Math.min(totalRows, changedRows));

/* ── Streaming table vs materialized view ─────────────────────────────────────────────────── */

export interface Customer {
  customer_id: number;
  name: string;
  region: string;
}

/** ILLUSTRATIVE customers (the real table is `contoso.silver.customers`: customer_id, customer_name, email, region). */
export const CUSTOMERS: readonly Customer[] = [
  { customer_id: 101, name: "Northwind Foods", region: "West" },
  { customer_id: 102, name: "Harbor Supply", region: "East" },
  { customer_id: 103, name: "Prairie Goods", region: "Central" },
];

export interface OrderIn {
  order_id: number;
  customer_id: number;
  amount: number;
}

/** ILLUSTRATIVE orders: batch 1 is processed before the correction, batch 2 arrives after it. */
export const ORDER_BATCHES: readonly (readonly OrderIn[])[] = [
  [
    { order_id: 1001, customer_id: 101, amount: 40 },
    { order_id: 1002, customer_id: 102, amount: 120.5 },
    { order_id: 1003, customer_id: 103, amount: 75 },
  ],
  [
    { order_id: 1004, customer_id: 102, amount: 60 },
    { order_id: 1005, customer_id: 101, amount: 15.25 },
  ],
];

/** The dimension correction: customer 102 was filed under East; it is West. */
export const CORRECTION = { customer_id: 102, from: "East", to: "West" } as const;

export type CorrectionStage = "loaded" | "corrected" | "arrived" | "refreshed";
export const CORRECTION_STAGES: readonly CorrectionStage[] = ["loaded", "corrected", "arrived", "refreshed"];

export interface JoinedRow {
  order_id: number;
  customer_id: number;
  amount: number;
  region: string;
}

export interface CorrectionState {
  stage: CorrectionStage;
  customers: readonly Customer[];
  orders: readonly OrderIn[];
  /** The streaming table's rows: each order joined once, with the region at the time it was processed. */
  st: readonly JoinedRow[];
  /** The materialized view's stored rows (stale until it refreshes after the correction). */
  mv: readonly JoinedRow[];
  mvFresh: boolean;
  /** Orders in the streaming table whose region no longer matches the dimension. */
  staleIds: readonly number[];
}

const join = (orders: readonly OrderIn[], customers: readonly Customer[]): JoinedRow[] => orders.map((o) => ({ ...o, region: customers.find((c) => c.customer_id === o.customer_id)?.region ?? "?" }));
const correctedCustomers: readonly Customer[] = CUSTOMERS.map((c) => (c.customer_id === CORRECTION.customer_id ? { ...c, region: CORRECTION.to } : c));

/**
 * The scenario at a stage: loaded (batch 1 processed, both outputs agree) → corrected (the dimension changed: the streaming table keeps the old
 * region on past rows, the view's case goes stale) → arrived (batch 2 is processed by the streaming table with the new region) → refreshed (the
 * materialized view recomputes: every row shows the corrected region; the streaming table still holds its old rows).
 */
export function correctionState(stage: CorrectionStage): CorrectionState {
  const k = CORRECTION_STAGES.indexOf(stage);
  const customers = k >= 1 ? correctedCustomers : CUSTOMERS;
  const orders = k >= 2 ? [...ORDER_BATCHES[0], ...ORDER_BATCHES[1]] : ORDER_BATCHES[0];
  const st = [...join(ORDER_BATCHES[0], CUSTOMERS), ...(k >= 2 ? join(ORDER_BATCHES[1], correctedCustomers) : [])];
  const mv = k >= 3 ? join(orders, customers) : join(ORDER_BATCHES[0], CUSTOMERS);
  const regionNow = (id: number, fallback: string) => customers.find((c) => c.customer_id === id)?.region ?? fallback;
  return { stage, customers, orders, st, mv, mvFresh: k === 0 || k === 3, staleIds: st.filter((r) => r.region !== regionNow(r.customer_id, r.region)).map((r) => r.order_id) };
}

/** What a full refresh of the streaming table would do: reprocess every record the source still holds with the current dimension (the stale rows are corrected). */
export const fullRefreshOfSt = (stage: CorrectionStage): readonly JoinedRow[] => {
  const s = correctionState(stage);
  return join(s.orders, s.customers);
};

/** Amount per region (the gold aggregation) from joined rows, regions sorted by name. */
export const revenueByRegion = (rows: readonly JoinedRow[]): readonly { region: string; amount: number }[] => {
  const m = new Map<string, number>();
  for (const r of rows) m.set(r.region, Math.round(((m.get(r.region) ?? 0) + r.amount) * 100) / 100);
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([region, amount]) => ({ region, amount }));
};

export const ST_ENRICHED_ID = "contoso.silver.orders_enriched_st";
export const MV_ENRICHED_ID = "contoso.gold.orders_enriched_mv";

/** The two definitions of the scenario (names ILLUSTRATIVE): the same join, one as a streaming table (a stream-static join) and one as a materialized view. */
export const ST_SQL = `CREATE OR REFRESH STREAMING TABLE ${ST_ENRICHED_ID}\nAS SELECT o.order_id, o.customer_id, o.amount, c.region\nFROM STREAM(${SILVER_ID}) o\nJOIN contoso.silver.customers c ON o.customer_id = c.customer_id;`;
export const MV_SQL = `CREATE OR REFRESH MATERIALIZED VIEW ${MV_ENRICHED_ID}\nAS SELECT o.order_id, o.customer_id, o.amount, c.region\nFROM ${SILVER_ID} o\nJOIN contoso.silver.customers c ON o.customer_id = c.customer_id;`;

export interface QueryShape {
  id: string;
  label: string;
  sql: string;
  /** Whether the shape can be refreshed incrementally (docs: ldp/incremental-refresh, "Support for materialized view incremental refresh"). */
  incremental: boolean;
  /** Needs row tracking on the source tables. */
  rowTracking: boolean;
  reason: string;
}

/** Documented support per query shape (serverless only). Where the docs say a shape is supported the cost model can still choose a full recompute. */
export const QUERY_SHAPES: readonly QueryShape[] = [
  { id: "filter", label: "Filter and projection", sql: "SELECT order_id, amount FROM contoso.silver.orders WHERE amount > 0", incremental: true, rowTracking: true, reason: "SELECT expressions and WHERE are supported (deterministic functions only)." },
  { id: "aggregate", label: "GROUP BY aggregate", sql: "SELECT region, SUM(amount) FROM contoso.silver.orders GROUP BY region", incremental: true, rowTracking: false, reason: "GROUP BY is supported; keep the aggregate in the outermost query." },
  { id: "inner-join", label: "Inner join on a key", sql: "SELECT o.order_id, c.region FROM contoso.silver.orders o JOIN contoso.silver.customers c ON o.customer_id = c.customer_id", incremental: true, rowTracking: true, reason: "Inner and outer equi-joins are supported." },
  { id: "window", label: "Window function with PARTITION BY", sql: "SELECT order_id, SUM(amount) OVER (PARTITION BY customer_id) FROM contoso.silver.orders", incremental: true, rowTracking: false, reason: "OVER is supported when PARTITION BY columns are given." },
  { id: "now-in-select", label: "current_timestamp() in SELECT", sql: "SELECT order_id, current_timestamp() AS seen_at FROM contoso.silver.orders", incremental: false, rowTracking: false, reason: "Time functions in the SELECT list are non-deterministic and force a full recompute (allowed in a WHERE on one input)." },
  { id: "float-sum", label: "SUM over a DOUBLE column", sql: "SELECT region, SUM(CAST(amount AS DOUBLE)) FROM contoso.silver.orders GROUP BY region", incremental: false, rowTracking: false, reason: "Floating-point sums can be non-deterministic and force a full refresh; cast to DECIMAL to allow incremental." },
  { id: "recursive-cte", label: "Recursive CTE", sql: "WITH RECURSIVE t AS (...) SELECT * FROM t", incremental: false, rowTracking: false, reason: "WITH RECURSIVE falls back to a full recompute." },
];

export const shapeOf = (id: string): QueryShape => QUERY_SHAPES.find((s) => s.id === id) ?? QUERY_SHAPES[0];

/** Why the cost model may choose a full recompute even for a supported shape (docs: CostModelRejectionSubType). */
export const COST_MODEL_REJECTIONS: readonly { id: string; text: string }[] = [
  { id: "NUM_JOINS_THRESHOLD_EXCEEDED", text: "The query contains too many joins." },
  { id: "CHANGESET_SIZE_THRESHOLD_EXCEEDED", text: "Too many rows in the base tables changed." },
  { id: "TABLE_SIZE_THRESHOLD_EXCEEDED", text: "The base table size exceeded the threshold." },
  { id: "EXCESSIVE_OPERATOR_NESTING", text: "The query has many levels of operator nesting." },
];

/** The refresh badge of a materialized view: `incremental` when the shape is supported on serverless compute, else `full` (classic compute always recomputes in full). The result is always the same data. */
export function refreshOf(shapeId: string, opts: { serverless?: boolean } = {}): { badge: "incremental" | "full"; eligible: boolean; reason: string } {
  const s = shapeOf(shapeId);
  if (opts.serverless === false) return { badge: "full", eligible: false, reason: "Incremental refresh needs serverless compute; on classic compute a materialized view is always fully recomputed." };
  return { badge: s.incremental ? "incremental" : "full", eligible: s.incremental, reason: s.reason };
}

/* ── Expectations ─────────────────────────────────────────────────────────────────────────── */

export interface QcRow {
  /** Position in the batch, 1 to 12. */
  n: number;
  order_id: number;
  customer_id: number | null;
  amount: number;
  order_ts: string;
}

/** ILLUSTRATIVE order rows: 12 rows, 5 of them break at least one rule (rows 4, 7, 9, 11, 12). */
export const QC_ROWS: readonly QcRow[] = [
  { n: 1, order_id: 5001, customer_id: 101, amount: 40, order_ts: "2026-12-04T08:02:11" },
  { n: 2, order_id: 5002, customer_id: 102, amount: 120.5, order_ts: "2026-12-04T08:05:40" },
  { n: 3, order_id: 5003, customer_id: 103, amount: 75, order_ts: "2026-12-04T08:11:02" },
  { n: 4, order_id: 5004, customer_id: 101, amount: -12.5, order_ts: "2026-12-04T08:14:27" },
  { n: 5, order_id: 5005, customer_id: 104, amount: 220, order_ts: "2026-12-04T08:20:55" },
  { n: 6, order_id: 5006, customer_id: 102, amount: 15.25, order_ts: "2026-12-04T08:31:09" },
  { n: 7, order_id: 5007, customer_id: 103, amount: 0, order_ts: "2026-12-04T08:44:18" },
  { n: 8, order_id: 5008, customer_id: 105, amount: 310, order_ts: "2026-12-04T08:52:33" },
  { n: 9, order_id: 5009, customer_id: null, amount: 58.9, order_ts: "2026-12-04T09:03:47" },
  { n: 10, order_id: 5010, customer_id: 101, amount: 99.99, order_ts: "2026-12-04T09:10:01" },
  { n: 11, order_id: 5011, customer_id: null, amount: -3, order_ts: "2026-12-04T09:18:26" },
  { n: 12, order_id: 5012, customer_id: 102, amount: 64, order_ts: "1970-01-01T00:00:00" },
];

export interface Rule {
  /** The expectation's name (unique per dataset). */
  name: string;
  /** The SQL boolean expression. */
  expr: string;
  test: (row: QcRow) => boolean;
  /** What breaking it means, in a few words. */
  breaks: string;
}

export const RULES: readonly Rule[] = [
  { name: "valid_amount", expr: "amount > 0", test: (r) => r.amount > 0, breaks: "amount is zero or negative" },
  { name: "valid_customer", expr: "customer_id IS NOT NULL", test: (r) => r.customer_id !== null, breaks: "customer_id is missing" },
  { name: "valid_order_ts", expr: "order_ts >= '2026-01-01'", test: (r) => r.order_ts >= "2026-01-01", breaks: "order_ts is before 2026" },
];

export const ruleOf = (name: string): Rule => RULES.find((r) => r.name === name) ?? RULES[0];

/** The three actions (docs: ldp/expectations, "Action on invalid record"). */
export type ExpectAction = "warn" | "drop" | "fail";

export const ACTIONS: Record<ExpectAction, { label: string; sql: string; python: string; result: string }> = {
  warn: { label: "Warn (default)", sql: "EXPECT", python: "dp.expect", result: "Invalid records are written to the target; the counts are recorded." },
  drop: { label: "Drop", sql: "EXPECT ... ON VIOLATION DROP ROW", python: "dp.expect_or_drop", result: "Invalid records are dropped before data is written to the target; the count of dropped records is logged." },
  fail: { label: "Fail", sql: "EXPECT ... ON VIOLATION FAIL UPDATE", python: "dp.expect_or_fail", result: "Invalid records prevent the update from succeeding; manual intervention is needed before reprocessing." },
};

export interface RuleSetting {
  rule: Rule;
  action: ExpectAction;
}

/** Rule settings from a map of rule name → action (missing = warn, the default). */
export const settingsOf = (actions: Partial<Record<string, ExpectAction>>, rules: readonly Rule[] = RULES): RuleSetting[] => rules.map((rule) => ({ rule, action: actions[rule.name] ?? "warn" }));

/** One constraint clause: `CONSTRAINT valid_amount EXPECT (amount > 0) ON VIOLATION DROP ROW`. */
export const constraintSql = (rule: Rule, action: ExpectAction): string =>
  `CONSTRAINT ${rule.name} EXPECT (${rule.expr})${action === "drop" ? " ON VIOLATION DROP ROW" : action === "fail" ? " ON VIOLATION FAIL UPDATE" : ""}`;

/** The silver definition with the given constraints (the SQL the learner "writes"). */
export const silverSqlWith = (settings: readonly RuleSetting[]): string =>
  `CREATE OR REFRESH STREAMING TABLE ${SILVER_ID} (\n${settings.map((s) => `  ${constraintSql(s.rule, s.action)}`).join(",\n")}  \n)\nAS SELECT order_id, customer_id, region, price * qty AS amount, order_ts\nFROM STREAM(${BRONZE_ID})\nWHERE order_id IS NOT NULL;`;

export type RowOutcome = "pass" | "warn" | "drop" | "fail";

export interface RowResult {
  row: QcRow;
  /** Names of the rules the row breaks. */
  breaks: readonly string[];
  outcome: RowOutcome;
  /** False for rows after the one that failed the update. */
  processed: boolean;
}

/**
 * What the gate does to each row, in order. A row that passes every rule passes; one that breaks a `fail` rule stops the update (the rows after it
 * are not processed); otherwise one that breaks a `drop` rule is dropped; otherwise (only `warn` rules broken) it is kept and counted.
 */
export function rowOutcomes(rows: readonly QcRow[], settings: readonly RuleSetting[]): RowResult[] {
  let stopped = false;
  return rows.map((row) => {
    if (stopped) return { row, breaks: [], outcome: "pass" as const, processed: false };
    const bad = settings.filter((s) => !s.rule.test(row));
    const outcome: RowOutcome = !bad.length ? "pass" : bad.some((s) => s.action === "fail") ? "fail" : bad.some((s) => s.action === "drop") ? "drop" : "warn";
    if (outcome === "fail") stopped = true;
    return { row, breaks: bad.map((s) => s.rule.name), outcome, processed: true };
  });
}

export interface RuleCount {
  name: string;
  action: ExpectAction;
  passed: number;
  failed: number;
  /** False when the update failed: the docs say no metrics are recorded for a fail action. */
  recorded: boolean;
}

export interface ExpectationRun {
  results: readonly RowResult[];
  perRule: readonly RuleCount[];
  /** Rows written to the target (none when the update failed: the transaction is rolled back). */
  kept: readonly QcRow[];
  dropped: readonly QcRow[];
  /** Rows written although they broke a warn rule. */
  warned: readonly QcRow[];
  failedUpdate: boolean;
  /** The first row that broke a `fail` rule. */
  violation: RowResult | null;
  droppedRecords: number;
}

/** Runs a batch through the expectations: the counts per rule (every row is tested against every rule) and what is written. */
export function runExpectations(rows: readonly QcRow[], settings: readonly RuleSetting[]): ExpectationRun {
  const results = rowOutcomes(rows, settings);
  const violation = results.find((r) => r.outcome === "fail") ?? null;
  const failedUpdate = violation !== null;
  const seen = results.filter((r) => r.processed);
  const perRule: RuleCount[] = settings.map((s) => {
    const failed = failedUpdate ? 0 : seen.filter((r) => !s.rule.test(r.row)).length;
    return { name: s.rule.name, action: s.action, passed: failedUpdate ? 0 : seen.length - failed, failed, recorded: !failedUpdate };
  });
  const keptRows = failedUpdate ? [] : results.filter((r) => r.outcome === "pass" || r.outcome === "warn");
  const dropped = failedUpdate ? [] : results.filter((r) => r.outcome === "drop").map((r) => r.row);
  return {
    results,
    perRule,
    kept: keptRows.map((r) => r.row),
    dropped,
    warned: keptRows.filter((r) => r.outcome === "warn").map((r) => r.row),
    failedUpdate,
    violation,
    droppedRecords: dropped.length,
  };
}

/** The quarantine pattern (docs: expectation-patterns): every row is flagged `is_quarantined = NOT (all rules hold)`; valid and invalid rows are read through two views. */
export function quarantineSplit(rows: readonly QcRow[], rules: readonly Rule[] = RULES): { valid: readonly QcRow[]; quarantined: readonly QcRow[]; breaks: Readonly<Record<number, readonly string[]>> } {
  const breaks: Record<number, string[]> = {};
  for (const r of rows) breaks[r.n] = rules.filter((x) => !x.test(r)).map((x) => x.name);
  return { valid: rows.filter((r) => !breaks[r.n].length), quarantined: rows.filter((r) => breaks[r.n].length), breaks };
}

/** The quarantine definitions, following the docs' pattern (a private streaming table with an `is_quarantined` flag, then two views). Names ILLUSTRATIVE. */
export const QUARANTINE_SQL = `CREATE OR REFRESH PRIVATE STREAMING TABLE orders_quarantine (\n  CONSTRAINT quarantined_row EXPECT (${RULES.map((r) => r.expr).join(" AND ")})\n)\nPARTITIONED BY (is_quarantined)\nAS SELECT *,\n  NOT (${RULES.map((r) => `(${r.expr})`).join(" AND ")}) AS is_quarantined\nFROM STREAM(${BRONZE_ID});\n\nCREATE TEMPORARY VIEW valid_orders AS\nSELECT * FROM orders_quarantine WHERE is_quarantined = FALSE;\n\nCREATE TEMPORARY VIEW invalid_orders AS\nSELECT * FROM orders_quarantine WHERE is_quarantined = TRUE;`;

/** The `DataQualityMetrics` of a flow as the event log reports them (docs): `dropped_records` and per-expectation `passed_records` / `failed_records` (they count rule results, not what happened to the rows). */
export const qualityMetrics = (run: ExpectationRun, dataset: string = SILVER_ID): { dropped_records: number; expectations: { name: string; dataset: string; passed_records: number; failed_records: number }[] } => ({
  dropped_records: run.droppedRecords,
  expectations: run.perRule.map((p) => ({ name: p.name, dataset, passed_records: p.passed, failed_records: p.failed })),
});

/** The `flow_progress` event that carries the metrics (PLACEHOLDER values; see EVENT_LOG_NOTE). Null when the update failed (no metrics are recorded). */
export function qualityEvent(run: ExpectationRun, dataset: string = SILVER_ID): EventLogEntry | null {
  if (run.failedUpdate) return null;
  const details = { flow_progress: { status: "COMPLETED", metrics: { num_output_rows: run.kept.length }, data_quality: qualityMetrics(run, dataset) } };
  return {
    t: 0,
    id: "ev-q01",
    sequence: '{"seq":1}',
    origin: { ...ORIGIN, flow_name: dataset },
    timestamp: stamp(0),
    message: `Flow '${dataset}' is COMPLETED.`,
    level: "INFO",
    maturity_level: "STABLE",
    error: null,
    details: JSON.stringify(details),
    event_type: "flow_progress",
  };
}

/** The error text for a failed update, in the shape of the docs' example (`EXPECTATION_VIOLATION.VERBOSITY_ALL`); values come from the violating row. Null when no update failed. */
export function violationMessage(run: ExpectationRun, dataset: string = SILVER_ID): string | null {
  const v = run.violation;
  if (!v) return null;
  const input = JSON.stringify({ order_id: v.row.order_id, customer_id: v.row.customer_id, amount: v.row.amount, order_ts: v.row.order_ts });
  return `[EXPECTATION_VIOLATION.VERBOSITY_ALL] Flow '${dataset}' failed to meet the expectation. Violated expectations: '${v.breaks.join("', '")}'. Input data: '${input}'. Missing input data: false`;
}

/** The estate's bronze table of the Auto Loader scenario (re-exported so a lesson reads the name from one place). */
export const BRONZE_TABLE = TARGET.table;
