import {
  AUDIT_ROWS,
  COLUMN_LINEAGE_ROWS,
  impactOf,
  lineageNode,
  SERVICE_PRINCIPAL,
  TABLE_LINEAGE_ROWS,
  type AuditRow,
  type LineageNodeId,
} from "../security-office";
import type { Source } from "./store";

/*
 * 05.06 · Lineage & Audit Trails: the lesson's own data. The graph, the lineage rows and the audit rows come from the shared estate
 * (../security-office/estate.ts: illustrative names, placeholder values). This file adds what the lesson needs on top:
 *   · the documented column lists of the two lineage system tables (names and types from "Lineage system tables reference")
 *   · the rows the Inspect drawer shows (the estate's rows plus one dashboard read), the graph edges each row lights
 *   · the sources a learner can change (step 1), the Predict candidates (step 4), the audit events and gates (step 7)
 */

export const SOURCE_NOTE = "Shape from the Azure Databricks docs; values are placeholders.";
export const short = (full: string): string => full.replace(/^contoso\./, "");

/* ── Step 1: which column changes ─────────────────────────────────────────────────────────── */

export const SOURCES: Record<Source, { node: LineageNodeId; label: string; column: string }> = {
  orders: { node: "t_bronze_orders", label: "bronze.orders", column: "price" },
  shipments: { node: "t_bronze_shipments", label: "bronze.shipments_raw", column: "ship_ts" },
};

/** Everything that depends on the changed table: the nodes downstream plus the notebooks, pipelines and jobs that ran them. */
export const IMPACT: Record<Source, LineageNodeId[]> = { orders: impactOf(SOURCES.orders.node), shipments: impactOf(SOURCES.shipments.node) };

const ENTITY_KINDS = ["notebook", "pipeline", "job"];
export const kindsOf = (ids: readonly LineageNodeId[]) => {
  const kinds = ids.map((id) => lineageNode(id)?.kind);
  return {
    tables: kinds.filter((k) => k === "table" || k === "view").length,
    entities: kinds.filter((k) => k && ENTITY_KINDS.includes(k)).length,
    dashboards: kinds.filter((k) => k === "dashboard").length,
  };
};

/* ── Step 4: the Predict ──────────────────────────────────────────────────────────────────── */

/** What the learner can mark: the gold side of the graph (two tables, the view and the dashboard that reads it). */
export const CANDIDATES: ReadonlyArray<{ id: LineageNodeId; label: string }> = [
  { id: "t_gold_revenue", label: "gold.revenue" },
  { id: "v_revenue_daily", label: "gold.v_revenue_daily (the view)" },
  { id: "dash_revenue", label: "Revenue overview (the dashboard)" },
  { id: "t_gold_fact_shipments", label: "gold.fact_shipments" },
];
export const CORRECT_PICKS: readonly LineageNodeId[] = CANDIDATES.map((c) => c.id).filter((id) => IMPACT.orders.includes(id));

/* ── Step 6: the lineage system tables (documented columns; the values are placeholders) ──── */

type Col = readonly [name: string, type: string];
const S = "string";
const SOURCE_COLS: Col[] = [["source_table_full_name", S], ["source_table_catalog", S], ["source_table_schema", S], ["source_table_name", S], ["source_path", S], ["source_type", S]];
const TARGET_COLS: Col[] = [["target_table_full_name", S], ["target_table_catalog", S], ["target_table_schema", S], ["target_table_name", S], ["target_path", S], ["target_type", S]];
const HEAD: Col[] = [["account_id", S], ["metastore_id", S], ["workspace_id", S], ["entity_type", S], ["entity_id", S], ["entity_run_id", S]];
const TAIL: Col[] = [["created_by", S], ["event_time", "timestamp"], ["event_date", "date"], ["record_id", S], ["event_id", S], ["statement_id", S], ["entity_metadata", "struct"], ["direct_access", "boolean"]];

/** system.access.table_lineage: every column in the docs' schema. */
export const TABLE_LINEAGE_COLUMNS: readonly Col[] = [...HEAD, ...SOURCE_COLS, ...TARGET_COLS, ...TAIL];
/** system.access.column_lineage: the same plus the two column names. */
export const COLUMN_LINEAGE_COLUMNS: readonly Col[] = [...HEAD, ...SOURCE_COLS, ["source_column_name", S], ...TARGET_COLS, ["target_column_name", S], ...TAIL];

