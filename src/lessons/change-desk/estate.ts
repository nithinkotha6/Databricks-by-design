import { LAST_VERSION, liveAt, sumBytes, sumRows } from "../ledger-room/story";
import { abfss } from "../security-office/estate";

/*
 * The data truth of the Change-Order Desk (Track 08: 08.01 to 08.04, and 09.04 AUTO CDC). Pure, typed constants and selectors: the
 * parts and Bases in this kit draw them and the lessons read them, nothing here is drawn. Import from "../change-desk".
 *
 * Names: the target is `contoso.silver.orders` (columns shown: order_id, customer_id, region, status, price, last_seq; the real log of Track 02 also has
 * order_ts, left out for room; keys are in the real ids' style 1000000001…, shown as `#01` by `keyTag`) and, for the SCD lessons, `contoso.silver.customers`.
 * Every ROW, KEY and SEQUENCE NUMBER below is ILLUSTRATIVE (label it so on screen); the table's size and bytes per row come from the REAL ledger
 * (`../ledger-room/story.ts`). Everything MODELLED is flagged `modelled: true` (label it "modelled" on screen).
 *
 * The orders story (10 target rows → `TARGET_N1`; four batches of change slips, `ORDER_BATCHES`, in ARRIVAL order)
 *   batch 1 (seq 1,2,3,4,6,7,8): I #11 · U #2 packed · U #3 packed + U #3 shipped (TWO slips for one key = the duplicate-key pair) · D #9 (the delete) ·
 *                                U #4 shipped (seq 7) · U #6 price 75.00
 *   batch 2 (seq 5,9,10): U #4 packed (seq 5: the OUT-OF-ORDER late slip: seq 7 is already applied) · I #12 · U #11 packed
 *   batch 3 (seq 11,12): U #5 delivered · U #12 packed        batch 4 (seq 13,14): D #8 · U #2 shipped
 *   Sequence numbers play the role of an LSN (a real SQL Server LSN is a binary(10); these are small integers for readability).
 *   `slipFlags(batch, table)` → per slip `{ duplicate, stale }` (the part states). SNAPSHOT_N is the table after batches 1 and 2 (the net change).
 *
 * API
 *   Names/keys     TARGET_NAME, DIM_NAME, BRONZE_NAME, GOLD_NAME · keyOf(n) · keyTag(id) · ORDER_COLUMNS · SOFT_DELETE_COLUMN · opLabel(op) · OP_NAME
 *   Rows           TARGET_N1 (OrderRow[], last_seq 0) · imageOf(row) · OrderImage / OrderRow / ChangeRecord types (a change record = the data of a slip; `ChangeSlip` is the drawn part) · ORDER_BATCHES · ALL_ORDER_SLIPS · slipById(id)
 *   Slip states    slipFlags(batch, table) · duplicateKeys(batch) · dedupLatest(batch) -> {kept, dropped} · sequenceSlips(batch) (sorted by seq)
 *   MERGE          mergeBatch(table, batch, opts) -> MergeResult { ok, table, metrics, outcomes, error, touchedFiles }
 *                    opts { dedup?, guard?, deletes?: "hard" | "soft", layout?: "clustered" | "scattered" }; MERGE_STRATEGIES (named option sets + SQL text)
 *                    - naive (no dedup, no guard): fails with DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW_IN_MERGE when two source rows match one target row (a failed
 *                      MERGE commits nothing); unmatched duplicate keys are inserted TWICE (a silent duplicate); a late slip overwrites newer data
 *                    - dedup: keeps the slip with the highest seq per key · guard: WHEN MATCHED only if s.seq > t.last_seq (replaying the same batch changes nothing: idempotent)
 *                    - deletes "hard" removes the card, "soft" sets is_deleted (a tombstone that also blocks a stale re-insert; hard-deleted keys can be resurrected by a stale insert)
 *                  metrics use the Delta operationMetrics names (verified in the Azure Databricks "Table history schema and operation metrics" page): numSourceRows,
 *                    numTargetRowsInserted, numTargetRowsUpdated, numTargetRowsDeleted, numTargetRowsCopied, numOutputRows, numTargetFilesAdded, numTargetFilesRemoved.
 *                    The FILE counts are MODELLED (`FILE_COUNT` = 3 files, a row's file = fileOf(key, layout)); real counts depend on file layout, deletion vectors, etc.
 *                  fileOf(key, layout) · FILE_COUNT · MERGE_METRIC_NAMES (display order)
 *   AUTO CDC       autoCdcOrders(table, slips) (sorts by seq, dedups, guards, deletes: arrival order does not matter) · autoCdcScd1 / autoCdcScd2 (customers) ·
 *                  toAutoCdcColumns(version) (valid_from/valid_to → __START_AT/__END_AT) · AUTO_CDC_SQL (the documented clauses)
 *   Snapshots      SNAPSHOT_N1 / SNAPSHOT_N (OrderImage[], the source's nightly extracts) · diffSnapshots(a, b) -> ChangeRecord[] (source "diff": net change, no real LSN: seq is the
 *                  position in key order; intermediate states are lost) · cdcCost(changeRate) -> { snapshotReadBytes, logReadBytes, ratio, modelled } (REAL silver.orders
 *                  size, MODELLED reads) · SILVER_ROWS, SILVER_BYTES, BYTES_PER_ROW
 *   SCD            CUSTOMERS_N1 (type 1: current only) · CUSTOMER_HISTORY (type 2: with history) · CUSTOMER_BATCH (CustomerSlip[], arrival order; two address changes for one
 *                  customer) · scd1Apply(rows, slips) · scd2Apply(history, slips, { ordered? }) (ordered false = the "break it": overlapping validity ranges, MODELLED) ·
 *                  asOf(history, key, date) · overlappingRanges(history) · HISTORY_QUESTION_DATE · SCD_SQL
 *   Change feed    CDF_ENABLED_AT (11, illustrative timeline) · CDF_FIRST_VERSION (12) · CDF_COMMITS (v12 to v15: version, timestamp, operation, metrics, cdf rows, table after, changeFile) ·
 *                  tableAt(version) · tableChanges(from, to?, opts?) -> { ok, rows } | { ok: false, error } (opts.vacuumed: the VACUUM case) · VACUUM_CASE ·
 *                  CDF_COLUMNS · CHANGE_TYPES · changeTypeOp(type) · CDF_SQL · revenueByRegion(table) · foldFeed(base, rows) (the gold aggregator reading only the feed) · cdfCost(changeRate)
 *   Shapes         SQLSERVER_CDC_ROW (columns from the Microsoft docs, placeholder values) · DEBEZIUM_ENVELOPE (shape from the Debezium docs, placeholder values) ·
 *                  SCENARIO (Qlik change files landing in ADLS: illustrative scenario)
 */

