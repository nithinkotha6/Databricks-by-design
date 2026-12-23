import { fmtInt } from "../ledger-room/artifacts";
import { file, LAST_VERSION, liveAt, sumBytes, sumRows, type FileId } from "../ledger-room/story";
import { FIRST_NEW } from "./world";

/*
 * What the lesson computes from the real table: which files a column's statistics can rule out for a
 * statement, and how many rows and bytes the statement would rewrite. This table was written by delta-rs and
 * its history has no UPDATE, no MERGE, and no partial DELETE, so every outcome here is CONSTRUCTED: the
 * files, row counts, sizes, and min/max statistics are the real ones; the rewritten file's size is ASSUMED
 * to equal the size of the file it replaces; a new file's name is illustrative.
 */

export const NEXT_VERSION = LAST_VERSION + 1;
/** The live files at the table's current version (B to L: file A was removed at v4). */
export const LIVE: readonly FileId[] = liveAt(LAST_VERSION);
export const TABLE_ROWS = sumRows(LIVE);
export const TABLE_BYTES = sumBytes(LIVE);

/** Assumed: a Parquet file holding a handful of rows is a few KB (schema, statistics, one page per column). */
export const SMALL_BYTES = 4_000;
/** Illustrative: the Delta protocol's own example of a deletion vector is 40 bytes. */
export const DV_BYTES = 40;

export const letterAt = (slot: number) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[slot] ?? "?";
/** `plural` for a sign (upper-case) word: "FILE", "FILES". */
export const pluralUp = (n: number, one: string) => (n === 1 ? one : `${one}S`);
export const TABLE = "contoso.silver.orders";

/* ── Statistics ───────────────────────────────────────────────────────────────────────────── */

const bound = (id: FileId, kind: "minValues" | "maxValues", column: string) => file(id).stats[kind][column];
const num = (v: string | number | undefined) => Number(v);
/** A file's min/max for a column cannot rule the key out. */
const mayHold = (id: FileId, column: string, key: number) => num(bound(id, "minValues", column)) <= key && key <= num(bound(id, "maxValues", column));
const mid = (id: FileId, column: string) => Math.floor((num(bound(id, "minValues", column)) + num(bound(id, "maxValues", column))) / 2);

/** An order in the middle of file F, H, and K, and the first order ID past every file's maximum. */
export const KEY = { F: mid("F", "order_id"), H: mid("H", "order_id"), K: mid("K", "order_id"), NEW: num(bound("L", "maxValues", "order_id")) + 1 } as const;

const loCustomer = Math.max(...LIVE.map((id) => num(bound(id, "minValues", "customer_id"))));
const hiCustomer = Math.min(...LIVE.map((id) => num(bound(id, "maxValues", "customer_id"))));
/** Three customers inside the range every live file's statistics cover. */
export const CUSTOMERS = [0.05, 0.4, 0.8].map((f) => Math.round(loCustomer + (hiCustomer - loCustomer) * f));
/** The customer_id range that every live file's min/max covers. */
export const CUSTOMER_RANGE = { lo: loCustomer, hi: hiCustomer } as const;

/** The first day after the three oldest live files: `order_ts < CUTOFF` matches every row of B, C, and D. */
const CUTOFF = String(bound("E", "minValues", "order_ts"));

/* ── Scenarios ────────────────────────────────────────────────────────────────────────────── */

export type Stmt = "UPDATE" | "DELETE" | "MERGE";
export interface Hit {
  id: FileId;
  rows: number;
}

export interface Scenario {
  key: string;
  stmt: Stmt;
  /** The statement, one line per row. */
  sql: string[];
  /** The condition in words, for a plate. */
  plain: string;
  /** The column whose statistics are read. */
  column: string;
  /** Files the statistics cannot rule out. */
  candidates: FileId[];
  /** Files that hold at least one matching row, with the rows that match. */
  hits: Hit[];
  /** Rows no file holds: a MERGE writes them into a new file. */
  inserted: number;
  /** The statistics cannot say which candidates really hold a match: the hits are an assumption. */
  assumed: boolean;
}

const rowsFor = (keys: number[], column: string): Hit[] =>
  LIVE.flatMap((id) => {
    const rows = keys.filter((k) => mayHold(id, column, k)).length;
    return rows ? [{ id, rows }] : [];
  });

