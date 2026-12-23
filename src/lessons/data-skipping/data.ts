import { FILTERS, STATS_DEFAULT_COLS, fmtBytes, fmtCount, makeSkipTable, prune, type PruneResult, type SkipFile } from "../tuning-shop";
import { engine, filesSkipped, skipping, type SkipQuery } from "../tuning-artifacts";
import { plural } from "../ledger-room/artifacts";

/*
 * Lesson 11.02 · Data skipping: the numbers. Two kinds, never mixed:
 *   ILLUSTRATIVE  the wall: 100 files of about 250 MB of one year of orders, made by `makeSkipTable` (../tuning-shop/estate.ts) in two layouts. `prune` is the
 *                 pure min/max rule of data skipping. The table has 45 columns so that column 40 (`loyalty_tier`) falls past the default 32 statistics columns.
 *   REAL          step 7: `skipping()` from ../tuning-artifacts, captured from open-source Delta Lake on Apache Spark on a laptop (about 100 files; the clustered
 *                 table has 99). That run limited statistics to 3 columns (`delta.dataSkippingNumIndexedCols = 3`) so a 6-column table could show the case.
 */

export { fmtBytes, fmtCount, plural, STATS_DEFAULT_COLS };

export type WallLayout = "date" | "random";
export const TABLES: Record<WallLayout, SkipFile[]> = { date: makeSkipTable("date"), random: makeSkipTable("random") };

export type FilterId = "dateEq" | "dateRange" | "customerEq" | "both";
export const FILTER_ORDER: readonly FilterId[] = ["dateEq", "dateRange", "customerEq", "both"];
export const FILTER_SHORT: Record<FilterId, string> = { dateEq: "Day", dateRange: "Month", customerEq: "Customer", both: "Both" };

export const runFilter = (layout: WallLayout, filter: keyof typeof FILTERS, numIndexedCols = STATS_DEFAULT_COLS): PruneResult => prune(TABLES[layout], FILTERS[filter].preds, { numIndexedCols });

/** The Predict: `order_date = '2026-03-01'` on the date-ordered wall. */
export const PREDICT = runFilter("date", "dateEq");
export const PREDICT_FILE = PREDICT.kept[0];
export const PREDICT_N = PREDICT.filesRead;

/** Column 40 of the illustrative table: no statistics by default, statistics once the limit covers it. */
export const TIER_COL = 40;
export const WIDE_COLS = 45;
export const MORE_COLS = 45;

/* ── REAL: the captured run ─────────────────────────────────────────────────────────────────── */

const A = skipping();
const E = engine();
export const REAL = {
  title: A.title,
  provenance: A.provenance,
  spark: E.sparkVersion,
  delta: E.deltaVersion,
  rows: A.meta.rows,
  ddl: A.meta.ddl,
  /** Label shown next to every real number. */
  label: `captured from a real run of open-source Delta Lake ${E.deltaVersion} on Apache Spark ${E.sparkVersion} on a laptop`,
  clustered: A.layouts.clustered,
  random: A.layouts.random,
  withStats: A.statsColumnsProperty,
  explain: A.explainClusteredOneDay,
  later: A.alterPropertyLaterWrite,
};

export type RealLayout = "clustered" | "random";
export type RealFilter = "day" | "week" | "ts";

export interface RealCase {
  q: SkipQuery;
  /** Which captured table answered. */
  table: "clustered" | "random" | "clustered + stats column";
  /** The columns with statistics in that table. */
  stats: readonly string[];
  skipped: number;
}

/** The captured scan numbers for a layout, a filter and whether `order_ts` has statistics (only the clustered table has that variant). */
export function realCase(layout: RealLayout, filter: RealFilter, tsStats: boolean): RealCase {
  const key = filter === "day" ? "one-day" : filter === "week" ? "one-week" : "order-ts-day";
  if (filter === "ts" && tsStats && REAL.withStats.supported) {
    const q = REAL.withStats.queries["order-ts-day"];
    if (q) return { q, table: "clustered + stats column", stats: REAL.withStats.statsColumns, skipped: filesSkipped(q) };
  }
  const L = layout === "random" ? REAL.random : REAL.clustered;
  const q = L.queries[key];
  if (!q) throw new Error(`data-skipping: ${layout} ${key} was not captured`);
  return { q, table: layout, stats: L.statsColumns, skipped: filesSkipped(q) };
}

export const realRead = (layout: RealLayout, filter: RealFilter, tsStats = false): string => {
  const c = realCase(layout, filter, tsStats);
  return `${c.q.filesRead} of ${c.q.totalFiles}`;
};

/** One captured file: its path, size and the parsed `stats` of its `add` action. */
export function realAdd(layout: RealLayout, i: number) {
  const L = layout === "random" ? REAL.random : REAL.clustered;
  const s = L.statsSample[Math.min(i, L.statsSample.length - 1)];
  return { path: s.path, size: s.size, stats: s.stats };
}
