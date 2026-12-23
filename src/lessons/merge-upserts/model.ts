import {
  ORDER_BATCHES,
  TARGET_N1,
  imageOf,
  keyOf,
  mergeBatch,
  slipById,
  type ChangeRecord,
  type Layout,
  type MergeOptions,
  type MergeResult,
  type OrderRow,
} from "../change-desk";

/*
 * The data of lesson 08.02: every MERGE the lesson plays is `mergeBatch` from the change-desk kit (a pure model of Delta's MERGE), run on the
 * kit's 10-row `contoso.silver.orders` and its four batches of change slips. ROWS, KEYS, SEQUENCE NUMBERS and the FILE counts are ILLUSTRATIVE or
 * MODELLED (the kit lays the 10 rows out in 3 files); the metric NAMES are Delta's operation metrics. A `Round` is one MERGE statement.
 */

export interface Round {
  id: string;
  before: readonly OrderRow[];
  batch: readonly ChangeRecord[];
  opts: MergeOptions;
  result: MergeResult;
}

export const roundOf = (id: string, before: readonly OrderRow[], batch: readonly ChangeRecord[], opts: MergeOptions = {}): Round => ({
  id,
  before,
  batch,
  opts,
  result: mergeBatch(before, batch, opts),
});

export const TABLE0 = TARGET_N1;
const batchOf = (n: number): readonly ChangeRecord[] => ORDER_BATCHES[n - 1];
export const rowOf = (table: readonly OrderRow[], n: number): OrderRow | undefined => table.find((r) => r.order_id === keyOf(n));

/** The tables after batches 1 and 2 are applied cleanly (deduplicated and guarded): the starting points of the later steps. */
const CLEAN: MergeOptions = { dedup: true, guard: true };
export const AFTER1: readonly OrderRow[] = mergeBatch(TABLE0, batchOf(1), CLEAN).table;
export const AFTER2: readonly OrderRow[] = mergeBatch(AFTER1, batchOf(2), CLEAN).table;

const twin = (s: ChangeRecord, patch: Partial<ChangeRecord>): ChangeRecord => ({ ...s, ...patch });

/* ── 1 · Setup ───────────────────────────────────────────────────────────────────────────── */

export type Pick1 = "both" | "known" | "new";
export const s1Round = (pick: Pick1): Round => roundOf("s1", TABLE0, pick === "known" ? [slipById("s2")] : pick === "new" ? [slipById("s1")] : [slipById("s1"), slipById("s2")]);

/* ── 2 · The clauses ─────────────────────────────────────────────────────────────────────── */

const S2_BATCH = [slipById("s1"), slipById("s2"), slipById("s6")];
export const s2Round = (): Round => roundOf("s2", TABLE0, S2_BATCH);
/** The cards no slip names: what `WHEN NOT MATCHED BY SOURCE` sees. */
export const UNNAMED: readonly number[] = TABLE0.filter((r) => !S2_BATCH.some((s) => s.key === r.order_id)).map((r) => r.order_id);
/** Keys of the cards each clause acts on. */
export const CLAUSE_KEYS = {
  matched: [keyOf(2), keyOf(9)],
  unmatched: [keyOf(11)],
  bysource: UNNAMED,
} as const;

/* ── 3 · Break it ────────────────────────────────────────────────────────────────────────── */

export type Dup3 = "known" | "new" | "none";
/** Two slips for a key that is NOT in the table yet (#12): MERGE does not fail, it inserts the key twice. */
const NEW12 = slipById("s9");
export const DUP_NEW: readonly ChangeRecord[] = [slipById("s1"), NEW12, twin(NEW12, { id: "s9x", seq: 10, image: { ...NEW12.image, status: "packed" } })];
export const s3Round = (kind: Dup3): Round =>
  roundOf("s3", TABLE0, kind === "known" ? batchOf(1) : kind === "new" ? DUP_NEW : batchOf(1).filter((s) => s.id !== "s3"));

/* ── 4 · Fix it: deduplicate ─────────────────────────────────────────────────────────────── */

export const s4Round = (dedup: boolean): Round => roundOf("s4", TABLE0, batchOf(1), { dedup });

/* ── 5 and 6 · Late slip ─────────────────────────────────────────────────────────────────── */

export const LATE = slipById("s5");
export const s5Round = (): Round => roundOf("s5", AFTER1, [LATE]);
export const s6Round = (guard: boolean): Round => roundOf("s6", AFTER1, batchOf(2), { guard });
/** What a reader sees in order #4: the seq 7 row before, then after the naive and after the guarded MERGE of the late slip. */
export const PREDICT = {
  before: rowOf(AFTER1, 4)!,
  naive: rowOf(s5Round().result.table, 4)!,
  guarded: rowOf(mergeBatch(AFTER1, [LATE], { guard: true }).table, 4)!,
};

/* ── 7 · Deletes ─────────────────────────────────────────────────────────────────────────── */

export type Del = "hard" | "soft";
/** An old update of order #9 that arrives after the delete. */
export const LATE9: ChangeRecord = { id: "s5x", op: "U", key: keyOf(9), seq: 5, image: { ...imageOf(rowOf(TABLE0, 9)!), status: "packed" }, batch: 2, source: "log" };
export const s7Rounds = (del: Del): readonly [Round, Round] => {
  const first = roundOf("s7a", TABLE0, [slipById("s6")], { guard: true, deletes: del });
  return [first, roundOf("s7b", first.result.table, [LATE9], { guard: true, deletes: del })];
};

/* ── 8 · foreachBatch ────────────────────────────────────────────────────────────────────── */

/** The micro-batch of the story: batch 3 (two updates) applied to the table after batches 1 and 2. Its number is B7, as in lesson 06.02. */
export const MICRO = 7;
export const s8Rounds = (guard: boolean): readonly [Round, Round] => {
  const opts: MergeOptions = { dedup: true, guard };
  const first = roundOf("s8a", AFTER2, batchOf(3), opts);
  return [first, roundOf("s8b", first.result.table, batchOf(3), opts)];
};

/* ── 9 · The commit ──────────────────────────────────────────────────────────────────────── */

/** Four slips for the commit: one insert, two updates and one delete; the updates and the delete are all in the first file when the table is clustered by key. */
export const BATCH9: readonly ChangeRecord[] = [
  slipById("s1"),
  slipById("s2"),
  slipById("s4"),
  { id: "d1", op: "D", key: keyOf(1), seq: 5, image: imageOf(TABLE0[0]), batch: 1, source: "log" },
];
export const s9Round = (layout: Layout): Round => roundOf("s9", TABLE0, BATCH9, { dedup: true, guard: true, layout });