function byOrder(key: string, stmt: Stmt, sql: string[], plain: string, keys: number[], inserted = 0): Scenario {
  const hits = rowsFor(keys, "order_id");
  return { key, stmt, sql, plain, column: "order_id", candidates: hits.map((h) => h.id), hits, inserted, assumed: false };
}

const SET = "SET status = 'returned'";
const MERGE_SQL = (on: string) => [`MERGE INTO ${TABLE} t`, "USING changes s", `ON ${on}`, "WHEN MATCHED THEN UPDATE SET *", "WHEN NOT MATCHED THEN INSERT *"];

export const DELETE_ONE = byOrder("delete-one", "DELETE", [`DELETE FROM ${TABLE}`, `WHERE order_id = ${KEY.H}`], "ONE ORDER", [KEY.H]);
export const UPDATE_ONE = byOrder("update-one", "UPDATE", [`UPDATE ${TABLE}`, SET, `WHERE order_id = ${KEY.H}`], "ONE ORDER", [KEY.H]);
export const UPDATE_TOGETHER = byOrder("update-together", "UPDATE", [`UPDATE ${TABLE}`, SET, `WHERE order_id IN (${KEY.H}, ${KEY.H + 1}, ${KEY.H + 2})`], "3 ORDERS", [KEY.H, KEY.H + 1, KEY.H + 2]);
export const UPDATE_APART = byOrder("update-apart", "UPDATE", [`UPDATE ${TABLE}`, SET, `WHERE order_id IN (${KEY.F}, ${KEY.H}, ${KEY.K})`], "3 ORDERS", [KEY.F, KEY.H, KEY.K]);
export const MERGE_NARROW = (withNew: boolean) =>
  byOrder(withNew ? "merge-narrow-new" : "merge-narrow", "MERGE", MERGE_SQL("t.order_id = s.order_id"), "4 CHANGES", [KEY.F, KEY.H, KEY.K], withNew ? 1 : 0);

/** Every file holds orders from customers across the whole range, so no file can be ruled out. */
const wide = (key: string, stmt: Stmt, sql: string[], plain: string, keys: number[], rowsPerFile: number): Scenario => {
  const candidates = LIVE.filter((id) => keys.some((k) => mayHold(id, "customer_id", k)));
  return { key, stmt, sql, plain, column: "customer_id", candidates, hits: candidates.map((id) => ({ id, rows: rowsPerFile })), inserted: 0, assumed: true };
};
export const UPDATE_WIDE = wide("update-wide", "UPDATE", [`UPDATE ${TABLE}`, SET, `WHERE customer_id = ${CUSTOMERS[1]}`], "ONE CUSTOMER", [CUSTOMERS[1]], 1);
export const DELETE_WIDE = wide("delete-wide", "DELETE", [`DELETE FROM ${TABLE}`, `WHERE customer_id = ${CUSTOMERS[1]}`], "ONE CUSTOMER", [CUSTOMERS[1]], 1);
export const MERGE_WIDE = wide("merge-wide", "MERGE", MERGE_SQL("t.customer_id = s.customer_id"), "3 CUSTOMERS", CUSTOMERS, CUSTOMERS.length);

/** DELETE every order before the cutoff: B, C, and D are candidates and every row in them matches. */
const oldFiles = LIVE.filter((id) => String(bound(id, "minValues", "order_ts")) < CUTOFF);
export const DELETE_OLD: Scenario = {
  key: "delete-old",
  stmt: "DELETE",
  sql: [`DELETE FROM ${TABLE}`, `WHERE order_ts < '${CUTOFF.slice(0, 10)}'`],
  plain: `BEFORE ${Number(CUTOFF.slice(8, 10))} DEC`,
  column: "order_ts",
  candidates: oldFiles,
  hits: oldFiles.filter((id) => String(bound(id, "maxValues", "order_ts")) < CUTOFF).map((id) => ({ id, rows: file(id).rows })),
  inserted: 0,
  assumed: false,
};
export const CUTOFF_DAY = Number(CUTOFF.slice(8, 10));