/* ── Names and the shape of a row ─────────────────────────────────────────────────────────── */

export const TARGET_NAME = "contoso.silver.orders";
export const DIM_NAME = "contoso.silver.customers";
export const BRONZE_NAME = "contoso.bronze.orders";
export const GOLD_NAME = "contoso.gold.revenue";

export type Op = "I" | "U" | "D";
export const OP_NAME: Record<Op, string> = { I: "insert", U: "update", D: "delete" };
/** The glyph printed on a slip: + insert, Δ update, − delete (a slip colour never appears without it). */
export const opLabel = (op: Op): string => (op === "I" ? "+" : op === "U" ? "Δ" : "−");

export type Region = "West" | "East" | "North" | "South";
export type OrderStatus = "pending" | "packed" | "shipped" | "delivered";

export interface OrderImage {
  order_id: number;
  customer_id: number;
  region: Region;
  status: OrderStatus;
  price: number;
}
/** A card of the target: the row image plus the last sequence number applied to it (and the soft-delete flag). */
export interface OrderRow extends OrderImage {
  last_seq: number;
  is_deleted: boolean;
}

export const ORDER_COLUMNS = [
  { name: "order_id", type: "BIGINT" },
  { name: "customer_id", type: "BIGINT" },
  { name: "region", type: "STRING" },
  { name: "status", type: "STRING" },
  { name: "price", type: "DECIMAL(10,2)" },
  { name: "last_seq", type: "BIGINT" },
] as const;
export const SOFT_DELETE_COLUMN = { name: "is_deleted", type: "BOOLEAN" } as const;

const KEY0 = 1000000000;
/** The order_id of order number n (`keyOf(7)` = 1000000007). */
export const keyOf = (n: number): number => KEY0 + n;
/** The short tag a card or slip prints for a key: `#07`. */
export const keyTag = (id: number): string => `#${String(id - KEY0).padStart(2, "0")}`;

const order = (n: number, customer: number, region: Region, status: OrderStatus, price: number): OrderRow => ({
  order_id: keyOf(n),
  customer_id: customer,
  region,
  status,
  price,
  last_seq: 0,
  is_deleted: false,
});

/** `contoso.silver.orders` before the nightly batches (10 cards, all last_seq 0 from the initial load). ILLUSTRATIVE rows. */
export const TARGET_N1: readonly OrderRow[] = [
  order(1, 3793174, "West", "shipped", 42.5),
  order(2, 3793180, "East", "pending", 118),
  order(3, 3793181, "West", "pending", 64.25),
  order(4, 3793174, "West", "pending", 230),
  order(5, 3793188, "North", "shipped", 15.99),
  order(6, 3793190, "South", "packed", 80),
  order(7, 3793181, "East", "delivered", 54.1),
  order(8, 3793195, "West", "packed", 310.75),
  order(9, 3793199, "North", "pending", 27.4),
  order(10, 3793180, "South", "shipped", 99.99),
];

export const imageOf = (r: OrderImage): OrderImage => ({ order_id: r.order_id, customer_id: r.customer_id, region: r.region, status: r.status, price: r.price });

/** One change record: operation, key, sequence number and the row image (the after-image; for a delete the last known image). */
export interface ChangeRecord {
  /** `s7`: stable id for animation. */
  id: string;
  op: Op;
  key: number;
  /** The sequence number (the role an LSN plays: bigger = later in the source). */
  seq: number;
  image: OrderImage;
  /** 1 to 4 = ORDER_BATCHES; 0 = derived by `diffSnapshots` (no real sequence number). */
  batch: number;
  source: "log" | "diff";
}

const NEW11: OrderImage = { order_id: keyOf(11), customer_id: 3793199, region: "North", status: "pending", price: 120 };
const NEW12: OrderImage = { order_id: keyOf(12), customer_id: 3793195, region: "West", status: "pending", price: 205 };

const slip = (seq: number, op: Op, n: number, patch: Partial<OrderImage>, batch: number): ChangeRecord => {
  const known = TARGET_N1.find((r) => r.order_id === keyOf(n)) ?? (n === 11 ? NEW11 : NEW12);
  return { id: `s${seq}`, op, key: keyOf(n), seq, image: { ...imageOf(known), ...patch }, batch, source: "log" };
};

/** The change slips in ARRIVAL order, by batch (micro-batch). Batch 2 opens with the late seq 5. */
export const ORDER_BATCHES: readonly (readonly ChangeRecord[])[] = [
  [
    slip(1, "I", 11, {}, 1),
    slip(2, "U", 2, { status: "packed" }, 1),
    slip(3, "U", 3, { status: "packed" }, 1),
    slip(4, "U", 3, { status: "shipped" }, 1),
    slip(6, "D", 9, {}, 1),
    slip(7, "U", 4, { status: "shipped" }, 1),
    slip(8, "U", 6, { price: 75 }, 1),
  ],
  [slip(5, "U", 4, { status: "packed" }, 2), slip(9, "I", 12, {}, 2), slip(10, "U", 11, { status: "packed" }, 2)],
  [slip(11, "U", 5, { status: "delivered" }, 3), slip(12, "U", 12, { status: "packed" }, 3)],
  [slip(13, "D", 8, {}, 4), slip(14, "U", 2, { status: "shipped" }, 4)],
];
export const ALL_ORDER_SLIPS: readonly ChangeRecord[] = ORDER_BATCHES.flat();
export const slipById = (id: string): ChangeRecord => ALL_ORDER_SLIPS.find((s) => s.id === id)!;

