import {
  cdcCost,
  DEBEZIUM_ENVELOPE,
  diffSnapshots,
  keyOf,
  ORDER_BATCHES,
  slipById,
  SNAPSHOT_N,
  SNAPSHOT_N1,
  SQLSERVER_CDC_ROW,
  type ChangeRecord,
} from "../change-desk";
import type { Apply, Part, Pace } from "./store";

/* The numbers and shapes of lesson 08.01. Rows, keys and sequence numbers are ILLUSTRATIVE (the kit's orders story); the table size comes from the real Delta log of Track 02; cost is MODELLED. */

export const LEAD = 700;

/* ── Step 1 · the source never stops ──────────────────────────────────────────────────────── */

/** The slips of the first two batches, in arrival order. */
export const STREAM: readonly ChangeRecord[] = ORDER_BATCHES.slice(0, 2).flat();
export const PACES: Record<Pace, { count: number; gap: number; label: string }> = {
  quiet: { count: 5, gap: 1500, label: "Quiet" },
  busy: { count: STREAM.length, gap: 600, label: "Busy" },
};
/** Time a slip takes from the chute to the desk's edge. */
export const RIDE = 3400;
export const emitAt = (i: number, pace: Pace) => LEAD + i * PACES[pace].gap;
export const streamEnd = (pace: Pace) => emitAt(PACES[pace].count - 1, pace) + RIDE + 600;

/* ── Step 2 · full snapshots ──────────────────────────────────────────────────────────────── */

export const DIFF = diffSnapshots(SNAPSHOT_N1, SNAPSHOT_N);
export const SNAP = {
  rowsPrev: SNAPSHOT_N1.length,
  rowsNow: SNAPSHOT_N.length,
  /** Rows of snapshot N that are new or different from N-1. */
  changed: DIFF.filter((s) => s.op !== "D").length,
  deleted: DIFF.filter((s) => s.op === "D").length,
  /** Log slips for the same day (batches 1 and 2). */
  logSlips: STREAM.length,
} as const;
export const DELETED_KEY = DIFF.find((s) => s.op === "D")?.key ?? keyOf(9);

/** Timeline of the snapshot run (ms): the cart leaves, arrives, the diff machine compares, the slips ride. */
export const SNAPT = { go: LEAD, arrive: LEAD + 2800, compare: LEAD + 3000, printed: LEAD + 5400, gap: 650, ride: 2800 } as const;
export const snapEnd = (slips: number) => SNAPT.printed + Math.max(0, slips - 1) * SNAPT.gap + SNAPT.ride + 600;

/* ── Step 3 · anatomy and the sequence number ─────────────────────────────────────────────── */

/** The two slips for order #04: the update with sequence 7 arrives first, the older sequence 5 after it. */
export const LATE_PAIR: readonly [ChangeRecord, ChangeRecord] = [slipById("s7"), slipById("s5")];
export const SLIP = LATE_PAIR[0];
export const CARD_KEY = SLIP.key;
/** Playhead times (ms) of step 3. */
export const ANAT = { first: 600, firstIn: 3000, second: 1400, secondIn: 3800, applyFrom: 3400, fileMs: 1000 } as const;

export interface CardAt {
  value: string;
  seq: number;
}
export const CARD_START: CardAt = { value: "pending", seq: 0 };

/** When each slip is filed on card #04, and what the card then shows, in arrival order or in sequence order. */
export function applyPlan(order: Apply): Array<{ slip: ChangeRecord; fileAt: number; card: CardAt }> {
  const slips = order === "arrival" ? [...LATE_PAIR] : [...LATE_PAIR].sort((a, b) => a.seq - b.seq);
  return slips.map((slip, i) => ({
    slip,
    fileAt: ANAT.applyFrom + 600 + i * ANAT.fileMs,
    card: { value: slip.image.status, seq: slip.seq },
  }));
}
/** The card after the last slip. */
export const finalCard = (order: Apply): CardAt => applyPlan(order).at(-1)!.card;
export const anatEnd = ANAT.applyFrom + 600 + 2 * ANAT.fileMs + 1200;

/** The four parts of a slip: what each is, and where the real shapes carry it (step 4). */
export const PARTS: Record<Part, { label: string; value: (s: ChangeRecord) => string; gloss: string }> = {
  op: { label: "Operation", value: (s) => `${s.op} · ${{ I: "insert", U: "update", D: "delete" }[s.op]}`, gloss: "what happened to the row" },
  key: { label: "Key", value: (s) => `order_id ${s.key}`, gloss: "which row it happened to" },
  seq: { label: "Sequence number", value: (s) => String(s.seq), gloss: "where it sits in the source's history" },
  image: { label: "Row image", value: (s) => `${s.image.status} · ${s.image.price}`, gloss: "the values after the change" },
};
export const PART_ORDER: readonly Part[] = ["op", "key", "seq", "image"];

/* ── Step 4 · documented shapes ───────────────────────────────────────────────────────────── */

export interface FieldRow {
  field: string;
  /** Value in the old-values row / the new-values row (Debezium: one value). */
  value: string;
  after?: string;
  part: Part;
  gloss: string;
}