export type Spread = "order_id" | "customer_id";
/** The scenario for a statement matched on a selective column (order_id) or a column every file contains (customer_id). */
export const scenarioFor = (stmt: Stmt, match: Spread, withNew = false): Scenario =>
  match === "order_id" ? (stmt === "UPDATE" ? UPDATE_ONE : stmt === "DELETE" ? DELETE_ONE : MERGE_NARROW(withNew)) : stmt === "UPDATE" ? UPDATE_WIDE : stmt === "DELETE" ? DELETE_WIDE : MERGE_WIDE;

/* ── Outcomes ─────────────────────────────────────────────────────────────────────────────── */

export interface NewFile {
  slot: number;
  letter: string;
  /** The touched file it replaces (copy-on-write), or null for a file of new rows. */
  from: FileId | null;
  rows: number;
  bytes: number;
}

export interface Outcome {
  dv: boolean;
  /** Files a `remove` takes out of the table with nothing written in their place. */
  removed: FileId[];
  /** Files that stay in the yard and gain a deletion vector. */
  tagged: FileId[];
  /** Files written by this statement, in slot order: one per touched file (copy-on-write), then any file of new rows. */
  written: NewFile[];
  /** Bytes the statement writes (assumed sizes). */
  bytes: number;
  rowsWritten: number;
  rowsChanged: number;
  /** `remove` and `add` actions on the new page. */
  removes: number;
  adds: number;
  liveAfter: number;
}

/**
 * Copy-on-write (`dv` false): every touched file is rewritten whole, and its original is removed. A file whose
 * every row is deleted has nothing to rewrite. Deletion vectors (`dv` true): a touched file stays and gains a
 * bitmap; rows an UPDATE or MERGE writes go into one small new file.
 */
export function outcome(sc: Scenario, dv: boolean): Outcome {
  const full = (h: Hit) => sc.stmt === "DELETE" && h.rows === file(h.id).rows;
  const whole = sc.hits.filter(full);
  const partial = sc.hits.filter((h) => !full(h));
  const rowsChanged = sc.hits.reduce((n, h) => n + h.rows, 0) + sc.inserted;
  const written: NewFile[] = [];
  let slot = FIRST_NEW;
  const add = (from: FileId | null, rows: number, bytes: number) => written.push({ slot, letter: letterAt(slot++), from, rows, bytes });
  if (!dv) {
    partial.forEach((h) => add(h.id, sc.stmt === "DELETE" ? file(h.id).rows - h.rows : file(h.id).rows, file(h.id).bytes));
    if (sc.inserted) add(null, sc.inserted, SMALL_BYTES);
  } else {
    const newRows = (sc.stmt === "DELETE" ? 0 : partial.reduce((n, h) => n + h.rows, 0)) + sc.inserted;
    if (newRows) add(null, newRows, SMALL_BYTES);
  }
  const tagged = dv ? partial.map((h) => h.id) : [];
  const removed = dv ? whole.map((h) => h.id) : sc.hits.map((h) => h.id);
  const rowsWritten = written.reduce((n, f) => n + f.rows, 0);
  const bytes = written.reduce((n, f) => n + f.bytes, 0) + tagged.length * DV_BYTES;
  return {
    dv,
    removed,
    tagged,
    written,
    bytes,
    rowsWritten,
    rowsChanged,
    removes: removed.length + tagged.length,
    adds: written.length + tagged.length,
    liveAfter: LIVE.length - removed.length + written.length,
  };
}

/** Rows written per row changed (the write amplification, in rows). */
export const amplification = (o: Outcome) => (o.rowsChanged ? o.rowsWritten / o.rowsChanged : 0);
export const fmtAmp = (o: Outcome) => (o.rowsWritten === 0 ? "0" : fmtInt(Math.round(amplification(o))));

/* ── The run's timeline ───────────────────────────────────────────────────────────────────── */

/** Every statement runs on one clock, so the scripts' beats are fixed whatever the learner picks. */
export const T = { stats: 1300, read: 2300, write: 3100, writeEnd: 5000, draft: 5200, seal: 6100, end: 7400 } as const;

/** When the k-th of n new files lands: spread over the write window, never slower than 600 ms apart. */
export const landAt = (k: number, n: number) => T.write + (n > 1 ? k * Math.min(600, 1800 / (n - 1)) : 0);
/** When the k-th of n void tags sticks: after the first file has landed. */
export const tagAt = (k: number, n: number) => T.write + 500 + (n > 1 ? k * Math.min(400, 1600 / (n - 1)) : 0);