/* ── Slip states and the dedup funnel ─────────────────────────────────────────────────────── */

/** Keys that appear on two or more slips of a batch. */
export const duplicateKeys = (batch: readonly ChangeRecord[]): number[] => {
  const n = new Map<number, number>();
  batch.forEach((s) => n.set(s.key, (n.get(s.key) ?? 0) + 1));
  return [...n].filter(([, c]) => c > 1).map(([k]) => k);
};

export interface SlipFlags {
  /** Another slip of the same batch has the same key: they jam the desk. */
  duplicate: boolean;
  /** Its sequence number is not above the card's last-applied number: the number turns amber. */
  stale: boolean;
}

/** The part states of each slip of a batch against a target table. */
export function slipFlags(batch: readonly ChangeRecord[], table: readonly OrderRow[]): Record<string, SlipFlags> {
  const dups = new Set(duplicateKeys(batch));
  return Object.fromEntries(
    batch.map((s) => {
      const card = table.find((r) => r.order_id === s.key);
      return [s.id, { duplicate: dups.has(s.key), stale: !!card && s.seq <= card.last_seq }];
    }),
  );
}

/** The dedup funnel: keep the slip with the highest sequence number per key (ties: the later arrival). */
export function dedupLatest(batch: readonly ChangeRecord[]): { kept: ChangeRecord[]; dropped: ChangeRecord[] } {
  const best = new Map<number, ChangeRecord>();
  batch.forEach((s) => {
    const cur = best.get(s.key);
    if (!cur || s.seq >= cur.seq) best.set(s.key, s);
  });
  const keep = new Set([...best.values()].map((s) => s.id));
  return { kept: batch.filter((s) => keep.has(s.id)), dropped: batch.filter((s) => !keep.has(s.id)) };
}

/** Slips sorted by sequence number (what the AUTO CDC desk's sequencer arm does). */
export const sequenceSlips = (batch: readonly ChangeRecord[]): ChangeRecord[] => [...batch].sort((a, b) => a.seq - b.seq);

/* ── MERGE ────────────────────────────────────────────────────────────────────────────────── */

export type Layout = "clustered" | "scattered";
export interface MergeOptions {
  dedup?: boolean;
  guard?: boolean;
  deletes?: "hard" | "soft";
  layout?: Layout;
}
export type SlipOutcome = "inserted" | "updated" | "deleted" | "soft-deleted" | "skipped-stale" | "dropped-duplicate" | "ignored" | "failed";

export interface MergeMetrics {
  numSourceRows: number;
  numTargetRowsInserted: number;
  numTargetRowsUpdated: number;
  numTargetRowsDeleted: number;
  numTargetRowsCopied: number;
  numOutputRows: number;
  numTargetFilesAdded: number;
  numTargetFilesRemoved: number;
}
export const MERGE_METRIC_NAMES = ["numSourceRows", "numTargetRowsInserted", "numTargetRowsUpdated", "numTargetRowsDeleted", "numTargetRowsCopied", "numOutputRows", "numTargetFilesAdded", "numTargetFilesRemoved"] as const satisfies readonly (keyof MergeMetrics)[];

export interface MergeError {
  /** `DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW_IN_MERGE` (the error class named in the Delta / Azure Databricks docs). */
  errorClass: string;
  /** The plain sentence the lesson shows ("multiple source rows matched…"); the full Databricks message is not quoted. */
  message: string;
  keys: number[];
}

export interface MergeResult {
  ok: boolean;
  /** The new table (unchanged when the MERGE failed: a failed MERGE commits nothing). Sorted by order_id. */
  table: OrderRow[];
  metrics: MergeMetrics;
  outcomes: Record<string, SlipOutcome>;
  error: MergeError | null;
  /** Modelled file indexes whose rows the MERGE rewrote. */
  touchedFiles: number[];
}

/** MODELLED: the target's rows sit in 3 files; a row's file depends on the layout (clustered by key: 4 neighbours per file; scattered: key mod 3). */
export const FILE_COUNT = 3;
export const fileOf = (key: number, layout: Layout = "clustered"): number => (layout === "clustered" ? Math.floor((key - KEY0 - 1) / 4) % FILE_COUNT : (key - KEY0 - 1) % FILE_COUNT);

const ZERO: MergeMetrics = { numSourceRows: 0, numTargetRowsInserted: 0, numTargetRowsUpdated: 0, numTargetRowsDeleted: 0, numTargetRowsCopied: 0, numOutputRows: 0, numTargetFilesAdded: 0, numTargetFilesRemoved: 0 };
const byKeySeq = (a: OrderRow, b: OrderRow) => a.order_id - b.order_id || a.last_seq - b.last_seq;

/**
 * MERGE INTO contoso.silver.orders USING <batch> ON order_id: matched + D → delete (or flag), matched → update, not matched + I/U → insert, not matched + D → nothing.
 * Matched rows are decided against the table BEFORE the statement, as in Delta. Pure: returns the new table and the metrics.
 */