/** The columns the drawer prints for each row (the rest are in the schema list below the rows). */
export const TABLE_SHOWN = ["entity_type", "source_table_full_name", "source_type", "target_table_full_name", "target_type", "event_time", "created_by"] as const;
export const COLUMN_SHOWN = ["entity_type", "source_table_full_name", "source_column_name", "target_table_full_name", "target_column_name", "event_time", "created_by"] as const;

export interface LineageRow {
  id: string;
  cells: Record<string, string>;
  /** The edge (index into LINEAGE_FLOW) and the nodes this row lights, or the column hop (index into COLUMN_THREADS[0].hops). */
  edge?: number;
  hop?: number;
  nodes: LineageNodeId[];
}

const sp = SERVICE_PRINCIPAL.applicationId;
const by = (c: string): string => (c === SERVICE_PRINCIPAL.name ? sp : c);
const NODE_ROWS: Array<Pick<LineageRow, "edge" | "nodes">> = [
  { edge: 0, nodes: ["t_bronze_orders", "nb_clean_orders", "t_silver_orders"] },
  { edge: 1, nodes: ["t_silver_orders", "pl_revenue", "t_gold_revenue"] },
  { edge: 2, nodes: ["t_gold_revenue", "v_revenue_daily"] },
];

/** The estate's three table-lineage rows, then a dashboard that only reads the view (a source and no target: a read). */
export const TABLE_ROWS: readonly LineageRow[] = [
  ...TABLE_LINEAGE_ROWS.map((r, i) => ({ id: `t${i}`, cells: { ...r, created_by: by(r.created_by), target_table_full_name: r.target_table_full_name } as Record<string, string>, ...NODE_ROWS[i] })),
  {
    id: "t3",
    cells: { entity_type: "DASHBOARD_V3", entity_id: "400000000000004", source_table_full_name: "contoso.gold.v_revenue_daily", source_type: "VIEW", target_table_full_name: "NULL", target_type: "NULL", created_by: "maya.chen@contoso.com", event_time: "2026-12-02T06:30:12.000+00:00" },
    edge: 3,
    nodes: ["v_revenue_daily", "dash_revenue"],
  },
];

export const COLUMN_ROWS: readonly LineageRow[] = COLUMN_LINEAGE_ROWS.map((r, i) => ({
  id: `c${i}`,
  cells: { ...r, created_by: sp } as Record<string, string>,
  hop: i,
  nodes: i === 0 ? (["t_bronze_orders", "t_silver_orders"] as LineageNodeId[]) : (["t_silver_orders", "t_gold_revenue"] as LineageNodeId[]),
}));

export const ROWS_BY_ID: Record<string, LineageRow> = Object.fromEntries([...TABLE_ROWS, ...COLUMN_ROWS].map((r) => [r.id, r]));

/** One lineage row as a line for the records board: `02:11:02 NOTEBOOK bronze.orders → silver.orders`. */
export const lineageLine = (r: LineageRow): string => {
  const c = r.cells;
  const target = c.target_table_full_name === "NULL" ? "(read only)" : short(c.target_table_full_name);
  return `${c.event_time.slice(11, 19)} ${c.entity_type} ${short(c.source_table_full_name)} → ${target}`;
};

/* ── Step 7: the audit events ─────────────────────────────────────────────────────────────── */

export interface AuditEvent {
  row: AuditRow;
  /** Initials on the puck. */
  who: string;
  /** The gate (0–2) the person goes to. */
  gate: number;
  denied: boolean;
}

const INITIALS: Record<string, string> = { "maya.chen@contoso.com": "MC", "raj.patel@contoso.com": "RP", "chris.foster@contoso.com": "CF" };
const GATE_OF: Record<string, number> = { "contoso.hr.employees": 0, "contoso.gold": 1, "contoso.gold.revenue": 2 };
const objectOfRow = (r: AuditRow): string => r.request_params.full_name_arg ?? r.request_params.securable_full_name ?? r.request_params.table_full_name ?? "";

export const AUDIT_EVENTS: readonly AuditEvent[] = AUDIT_ROWS.map((row) => ({
  row,
  who: INITIALS[row.user_identity.email] ?? "??",
  gate: GATE_OF[objectOfRow(row)] ?? 0,
  denied: row.response.statusCode >= 400,
}));

/** The three gates: what each one guards (real names, same in both views). */
export const GATE_LABELS: readonly string[] = ["hr.employees", "gold", "gold.revenue"];

/** The columns of system.access.audit the tape prints (all documented). */
export const AUDIT_SHOWN = "event_time · action_name · user_identity.email · response.statusCode";
export const AUDIT_RETENTION = "395 days";
