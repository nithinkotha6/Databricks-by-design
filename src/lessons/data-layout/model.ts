import { BIG, GB, LAYOUT_FACTS, QUERIES, TB, WORKLOADS, autoKeys, filesScanned, fmtBytes, fmtCount, maintenance, sum, type LayoutId, type LayoutKey, type LayoutSpec, type ScanResult, type Workload } from "../tuning-shop";
import { layout, layoutResult, type LayoutKey as RealLayout, type LayoutQueryKey } from "../tuning-artifacts";

/*
 * Lesson 11.03 · Data layout: the numbers. Everything here is MODELLED on an illustrative 1 TB `contoso.silver.orders` (4,096 files of 256 MB) except the
 * `real*` helpers, which read the captured run (Delta Lake 4.0.0 on Apache Spark 4.0.1, a laptop, 1,000,000 invented rows in 32 files).
 *
 * `scan()` is the kit's `filesScanned` with ONE change: the kit gives a two-key layout a perfect grid, so a filter on one key reads a thin slice. The real run
 * did not: a date-only filter read 28 of 32 files (Z-ORDER) and 24 of 32 (liquid clustering). The docs say more keys can hurt a single-column filter on tables
 * under 10 TB. So for a layout with two keys, `scan()` applies the captured read share (read / 32) to the 4,096 files. Labelled "modelled" wherever shown.
 */

export type QueryId = "dayOne" | "week" | "customerOne" | "both";
export const QUERY_IDS: readonly QueryId[] = ["dayOne", "week", "customerOne", "both"];
export const QUERY_LABEL: Record<QueryId, string> = { dayOne: "One day", week: "One week", customerOne: "One customer", both: "Customer + month" };
/** Segment labels of the query control (the panel is about 232 px wide). */
export const QUERY_SHORT: Record<QueryId, string> = { dayOne: "Day", week: "Week", customerOne: "Cust", both: "Cust+mo" };

export type KeyChoice = "date" | "customer" | "both";
export const KEY_SET: Record<KeyChoice, readonly LayoutKey[]> = { date: ["order_date"], customer: ["customer_id"], both: ["order_date", "customer_id"] };
export const KEY_LABEL: Record<KeyChoice, string> = { date: "date", customer: "customer", both: "both" };
export const keysText = (keys: readonly LayoutKey[]): string => (keys.length ? keys.join(", ") : "none");

export const FILES = BIG.files;

/* ── The captured run ─────────────────────────────────────────────────────────────────────────── */

const REAL_QUERY: Record<QueryId, LayoutQueryKey> = { dayOne: "date", week: "date", customerOne: "customer", both: "both" };

/** Files the captured run read for a query (of `total`). */
export function realRead(layout: RealLayout, q: QueryId): { read: number; total: number } {
  const r = layoutResult(layout).queries[REAL_QUERY[q]];
  return { read: r.filesRead, total: r.totalFiles };
}

/** Read share of a two-key layout, from the capture. */
function twoKeyShare(kind: "zorder" | "liquid", q: QueryId): number {
  const r = realRead(kind, q);
  return r.read / r.total;
}

/** The captured `PARTITIONED BY (customer_id)` run: directories, files and the average file size. */
export function realRooms(): { directories: number; files: number; avgBytes: number } {
  const s = layoutResult("partitionedByCustomer").shape;
  return { directories: s.partitionDirectories, files: s.numFiles, avgBytes: s.sizes.avgBytes ?? 0 };
}

/** The captured OPTIMIZE commits: the first one, and the one after a 100,000-row append (files removed and added). */
export function realOptimize(kind: "zorder" | "liquid"): { first: { removed: number; added: number }; append: { removed: number; added: number }; appendedRows: number } {
  const l = layoutResult(kind);
  const a = l.afterAppendOptimize;
  return {
    first: { removed: l.optimizeCommit?.removeCount ?? 0, added: l.optimizeCommit?.addCount ?? 0 },
    append: { removed: a?.commit.removeCount ?? 0, added: a?.commit.addCount ?? 0 },
    appendedRows: a?.appendedRows ?? 0,
  };
}