export function mergeBatch(table: readonly OrderRow[], batch: readonly ChangeRecord[], opts: MergeOptions = {}): MergeResult {
  const { dedup = false, guard = false, deletes = "hard", layout = "clustered" } = opts;
  const outcomes: Record<string, SlipOutcome> = {};
  let source = [...batch];
  if (dedup) {
    const { kept, dropped } = dedupLatest(batch);
    dropped.forEach((s) => (outcomes[s.id] = "dropped-duplicate"));
    source = kept;
  }
  const before = new Map(table.map((r) => [r.order_id, r]));
  const eligible = source.filter((s) => before.has(s.key) && (!guard || s.seq > before.get(s.key)!.last_seq));
  const perKey = new Map<number, number>();
  eligible.forEach((s) => perKey.set(s.key, (perKey.get(s.key) ?? 0) + 1));
  const clash = [...perKey].filter(([, n]) => n > 1).map(([k]) => k);
  if (clash.length) {
    batch.forEach((s) => (outcomes[s.id] = "failed"));
    return {
      ok: false,
      table: [...table],
      metrics: { ...ZERO },
      outcomes,
      error: { errorClass: "DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW_IN_MERGE", message: "Multiple source rows matched the same target row: MERGE cannot tell which one to apply, so it fails and commits nothing.", keys: clash },
      touchedFiles: [],
    };
  }

  const next = new Map(before);
  const extra: OrderRow[] = [];
  const changed = new Set<number>(); // keys whose card was updated, flagged or hard-deleted
  let inserted = 0;
  let updated = 0;
  let deleted = 0;
  for (const s of source) {
    const t = before.get(s.key);
    if (t) {
      if (guard && s.seq <= t.last_seq) {
        outcomes[s.id] = "skipped-stale";
        continue;
      }
      changed.add(s.key);
      if (s.op === "D") {
        if (deletes === "soft") {
          next.set(s.key, { ...t, is_deleted: true, last_seq: s.seq });
          updated++;
          outcomes[s.id] = "soft-deleted";
        } else {
          next.delete(s.key);
          deleted++;
          outcomes[s.id] = "deleted";
        }
      } else {
        next.set(s.key, { ...s.image, last_seq: s.seq, is_deleted: false });
        updated++;
        outcomes[s.id] = "updated";
      }
    } else if (s.op === "D") {
      outcomes[s.id] = "ignored";
    } else {
      const row: OrderRow = { ...s.image, last_seq: s.seq, is_deleted: false };
      if (next.has(s.key)) extra.push(row);
      else next.set(s.key, row);
      inserted++;
      outcomes[s.id] = "inserted";
    }
  }

  const touched = new Set([...changed].map((k) => fileOf(k, layout)));
  let copied = 0;
  let filesAdded = inserted > 0 ? 1 : 0;
  touched.forEach((f) => {
    const inFile = table.filter((r) => fileOf(r.order_id, layout) === f);
    const hit = inFile.filter((r) => changed.has(r.order_id));
    const gone = hit.filter((r) => !next.has(r.order_id)).length;
    copied += inFile.length - hit.length;
    if (inFile.length - gone > 0) filesAdded++;
  });
  return {
    ok: true,
    table: [...next.values(), ...extra].sort(byKeySeq),
    metrics: {
      numSourceRows: source.length,
      numTargetRowsInserted: inserted,
      numTargetRowsUpdated: updated,
      numTargetRowsDeleted: deleted,
      numTargetRowsCopied: copied,
      numOutputRows: inserted + updated + copied,
      numTargetFilesAdded: filesAdded,
      numTargetFilesRemoved: touched.size,
    },
    outcomes,
    error: null,
    touchedFiles: [...touched].sort(),
  };
}

export type StrategyId = "naive" | "dedup" | "guarded" | "dedupGuarded" | "dedupGuardedSoft";
export interface Strategy {
  label: string;
  opts: MergeOptions;
  /** The MERGE text this strategy stands for (`batch` is the deduplicated view; `changes` the raw slips). */
  sql: string;
}

const COLS = "order_id, customer_id, region, status, price";
const setList = "t.customer_id = s.customer_id, t.region = s.region, t.status = s.status, t.price = s.price, t.last_seq = s.seq";
const insertCols = `INSERT (${COLS}, last_seq) VALUES (s.order_id, s.customer_id, s.region, s.status, s.price, s.seq)`;
const DEDUP_SQL = `CREATE OR REPLACE TEMP VIEW batch AS
SELECT * FROM (
  SELECT *, row_number() OVER (PARTITION BY order_id ORDER BY seq DESC) AS rn
  FROM changes
) WHERE rn = 1;`;

/** Named option sets with the MERGE text each stands for (the syntax is Delta's documented MERGE; the table and columns are the course's). */
export const MERGE_STRATEGIES: Record<StrategyId, Strategy> = {
  naive: {
    label: "Naive MERGE",
    opts: {},
    sql: `MERGE INTO ${TARGET_NAME} AS t
USING changes AS s
ON t.order_id = s.order_id
WHEN MATCHED AND s.op = 'D' THEN DELETE
WHEN MATCHED THEN UPDATE SET ${setList}
WHEN NOT MATCHED AND s.op <> 'D' THEN ${insertCols}`,
  },
  dedup: {
    label: "Deduplicate to the latest sequence",
    opts: { dedup: true },
    sql: `${DEDUP_SQL}

MERGE INTO ${TARGET_NAME} AS t
USING batch AS s
ON t.order_id = s.order_id
WHEN MATCHED AND s.op = 'D' THEN DELETE
WHEN MATCHED THEN UPDATE SET ${setList}
WHEN NOT MATCHED AND s.op <> 'D' THEN ${insertCols}`,
  },
  guarded: {
    label: "Sequence guard",
    opts: { guard: true },
    sql: `MERGE INTO ${TARGET_NAME} AS t
USING changes AS s
ON t.order_id = s.order_id
WHEN MATCHED AND s.seq > t.last_seq AND s.op = 'D' THEN DELETE
WHEN MATCHED AND s.seq > t.last_seq THEN UPDATE SET ${setList}
WHEN NOT MATCHED AND s.op <> 'D' THEN ${insertCols}`,
  },
  dedupGuarded: {
    label: "Dedupe, then guard, then merge",
    opts: { dedup: true, guard: true },
    sql: `${DEDUP_SQL}

MERGE INTO ${TARGET_NAME} AS t
USING batch AS s
ON t.order_id = s.order_id
WHEN MATCHED AND s.seq > t.last_seq AND s.op = 'D' THEN DELETE
WHEN MATCHED AND s.seq > t.last_seq THEN UPDATE SET ${setList}
WHEN NOT MATCHED AND s.op <> 'D' THEN ${insertCols}`,
  },
  dedupGuardedSoft: {
    label: "Same, with a soft delete",
    opts: { dedup: true, guard: true, deletes: "soft" },
    sql: `${DEDUP_SQL}

MERGE INTO ${TARGET_NAME} AS t
USING batch AS s
ON t.order_id = s.order_id
WHEN MATCHED AND s.seq > t.last_seq AND s.op = 'D' THEN UPDATE SET t.is_deleted = true, t.last_seq = s.seq
WHEN MATCHED AND s.seq > t.last_seq THEN UPDATE SET ${setList}, t.is_deleted = false
WHEN NOT MATCHED AND s.op <> 'D' THEN ${insertCols}`,
  },
};

