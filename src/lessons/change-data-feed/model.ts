import {
  CDF_COMMITS,
  CDF_ENABLED_AT,
  CDF_FIRST_VERSION,
  SILVER_BYTES,
  SILVER_ROWS,
  VACUUM_CASE,
  cdfCost,
  foldFeed,
  revenueByRegion,
  tableAt,
  tableChanges,
  type CdfRow,
  type ChangeType,
  type Region,
  type StripSpec,
} from "../change-desk";

/*
 * Lesson 08.04 · Change Data Feed: the arithmetic and the data behind the scenes. Rows, keys and the commit timeline (v12 to v15) come from the
 * kit's Change Data Feed model (../change-desk/estate.ts): ILLUSTRATIVE rows on a 10-row table, with the real silver.orders size
 * (../ledger-room) as the basis of the bytes meter. Everything about reads (bytes read, which versions a VACUUM removed) is MODELLED and says so on screen.
 */

export const VERSIONS: readonly number[] = CDF_COMMITS.map((c) => c.version);
export const FIRST = CDF_FIRST_VERSION;
export const LAST = VERSIONS[VERSIONS.length - 1];
export const ENABLED_AT = CDF_ENABLED_AT;
export const TABLE = "contoso.silver.orders";
export const GOLD = "contoso.gold.revenue";
export const SILVER_ROW_COUNT = SILVER_ROWS;

/** The commit of a version. */
export const commitOf = (v: number) => CDF_COMMITS.find((c) => c.version === v) ?? CDF_COMMITS[0];
/** The change rows of one commit, in the order the feed lists them. */
export const rowsOfCommit = (v: number): CdfRow[] => commitOf(v).cdf;
/** `table_changes(TABLE, from, to)`: the rows (an empty list on an error). */
export const rowsBetween = (from: number, to: number = LAST): CdfRow[] => {
  const r = tableChanges(from, to);
  return r.ok ? r.rows : [];
};

export const stripOf = (r: CdfRow): StripSpec => ({ type: r._change_type, version: r._commit_version, k: r.order_id });

/** Slots on the bulletin board. */
export const SLOTS = 8;
/** Which rows of a feed the board shows: all when they fit; else every insert and delete, then update pairs in order until the board is full. */
export function boardIndices(rows: readonly CdfRow[]): number[] {
  if (rows.length <= SLOTS) return rows.map((_, i) => i);
  const keep = new Set<number>();
  rows.forEach((r, i) => {
    if (r._change_type === "insert" || r._change_type === "delete") keep.add(i);
  });
  for (let i = 0; i < rows.length - 1 && keep.size < SLOTS; i++) {
    if (rows[i]._change_type === "update_preimage" && keep.size + 2 <= SLOTS) {
      keep.add(i);
      keep.add(i + 1);
    }
  }
  return [...keep].sort((a, b) => a - b);
}

/** `01:15:07`: the time part of a commit timestamp (UTC). */
export const clockOf = (iso: string): string => iso.slice(11, 19);

export const CHANGE_GLOSS: Record<ChangeType, string> = {
  insert: "a new row",
  update_preimage: "the row before an update",
  update_postimage: "the row after an update",
  delete: "a removed row",
};

/** Counts of each change type in a list of rows. */
export function countTypes(rows: readonly CdfRow[]): Record<ChangeType, number> {
  const out: Record<ChangeType, number> = { insert: 0, update_preimage: 0, update_postimage: 0, delete: 0 };
  rows.forEach((r) => (out[r._change_type] += 1));
  return out;
}

/* ── The bytes meter (MODELLED) ───────────────────────────────────────────────────────────── */

/** Share of silver's rows that change in one nightly commit: illustrative. */
export const RATES = [0.001, 0.01, 0.1, 0.5] as const;
export const rateLabel = (rate: number): string => `${Math.round(rate * 1000) / 10}%`;

export function fmtBytes(n: number): string {
  if (n < 1000) return `${Math.round(n)} B`;
  if (n < 1e6) return `${(n / 1e3).toFixed(n < 1e5 ? 1 : 0)} KB`;
  return `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} MB`;
}

export interface Reads {
  /** Whole-table rescan: the real size of silver.orders. */
  scan: number;
  /** The change rows of `commits` commits. */
  feed: number;
  rows: number;
  ratio: number;
}

/** MODELLED: rescanning silver once vs reading the change rows of `commits` commits that each changed `rate` of its rows. */
export function readsFor(rate: number, commits: number): Reads {
  const c = cdfCost(rate);
  const feed = c.feedBytes * commits;
  return { scan: SILVER_BYTES, feed, rows: c.changedRows * commits, ratio: SILVER_BYTES / feed };
}
export const fmtRatio = (x: number): string => (x >= 10 ? `${Math.round(x)}×` : `${x.toFixed(1)}×`);

/* ── The gold aggregator ──────────────────────────────────────────────────────────────────── */

export const REGIONS: readonly Region[] = ["West", "East", "North", "South"];

/** Gold's revenue by region: current at `start - 1`, then the feed of versions start to latest folded in. Equals a rescan of silver at `latest`. */
export function goldAfter(start: number, latest: number) {
  const base = revenueByRegion(tableAt(start - 1));
  const rows = latest >= start ? rowsBetween(start, latest) : [];
  const folded = foldFeed(base, rows);
  const rescan = revenueByRegion(tableAt(latest));
  return { base, folded, rescan, rows, same: REGIONS.every((r) => Math.abs(folded[r] - rescan[r]) < 0.005) };
}

/* ── VACUUM and the expired feed (MODELLED) ───────────────────────────────────────────────── */

export const OLDEST_AFTER_VACUUM = VACUUM_CASE.oldestReadable;
export const expiredAfterVacuum = (v: number): boolean => v < OLDEST_AFTER_VACUUM;

/** Two change rows per commit for the bulletin board (its first and last), newest commit first: the slot order of the board. */
export const SAMPLE: readonly StripSpec[] = [...VERSIONS].reverse().flatMap((v) => {
  const rows = rowsOfCommit(v);
  return [rows[0], rows[rows.length - 1]].map(stripOf);
});

/** The two slots (of 8) a commit's sample strips take: newest commit on top. */
export const slotsOfVersion = (v: number): [number, number] => {
  const i = [...VERSIONS].reverse().indexOf(v);
  return [i * 2, i * 2 + 1];
};

/* ── Error texts ──────────────────────────────────────────────────────────────────────────── */

/** The message template of open-source Delta's error class DELTA_MISSING_CHANGE_DATA (delta-error-classes.json); Databricks wording may differ. */
export const missingChangeData = (from: number, to: number): string =>
  `[DELTA_MISSING_CHANGE_DATA] Error getting change data for range [${from} , ${to}] as change data was not recorded for version [${from}]. If you've enabled change data feed on this table, use \`DESCRIBE HISTORY\` to see when it was first enabled. Otherwise, to start recording change data, use \`ALTER TABLE table_name SET TBLPROPERTIES (delta.enableChangeDataFeed=true)\`.`;

/** The outcome of `table_changes(TABLE, from)` after a VACUUM (modelled): rows, or the GENERIC error of the kit (not a quote of a Databricks message). */
export function readAfterVacuum(from: number, vacuumed: boolean): { ok: true; rows: CdfRow[] } | { ok: false; message: string } {
  const r = tableChanges(from, LAST, { vacuumed });
  return r.ok ? { ok: true, rows: r.rows } : { ok: false, message: r.error.message };
}