/** The captured key change of the liquid table: ALTER TABLE ... CLUSTER BY (customer_id), then OPTIMIZE (nothing), then OPTIMIZE FULL. */
export function realChange(): { alterAdded: number; alterRemoved: number; before: Record<QueryId, number>; fullRemoved: number; fullAdded: number; after: Record<QueryId, number>; total: number } | null {
  const c = layout().layouts.liquidChangeKeys;
  const full = c?.afterOptimizeFull;
  if (!c || !full || !full.supported) return null;
  const pick = (q: { date: { filesRead: number }; customer: { filesRead: number }; both: { filesRead: number } }): Record<QueryId, number> => ({ dayOne: q.date.filesRead, week: q.date.filesRead, customerOne: q.customer.filesRead, both: q.both.filesRead });
  return {
    alterAdded: c.alterCommit.addCount,
    alterRemoved: c.alterCommit.removeCount,
    before: pick(c.queriesAfterAlterBeforeOptimize),
    fullRemoved: full.commit.removeCount,
    fullAdded: full.commit.addCount,
    after: pick(full.queries),
    total: full.queries.date.totalFiles,
  };
}

export const REAL = {
  /** Same date filter on the customer-partitioned copy vs the date-partitioned copy: a ratio of best times from one laptop, not a duration. */
  dateFilterRatio: (): number => layoutResult("partitionedByCustomer").queries.date.bestSeconds / layoutResult("partitionedByDate").queries.date.bestSeconds,
};

/* ── The modelled 1 TB table ──────────────────────────────────────────────────────────────────── */

const twoKeys = (spec: LayoutSpec): boolean => (spec.layout === "zorder" || spec.layout === "liquid" || spec.layout === "liquidAuto") && (spec.keys ?? KEY_SET.both).length === 2;

/** Files a query reads under a layout (MODELLED; see the header). `stale` is the share of files that arrived after the last OPTIMIZE ... ZORDER BY. */
export function scan(spec: LayoutSpec, q: QueryId): ScanResult {
  const base = filesScanned(spec, QUERIES[q]);
  if (!twoKeys(spec)) return base;
  const query = QUERIES[q];
  const kind = spec.layout === "zorder" ? "zorder" : "liquid";
  const stale = spec.stale ?? (spec.layout === "zorder" ? 0.2 : 0);
  const dateIngest = query.days === null ? FILES : Math.min(FILES, Math.ceil((query.days / BIG.days) * FILES) + 1);
  const unsorted = stale * (query.customer && query.days === null ? FILES : dateIngest);
  const files = Math.max(1, Math.min(FILES, Math.round((1 - stale) * twoKeyShare(kind, q) * FILES + unsorted)));
  const dateOnly = q === "dayOne" || q === "week";
  const note = dateOnly ? "Two keys share each file's range, so a date-only filter skips little." : "The filter matches a key: only the matching tiles are read.";
  return { files, total: FILES, bytes: files * BIG.fileBytes, rooms: 0, note: stale > 0 ? `${note} ${Math.round(stale * 100)}% of the files are unsorted.` : note };
}

export const specOf = (layout: LayoutId, keys?: readonly LayoutKey[], stale = 0): LayoutSpec => ({ layout, keys, stale });

/** Weighted files a workload reads under a layout. */
export function workloadScan(spec: LayoutSpec, w: Workload): number {
  const total = sum(w.mix.map((m) => m.weight)) || 1;
  return sum(w.mix.map((m) => scan(spec, m.query as QueryId).files * m.weight)) / total;
}

export { WORKLOADS, autoKeys, maintenance, fmtBytes, fmtCount, GB, TB, BIG, LAYOUT_FACTS };

/** Cards print "6 of 4,096 files". */
export const readText = (r: ScanResult): string => `${fmtCount(r.files)} of ${fmtCount(r.total)} files`;
export const share = (r: ScanResult): number => (r.total ? r.files / r.total : 0);

/* ── Rooms: table partitions ──────────────────────────────────────────────────────────────────── */

/** The scene draws 12 of the 730 date rooms (days 1 to 12 of March). */
export const SAMPLE_ROOMS = 12;
export const roomLabel = (i: number): string => `03-${String(i + 1).padStart(2, "0")}`;
/** Which of the 12 drawn rooms a query opens (the rest are pruned). A customer filter opens every room. */
export function openRooms(q: QueryId): number[] {
  const all = Array.from({ length: SAMPLE_ROOMS }, (_, i) => i);
  if (q === "dayOne") return [0];
  if (q === "week") return all.slice(0, 7);
  return all;
}