/* ── AUTO CDC (09.04) ─────────────────────────────────────────────────────────────────────── */

/** The AUTO CDC desk: sequence the slips, dedup, guard, delete: the result does not depend on arrival order. */
export const autoCdcOrders = (table: readonly OrderRow[], slips: readonly ChangeRecord[]): MergeResult => mergeBatch(table, sequenceSlips(slips), { dedup: true, guard: true, deletes: "hard" });

/** The documented clauses (Lakeflow Spark Declarative Pipelines; `APPLY CHANGES` is the former name). Table and columns are the course's. */
export const AUTO_CDC_SQL = {
  type1: `CREATE OR REFRESH STREAMING TABLE silver_orders;

CREATE FLOW orders_cdc AS AUTO CDC INTO silver_orders
FROM STREAM(bronze_orders_changes)
KEYS (order_id)
APPLY AS DELETE WHEN op = 'D'
SEQUENCE BY seq
STORED AS SCD TYPE 1;`,
  type2: `CREATE OR REFRESH STREAMING TABLE silver_customers;

CREATE FLOW customers_cdc AS AUTO CDC INTO silver_customers
FROM STREAM(bronze_customers_changes)
KEYS (customer_id)
APPLY AS DELETE WHEN op = 'D'
SEQUENCE BY effective_date
COLUMNS * EXCEPT (op)
STORED AS SCD TYPE 2;`,
} as const;

/* ── Snapshots (08.01 and 09.04 FROM SNAPSHOT) ────────────────────────────────────────────── */

const settle = (base: readonly OrderRow[], batches: readonly (readonly ChangeRecord[])[]): OrderRow[] => batches.reduce<OrderRow[]>((t, b) => mergeBatch(t, b, { dedup: true, guard: true }).table, [...base]);

/** The source's nightly extracts: N−1 is the table before the day's changes; N is the table after batches 1 and 2 (what a full snapshot shows). */
export const SNAPSHOT_N1: readonly OrderImage[] = TARGET_N1.map(imageOf);
export const SNAPSHOT_N: readonly OrderImage[] = settle(TARGET_N1, ORDER_BATCHES.slice(0, 2)).map(imageOf);

/**
 * The diff machine: compare two snapshots by key and print slips. They have NO real sequence number (`seq` is the position in key order, `source: "diff"`),
 * a key that changed twice shows once, and a row inserted and then updated shows as one insert: the net change only.
 */
export function diffSnapshots(a: readonly OrderImage[], b: readonly OrderImage[]): ChangeRecord[] {
  const before = new Map(a.map((r) => [r.order_id, r]));
  const after = new Map(b.map((r) => [r.order_id, r]));
  const out: Array<Pick<ChangeRecord, "op" | "key" | "image">> = [];
  [...after.values()].forEach((r) => {
    const o = before.get(r.order_id);
    if (!o) out.push({ op: "I", key: r.order_id, image: r });
    else if (o.customer_id !== r.customer_id || o.region !== r.region || o.status !== r.status || o.price !== r.price) out.push({ op: "U", key: r.order_id, image: r });
  });
  [...before.values()].forEach((r) => {
    if (!after.has(r.order_id)) out.push({ op: "D", key: r.order_id, image: r });
  });
  return out.sort((x, y) => x.key - y.key).map((s, i) => ({ id: `d${i + 1}`, ...s, seq: i + 1, batch: 0, source: "diff" as const }));
}

/** The real silver.orders at the end of the Track 02 ledger (v12): live rows and Parquet bytes; bytes per row is the REAL average. */
const LIVE = liveAt(LAST_VERSION);
export const SILVER_ROWS = sumRows(LIVE);
export const SILVER_BYTES = sumBytes(LIVE);
export const BYTES_PER_ROW = SILVER_BYTES / SILVER_ROWS;
/** MODELLED: header bytes a change record adds to its row image (operation, key, sequence, timestamp). */
export const RECORD_OVERHEAD_BYTES = 64;

export interface CdcCost {
  rowsInSnapshot: number;
  changedRows: number;
  /** Reading BOTH snapshots in full. */
  snapshotReadBytes: number;
  /** Reading just the change records. */
  logReadBytes: number;
  /** snapshotReadBytes / logReadBytes. */
  ratio: number;
  modelled: true;
}
/** MODELLED reads on the REAL table size: snapshot diffing reads two full snapshots; log-based CDC reads only the changed rows (+ a small header each). */
export function cdcCost(changeRate: number, rows = SILVER_ROWS): CdcCost {
  const changedRows = Math.max(1, Math.round(rows * changeRate));
  const snapshotReadBytes = 2 * rows * BYTES_PER_ROW;
  const logReadBytes = changedRows * (BYTES_PER_ROW + RECORD_OVERHEAD_BYTES);
  return { rowsInSnapshot: rows, changedRows, snapshotReadBytes, logReadBytes, ratio: snapshotReadBytes / logReadBytes, modelled: true };
}

/* ── SCD: customers ───────────────────────────────────────────────────────────────────────── */

export interface CustomerImage {
  customer_id: number;
  customer_name: string;
  address: string;
}
export interface CustomerVersion extends CustomerImage {
  /** ISO date (yyyy-mm-dd). */
  valid_from: string;
  valid_to: string | null;
  is_current: boolean;
}
export interface CustomerSlip {
  id: string;
  op: Op;
  key: number;
  seq: number;
  /** The date the change took effect (the SEQUENCE BY column of the SCD2 lessons). */
  effective: string;
  image: CustomerImage;
}

const cust = (customer_id: number, customer_name: string, address: string): CustomerImage => ({ customer_id, customer_name, address });
const FAB = 3793174;