const hex = (s: string | null | undefined) => (s ?? "NULL");
const OLD = { ...SQLSERVER_CDC_ROW, __$seqval: "0x0000002A0000014C0001", __$operation: 3, status: "packed", __$command_id: 1 } as const;
const NEW = { ...SQLSERVER_CDC_ROW, __$command_id: 2 } as const;

/** The SQL Server change table: the documented columns, one row for the old values (3) and one for the new (4). Values are PLACEHOLDERS. */
export const SQL_ROWS: readonly FieldRow[] = [
  { field: "__$start_lsn", value: hex(OLD.__$start_lsn), after: hex(NEW.__$start_lsn), part: "seq", gloss: "commit LSN: shared by the whole transaction" },
  { field: "__$seqval", value: hex(OLD.__$seqval), after: hex(NEW.__$seqval), part: "seq", gloss: "order in the log (the docs: do not order by it)" },
  { field: "__$operation", value: String(OLD.__$operation), after: String(NEW.__$operation), part: "op", gloss: "1 delete · 2 insert · 3 update old · 4 update new" },
  { field: "__$update_mask", value: OLD.__$update_mask, after: NEW.__$update_mask, part: "image", gloss: "bit mask of the columns that changed" },
  { field: "order_id", value: String(OLD.order_id), after: String(NEW.order_id), part: "key", gloss: "the row's key" },
  { field: "customer_id", value: String(OLD.customer_id), after: String(NEW.customer_id), part: "image", gloss: "captured column" },
  { field: "region", value: OLD.region, after: NEW.region, part: "image", gloss: "captured column" },
  { field: "status", value: OLD.status, after: NEW.status, part: "image", gloss: "captured column (this one changed)" },
  { field: "price", value: String(OLD.price), after: String(NEW.price), part: "image", gloss: "captured column" },
  { field: "__$command_id", value: String(OLD.__$command_id), after: String(NEW.__$command_id), part: "seq", gloss: "order of steps inside a transaction" },
];

export const SQL_RAW: readonly string[] = [OLD, NEW].map((r) => JSON.stringify(r));

const D = DEBEZIUM_ENVELOPE;
/** The Debezium envelope: one event with the old and the new image. Values are PLACEHOLDERS; the source block is trimmed. */
export const DBZ_ROWS: readonly FieldRow[] = [
  { field: "op", value: `"${D.op}"`, part: "op", gloss: "c create · u update · d delete · r snapshot read" },
  { field: "after.order_id", value: String(D.after.order_id), part: "key", gloss: "the row's key (also sent as the message key)" },
  { field: "source.change_lsn", value: `"${D.source.change_lsn}"`, part: "seq", gloss: "the change's LSN" },
  { field: "source.commit_lsn", value: `"${D.source.commit_lsn}"`, part: "seq", gloss: "the transaction's commit LSN" },
  { field: "before", value: `status "${D.before.status}"`, part: "image", gloss: "the row before the change" },
  { field: "after", value: `status "${D.after.status}"`, part: "image", gloss: "the row after the change" },
  { field: "ts_ms", value: String(D.ts_ms), part: "seq", gloss: "when the connector processed it" },
];
export const DBZ_RAW: readonly string[] = [JSON.stringify(D)];

/** The vendor field names of each slip part, per shape (plates and facts). */
export const VENDOR_PART: Record<"sqlserver" | "debezium", Record<Part, string>> = {
  sqlserver: { op: "__$operation", key: "order_id", seq: "__$start_lsn + __$command_id", image: "the captured columns" },
  debezium: { op: "op", key: "after.order_id", seq: "source.change_lsn", image: "before and after" },
};

/* ── Step 5 · bronze ──────────────────────────────────────────────────────────────────────── */

export const BATCH_COUNT = ORDER_BATCHES.length;
export const BATCH_SIZES = ORDER_BATCHES.map((b) => b.length);
/** The records landed after n batches, in arrival order: bronze appends and never updates. */
export const bronzeRows = (n: number): ChangeRecord[] => ORDER_BATCHES.slice(0, n).flat();
export const fileName = (n: number) => `part-${String(n).padStart(4, "0")}`;
/** Keys that appear more than once in bronze after n batches. */
export const repeatedKeys = (n: number): number => {
  const seen = new Map<number, number>();
  bronzeRows(n).forEach((s) => seen.set(s.key, (seen.get(s.key) ?? 0) + 1));
  return [...seen.values()].filter((c) => c > 1).length;
};
export const LAND = { first: LEAD, gap: 650, ride: 2600 } as const;
export const landEnd = (n: number) => LAND.first + (BATCH_SIZES[n - 1] - 1) * LAND.gap + LAND.ride + 900;

/* ── Step 6 · trade-off ───────────────────────────────────────────────────────────────────── */

/** Change rates on the slider: the share of the table's rows that change in a night (an assumption). */
export const RATES = [0.001, 0.005, 0.02, 0.05, 0.1] as const;
export const fmtRate = (r: number) => `${+(r * 100).toFixed(1)}%`;
export const costAt = (rateIndex: number) => cdcCost(RATES[rateIndex]);

/** "3.9×" for a ratio above 1, "0.4×" below. */
export const fmtRatio = (x: number) => (x >= 10 ? `${Math.round(x)}×` : `${x.toFixed(1)}×`);
export const fmtBig = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${(n / 1e3).toFixed(1)} KB`);
