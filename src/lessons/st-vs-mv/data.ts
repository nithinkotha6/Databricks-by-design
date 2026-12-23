import { CORRECTION, CORRECTION_STAGES, CUSTOMERS, ORDER_BATCHES, correctionState, refreshOf, type CorrectionStage, type Customer, type JoinedRow } from "../pipeline-line";

/*
 * Lesson 09.02 · Streaming Tables vs Materialized Views: the lesson's data and its small models. The scenario (customers, orders, the correction, the
 * two tables' rows at each stage) is the kit's `correctionState` (../pipeline-line/estate.ts): ILLUSTRATIVE rows. Facts about refresh come from the Azure
 * Databricks docs (ldp/concepts/streaming-tables, ldp/concepts/materialized-views, ldp/incremental-refresh, read Dec 2026). The kit's `refreshOf` gives the
 * badge; its `reason` texts are the kit author's reading, so the reasons shown here are written locally from the docs table. MODELLED (invented constants,
 * labelled on screen): the row counts of step 5 and everything in step 7.
 */

export { CORRECTION, CORRECTION_STAGES, CUSTOMERS, correctionState, refreshOf };
export type { CorrectionStage, JoinedRow };

/** The two order batches joined with the customers as first loaded (step 2: no correction yet). */
export const ORDER_BATCHES_ROWS: readonly (readonly JoinedRow[])[] = ORDER_BATCHES.map((b) => b.map((o) => ({ ...o, region: CUSTOMERS.find((c) => c.customer_id === o.customer_id)?.region ?? "?" })));

export const customerName = (id: number): string => CUSTOMERS.find((c) => c.customer_id === id)?.name ?? "?";

/** Order ids whose region differs from the customers table (`customers`) now. */
export const staleOf = (rows: readonly JoinedRow[], customers: readonly Customer[]): number[] => rows.filter((r) => customers.find((c) => c.customer_id === r.customer_id)?.region !== r.region).map((r) => r.order_id);

export const money = (n: number): string => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Stage k of the break-it scenario: 0 loaded, 1 corrected, 2 arrived, 3 refreshed. */
export const stageOf = (k: number) => correctionState(CORRECTION_STAGES[Math.max(0, Math.min(3, k))]);

/* ── Step 5: query shapes ─────────────────────────────────────────────────────────────────── */

export interface Shape {
  /** The kit's QUERY_SHAPES id (the badge comes from `refreshOf`). */
  id: string;
  label: string;
  sql: string;
  /** Why, from the docs' support table (written locally). */
  why: string;
}

export const SHAPES: readonly Shape[] = [
  {
    id: "aggregate",
    label: "Group by",
    sql: "SELECT order_date, region,\n  SUM(amount) AS amount\nFROM contoso.silver.orders\nGROUP BY order_date, region",
    why: "GROUP BY is supported. Only the groups whose source rows changed need new results: the docs' example updates three rows of a report instead of all of it.",
  },
  {
    id: "inner-join",
    label: "Inner join",
    sql: "SELECT o.order_id, o.amount, c.region\nFROM contoso.silver.orders o\nJOIN contoso.silver.customers c\n  ON o.customer_id = c.customer_id",
    why: "Joins are supported: the refresh works from the rows that changed in either table. Some operations, joins among them, need row tracking on the source tables.",
  },
  {
    id: "now-in-select",
    label: "now() in SELECT",
    sql: "SELECT order_id,\n  current_timestamp() AS seen_at\nFROM contoso.silver.orders",
    why: "A time function in the SELECT list gives a different answer on every run, so every refresh recomputes in full. (In a WHERE on one table it is allowed.)",
  },
  {
    id: "float-sum",
    label: "SUM of DOUBLE",
    sql: "SELECT region,\n  SUM(CAST(amount AS DOUBLE))\nFROM contoso.silver.orders\nGROUP BY region",
    why: "Summing floating-point numbers can give different results from run to run, which forces a full refresh. Casting to DECIMAL lets it refresh incrementally.",
  },
];

/** MODELLED: the table has this many rows and a refresh finds this many changed. */
export const TABLE_ROWS = 1000;
export const CHANGED_ROWS = 40;

/* ── Step 7: latency vs cost vs correctness (MODELLED) ────────────────────────────────────── */

export type Out = "st" | "mv";
export type MvKind = "incremental" | "full";

export const EVERY_MIN = [1, 5, 15, 60, 360, 1440] as const;

/** All invented constants of the model: new rows a minute, rows in the table, share of rows a day whose customer is corrected, compute seconds. */
export const MODEL = { arrivalsPerMin: 20, tableRows: 100_000, correctedPerDay: 1000, fixedSec: 30, perRowSec: 0.002 } as const;

export interface Trade {
  /** Seconds one update takes. */
  updateSec: number;
  /** The update interval actually kept: an update that takes longer than the interval runs back to back. */
  everySec: number;
  updatesPerDay: number;
  computeHours: number;
  avgWaitSec: number;
  /** Rows a single update reads or recomputes. */
  rows: number;
}

export function tradeOf(everyIdx: number, out: Out, mvKind: MvKind): Trade {
  const minutes = EVERY_MIN[Math.max(0, Math.min(EVERY_MIN.length - 1, everyIdx))];
  const fresh = MODEL.arrivalsPerMin * minutes;
  const touched = (MODEL.correctedPerDay * minutes) / 1440;
  const rows = out === "st" ? fresh : mvKind === "incremental" ? fresh + touched : MODEL.tableRows + fresh;
  const updateSec = MODEL.fixedSec + MODEL.perRowSec * rows;
  const everySec = Math.max(minutes * 60, updateSec);
  const updatesPerDay = 86400 / everySec;
  return { updateSec, everySec, updatesPerDay, computeHours: (updatesPerDay * updateSec) / 3600, avgWaitSec: everySec / 2 + updateSec, rows };
}

export function fmtDur(sec: number): string {
  if (sec < 90) return `${Math.round(sec)} s`;
  if (sec < 5400) return `${Math.round(sec / 60)} min`;
  return `${(sec / 3600).toFixed(sec < 36000 ? 1 : 0)} h`;
}

export const fmtEvery = (min: number): string => (min >= 60 ? `${min / 60} h` : `${min} min`);
export const fmtHours = (h: number): string => `${h.toFixed(h < 10 ? 1 : 0)} h`;
export const fmtRows = (n: number): string => Math.round(n).toLocaleString("en-US");