/** `contoso.silver.customers` as SCD Type 1 sees it: one card per customer, current address only. ILLUSTRATIVE. */
export const CUSTOMERS_N1: readonly CustomerImage[] = [
  cust(FAB, "Fabrikam", "88 Harbor Rd, Seattle WA"),
  cust(3793180, "Adatum", "410 Main St, Boston MA"),
  cust(3793181, "Litware", "7 Lake Dr, Chicago IL"),
  cust(3793188, "Northwind Traders", "250 Birch Ave, Fargo ND"),
  cust(3793190, "Tailspin Toys", "19 Palm Way, Miami FL"),
  cust(3793195, "Wingtip Toys", "63 Cedar Ln, Denver CO"),
  cust(3793199, "Proseware", "5 Mill St, Duluth MN"),
];

const ver = (c: CustomerImage, valid_from: string, valid_to: string | null = null): CustomerVersion => ({ ...c, valid_from, valid_to, is_current: valid_to === null });

/** The same table as SCD Type 2: Fabrikam already has one retired card (the 12 Elm St one, until 2026-02-15). */
export const CUSTOMER_HISTORY: readonly CustomerVersion[] = [
  ver(cust(FAB, "Fabrikam", "12 Elm St, Reno NV"), "2024-06-01", "2026-02-15"),
  ver(CUSTOMERS_N1[0], "2026-02-15"),
  ...CUSTOMERS_N1.slice(1).map((c) => ver(c, "2025-01-01")),
];

/** The question the SCD lesson asks: which address was current on this date? (Answer before the batch: 88 Harbor Rd, Seattle.) */
export const HISTORY_QUESTION_DATE = "2026-03-01";

/** The batch of address changes in arrival order: TWO changes to Fabrikam (the break-it), one to Tailspin, one new customer. */
export const CUSTOMER_BATCH: readonly CustomerSlip[] = [
  { id: "c1", op: "U", key: FAB, seq: 1, effective: "2026-04-10", image: cust(FAB, "Fabrikam", "501 Oak Ave, Portland OR") },
  { id: "c2", op: "U", key: FAB, seq: 2, effective: "2026-04-20", image: cust(FAB, "Fabrikam", "9 Pine Ct, Boise ID") },
  { id: "c3", op: "U", key: 3793190, seq: 3, effective: "2026-04-12", image: cust(3793190, "Tailspin Toys", "202 Ocean Dr, Tampa FL") },
  { id: "c4", op: "I", key: 3793200, seq: 4, effective: "2026-04-15", image: cust(3793200, "Lucerne Publishing", "31 Quay St, Astoria OR") },
];

/** SCD Type 1: overwrite in place (slips applied in sequence order; a delete removes the card). */
export function scd1Apply(rows: readonly CustomerImage[], slips: readonly CustomerSlip[]): CustomerImage[] {
  const next = new Map(rows.map((r) => [r.customer_id, r]));
  [...slips].sort((a, b) => a.seq - b.seq).forEach((s) => (s.op === "D" ? next.delete(s.key) : next.set(s.key, s.image)));
  return [...next.values()].sort((a, b) => a.customer_id - b.customer_id);
}

/**
 * SCD Type 2: expire the current card (valid_to = the change's date, is_current = false) and file a new one (valid_from = that date). A delete only closes the card.
 * `ordered: false` is the BREAK-IT (MODELLED): every slip is matched against the table as it was BEFORE the batch, so a key with two changes closes the old card
 * at the LAST arrival's date and files two cards that are both open: overlapping ranges, two current rows.
 */
export function scd2Apply(history: readonly CustomerVersion[], slips: readonly CustomerSlip[], opts: { ordered?: boolean } = {}): CustomerVersion[] {
  const { ordered = true } = opts;
  const order = ordered ? [...slips].sort((a, b) => a.seq - b.seq) : [...slips];
  const rows = history.map((r) => ({ ...r }));
  const open = new Map(rows.filter((r) => r.is_current).map((r) => [r.customer_id, r]));
  const added: CustomerVersion[] = [];
  for (const s of order) {
    const cur = ordered ? [...rows, ...added].find((r) => r.customer_id === s.key && r.is_current) : open.get(s.key);
    if (cur) {
      cur.valid_to = s.effective;
      cur.is_current = false;
    }
    if (s.op !== "D") added.push({ ...s.image, valid_from: s.effective, valid_to: null, is_current: true });
  }
  return [...rows, ...added].sort((a, b) => a.customer_id - b.customer_id || a.valid_from.localeCompare(b.valid_from));
}

/** The card that answers "what was true on `date`" (valid_from ≤ date < valid_to; an open card has no end). With overlapping ranges more than one may answer: the first. */
export const asOf = (history: readonly CustomerVersion[], key: number, date: string): CustomerVersion | undefined =>
  history.find((r) => r.customer_id === key && r.valid_from <= date && (r.valid_to === null || date < r.valid_to));

/** Pairs of cards of one customer whose validity ranges overlap (empty = a clean history). */
export function overlappingRanges(history: readonly CustomerVersion[]): Array<[CustomerVersion, CustomerVersion]> {
  const out: Array<[CustomerVersion, CustomerVersion]> = [];
  history.forEach((a, i) =>
    history.slice(i + 1).forEach((b) => {
      if (a.customer_id !== b.customer_id) return;
      const aEnd = a.valid_to ?? "9999-12-31";
      const bEnd = b.valid_to ?? "9999-12-31";
      if (a.valid_from < bEnd && b.valid_from < aEnd) out.push([a, b]);
    }),
  );
  return out;
}

/** AUTO CDC names the validity columns `__START_AT` and `__END_AT` (an open card has `__END_AT` null). */
export const toAutoCdcColumns = (v: CustomerVersion) => ({ customer_id: v.customer_id, customer_name: v.customer_name, address: v.address, __START_AT: v.valid_from, __END_AT: v.valid_to });

/** AUTO CDC `STORED AS SCD TYPE 1` on the customers (arrival order does not matter: sorted by the sequence). */
export const autoCdcScd1 = (rows: readonly CustomerImage[], slips: readonly CustomerSlip[]): CustomerImage[] => scd1Apply(rows, slips);
/** AUTO CDC `STORED AS SCD TYPE 2` on the customers: always ordered, so no overlapping ranges. */
export const autoCdcScd2 = (history: readonly CustomerVersion[], slips: readonly CustomerSlip[]): CustomerVersion[] => scd2Apply(history, slips, { ordered: true });

export const SCD_SQL = {
  type1: `MERGE INTO ${DIM_NAME} AS t
USING changes AS s
ON t.customer_id = s.customer_id
WHEN MATCHED AND s.op = 'D' THEN DELETE
WHEN MATCHED THEN UPDATE SET t.customer_name = s.customer_name, t.address = s.address
WHEN NOT MATCHED AND s.op <> 'D' THEN INSERT (customer_id, customer_name, address) VALUES (s.customer_id, s.customer_name, s.address)`,
  /** The staged-union pattern: each change appears twice, once with a null merge key (to INSERT the new card) and once with its key (to expire the old one). */
  type2: `MERGE INTO ${DIM_NAME} AS t
USING (
  SELECT s.customer_id AS merge_key, s.* FROM changes s
  UNION ALL
  SELECT NULL AS merge_key, s.* FROM changes s
  JOIN ${DIM_NAME} t ON t.customer_id = s.customer_id AND t.is_current AND t.address <> s.address
) AS s
ON t.customer_id = s.merge_key
WHEN MATCHED AND t.is_current AND t.address <> s.address
  THEN UPDATE SET t.is_current = false, t.valid_to = s.effective_date
WHEN NOT MATCHED
  THEN INSERT (customer_id, customer_name, address, valid_from, valid_to, is_current)
  VALUES (s.customer_id, s.customer_name, s.address, s.effective_date, NULL, true)`,
} as const;

/* ── Change Data Feed (08.04) ─────────────────────────────────────────────────────────────── */

export type ChangeType = "insert" | "update_preimage" | "update_postimage" | "delete";
export const CHANGE_TYPES: readonly ChangeType[] = ["insert", "update_preimage", "update_postimage", "delete"];
/** The slip glyph a change strip carries: insert +, preimage/postimage Δ, delete −. */
export const changeTypeOp = (t: ChangeType): Op => (t === "insert" ? "I" : t === "delete" ? "D" : "U");

export interface CdfRow extends OrderRow {
  _change_type: ChangeType;
  _commit_version: number;
  _commit_timestamp: string;
}
export const CDF_COLUMNS = ["_change_type", "_commit_version", "_commit_timestamp"] as const;

export interface CdfCommit {
  version: number;
  /** ISO timestamp (ILLUSTRATIVE). */
  timestamp: string;
  operation: "MERGE";
  /** The micro-batch this commit applied (ORDER_BATCHES index + 1). */
  batch: number;
  metrics: MergeMetrics;
  cdf: CdfRow[];
  tableAfter: OrderRow[];
  /** MODELLED placeholder: the change data file a MERGE writes under `_change_data/` (an insert-only commit writes none: its changes are read from the log). */
  changeFile: string | null;
}

/** An ILLUSTRATIVE timeline (not the Track 02 ledger): CDF is switched on at v11 by ALTER TABLE; the four nightly micro-batches are v12 to v15. */
export const CDF_ENABLED_AT = 11;
/** Reading from here is valid: only changes recorded after CDF was enabled can be read (the lesson starts at 12). */
export const CDF_FIRST_VERSION = 12;
const COMMIT_TIMES = ["2026-12-02T01:15:07Z", "2026-12-02T02:40:51Z", "2026-12-02T03:05:12Z", "2026-12-02T03:30:44Z"] as const;
const CHANGE_FILES = ["cdc-00000-3f1c9a7e-5b2d-4c1e-9d0a-1a2b3c4d5e6f.c000.snappy.parquet", "cdc-00000-8a40b6d2-71e3-4f98-b3c5-9e8d7c6b5a43.c000.snappy.parquet", "cdc-00000-c27d15f0-0b9a-47a6-8e21-4d3c2b1a0f98.c000.snappy.parquet", "cdc-00000-e91a3b58-6c7d-4e02-a4f1-0b1c2d3e4f50.c000.snappy.parquet"] as const;

const cdfOf = (before: readonly OrderRow[], after: readonly OrderRow[], version: number, ts: string): CdfRow[] => {
  const b = new Map(before.map((r) => [r.order_id, r]));
  const a = new Map(after.map((r) => [r.order_id, r]));
  const meta = (r: OrderRow, t: ChangeType): CdfRow => ({ ...r, _change_type: t, _commit_version: version, _commit_timestamp: ts });
  const rows: CdfRow[] = [];
  [...new Set([...b.keys(), ...a.keys()])]
    .sort((x, y) => x - y)
    .forEach((k) => {
      const o = b.get(k);
      const n = a.get(k);
      if (!o && n) rows.push(meta(n, "insert"));
      else if (o && !n) rows.push(meta(o, "delete"));
      else if (o && n && JSON.stringify(o) !== JSON.stringify(n)) rows.push(meta(o, "update_preimage"), meta(n, "update_postimage"));
    });
  return rows;
};

/** The merge commits v12 to v15 (each batch applied with dedup + guard, hard deletes), with the change rows Change Data Feed derives from each. */
export const CDF_COMMITS: readonly CdfCommit[] = (() => {
  let table: OrderRow[] = [...TARGET_N1];
  return ORDER_BATCHES.map((batch, i): CdfCommit => {
    const version = CDF_FIRST_VERSION + i;
    const res = mergeBatch(table, batch, { dedup: true, guard: true });
    const cdf = cdfOf(table, res.table, version, COMMIT_TIMES[i]);
    table = res.table;
    return { version, timestamp: COMMIT_TIMES[i], operation: "MERGE", batch: i + 1, metrics: res.metrics, cdf, tableAfter: res.table, changeFile: cdf.some((r) => r._change_type !== "insert") ? CHANGE_FILES[i] : null };
  });
})();

const LAST_CDF = CDF_COMMITS[CDF_COMMITS.length - 1];
/** The table at a version (v11 or below: the table before the batches; above v15: v15). */
export const tableAt = (version: number): readonly OrderRow[] => (version <= CDF_ENABLED_AT ? TARGET_N1 : (CDF_COMMITS.find((c) => c.version === version) ?? LAST_CDF).tableAfter);

/**
 * The VACUUM case (MODELLED timeline): a VACUUM after v15 removed the change data of v12 and v13 (older than the retention window); only v14 and v15 can still be read.
 * The error text is GENERIC: it is not a quote of a Databricks message. Docs: change data files follow the table's retention, VACUUM deletes them, and once a version is
 * removed its change feed can no longer be read; changes derived from the log follow the checkpoint retention.
 */
export const VACUUM_CASE = {
  vacuumedAfterVersion: 15,
  oldestReadable: 14,
  message: (from: number) => `Cannot read the change feed from version ${from}: the change data for that version is no longer available (it was removed by VACUUM, or the log was cleaned up).`,
  modelled: true as const,
};

export type TableChanges = { ok: true; rows: CdfRow[] } | { ok: false; error: { message: string; oldestReadable: number } };
/** `table_changes('contoso.silver.orders', from, to)`: start and end are inclusive. `vacuumed: true` applies the VACUUM case. */
export function tableChanges(from: number, to: number = LAST_CDF.version, opts: { vacuumed?: boolean } = {}): TableChanges {
  if (from < CDF_FIRST_VERSION) return { ok: false, error: { message: `Cannot read the change feed from version ${from}: change data was not recorded before version ${CDF_FIRST_VERSION}, when change data feed was enabled.`, oldestReadable: CDF_FIRST_VERSION } };
  if (opts.vacuumed && from < VACUUM_CASE.oldestReadable) return { ok: false, error: { message: VACUUM_CASE.message(from), oldestReadable: VACUUM_CASE.oldestReadable } };
  return { ok: true, rows: CDF_COMMITS.filter((c) => c.version >= from && c.version <= to).flatMap((c) => c.cdf) };
}

export const CDF_SQL = {
  enable: `ALTER TABLE ${TARGET_NAME}\nSET TBLPROPERTIES (delta.enableChangeDataFeed = true)`,
  read: `SELECT * FROM table_changes('${TARGET_NAME}', ${CDF_FIRST_VERSION})`,
  readRange: `SELECT * FROM table_changes('${TARGET_NAME}', ${CDF_FIRST_VERSION}, 15)`,
  stream: `spark.readStream\n  .option("readChangeFeed", "true")\n  .table("${TARGET_NAME}")`,
} as const;

/** The gold aggregator's job: revenue per region from a table. */
export const revenueByRegion = (table: readonly OrderImage[]): Record<Region, number> => {
  const out: Record<Region, number> = { West: 0, East: 0, North: 0, South: 0 };
  table.forEach((r) => (out[r.region] = Math.round((out[r.region] + r.price) * 100) / 100));
  return out;
};
/** Fold change rows into a revenue total: insert and postimage add the price, delete and preimage subtract it. Reading only the feed gives the same answer as rescanning the table. */
export function foldFeed(base: Record<Region, number>, rows: readonly CdfRow[]): Record<Region, number> {
  const out = { ...base };
  rows.forEach((r) => {
    const sign = r._change_type === "insert" || r._change_type === "update_postimage" ? 1 : -1;
    out[r.region] = Math.round((out[r.region] + sign * r.price) * 100) / 100;
  });
  return out;
}

export interface CdfCost {
  changedRows: number;
  /** Rescanning the whole silver table. */
  scanBytes: number;
  /** Reading only the change rows. */
  feedBytes: number;
  ratio: number;
  modelled: true;
}
/** MODELLED: the REAL silver.orders size; an update writes two change rows (pre and post), so the feed carries `1 + updateShare` rows per change (updateShare 0.8 is an assumption). */
export function cdfCost(changeRate: number, updateShare = 0.8): CdfCost {
  const changedRows = Math.max(1, Math.round(SILVER_ROWS * changeRate));
  const feedBytes = changedRows * (1 + updateShare) * BYTES_PER_ROW;
  return { changedRows, scanBytes: SILVER_BYTES, feedBytes, ratio: SILVER_BYTES / feedBytes, modelled: true };
}

/* ── Shapes taken from documentation, and the scenario ────────────────────────────────────── */

/** The change-table row of SQL Server CDC: columns from the Microsoft docs (cdc capture instance change table); values are PLACEHOLDERS. `__$operation`: 1 delete, 2 insert, 3 update (old values), 4 update (new values). */
export const SQLSERVER_CDC_ROW = {
  __$start_lsn: "0x0000002A0000014C0003",
  __$end_lsn: null,
  __$seqval: "0x0000002A0000014C0002",
  __$operation: 4,
  __$update_mask: "0x08",
  order_id: keyOf(3),
  customer_id: 3793181,
  region: "West",
  status: "shipped",
  price: 64.25,
  __$command_id: 1,
} as const;

/** A Debezium change event (the envelope): `before`, `after`, `source`, `op` (c create, u update, d delete, r snapshot read), `ts_ms`. Shape from the Debezium docs; values are PLACEHOLDERS. */
export const DEBEZIUM_ENVELOPE = {
  before: { order_id: keyOf(3), customer_id: 3793181, region: "West", status: "packed", price: 64.25 },
  after: { order_id: keyOf(3), customer_id: 3793181, region: "West", status: "shipped", price: 64.25 },
  source: { connector: "sqlserver", db: "sales", schema: "dbo", table: "orders", change_lsn: "0000002a:0000014c:0003", commit_lsn: "0000002a:0000014c:0004" },
  op: "u",
  ts_ms: 1796176507000,
} as const;

/** ILLUSTRATIVE SCENARIO (not the estate's plan): what if Qlik Replicate's change records landed as files in ADLS, Auto Loader read them into append-only bronze, and MERGE / AUTO CDC applied them to silver. Only "writes change records" is claimed about Qlik. */
export const SCENARIO = {
  label: "illustrative scenario",
  source: "SQL Server",
  tool: "Qlik Replicate",
  landing: abfss("landing", "orders_changes/"),
  bronze: BRONZE_NAME,
  silver: TARGET_NAME,
  /** Placeholder file names. */
  files: ["orders_changes/part-0001", "orders_changes/part-0002", "orders_changes/part-0003"],
} as const;
