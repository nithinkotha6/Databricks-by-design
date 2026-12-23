import {
  cdcCost,
  dedupLatest,
  diffSnapshots,
  ORDER_BATCHES,
  sequenceSlips,
  slipFlags,
  slotOfKey,
  SNAPSHOT_N,
  SNAPSHOT_N1,
  type ChangeRecord,
  type OrderRow,
} from "../change-desk";

/*
 * The pure model of lesson 09.04: how a desk applies waves of change slips to the 12 inventory cards (the rows of `contoso.silver.orders`), and
 * the timeline the scenes play from it. Every row, key and sequence number is the kit's ILLUSTRATIVE orders story (../change-desk/estate.ts).
 *   Rules        what a desk does: sort the slips by sequence number, dedupe, guard (skip a slip not newer than the card's last-applied number),
 *                apply deletes, apply truncates. RULES.merge = the hand-written MERGE of Track 08 (dedupe + guard, arrival order); RULES.auto = AUTO CDC
 *                (sort + guard: SCD Type 1 drops a change older than the current version); RULES.plain = a MERGE with no guard (last arrival wins).
 *   applyWave    one wave (a micro-batch) onto a table -> per-slip outcomes and the new table
 *   layout       the timeline of waves: arrivals along the belt, the sequencer's turn, the filing of each slip (all times in ms of the step's playhead)
 *   scd2Versions the history cards of an SCD Type 2 target (`__START_AT` = the sequence number of the slip that made it)
 *   derivedSlips what AUTO CDC FROM SNAPSHOT derives from two snapshots: the net change only, all carrying the snapshot's version
 */

export interface Rules {
  sort: boolean;
  dedup: boolean;
  guard: boolean;
  deletes: boolean;
  truncates: boolean;
}

export const RULES = {
  merge: { sort: false, dedup: true, guard: true, deletes: true, truncates: false },
  auto: { sort: true, dedup: false, guard: true, deletes: true, truncates: false },
  plain: { sort: false, dedup: false, guard: false, deletes: true, truncates: false },
} as const satisfies Record<string, Rules>;

export type Outcome = "applied" | "stale" | "dropped" | "deleted" | "ignored" | "truncated";

export interface Step {
  slip: ChangeRecord;
  outcome: Outcome;
  /** The card after the slip (for a delete: the card as it was; null when there is no card). */
  after: OrderRow | null;
}

/** A TRUNCATE record: no key (order_id 0), the highest sequence number. It is drawn as a delete slip marked ALL. */
export const TRUNCATE: ChangeRecord = {
  id: "t15",
  op: "D",
  key: 0,
  seq: 15,
  image: { order_id: 0, customer_id: 0, region: "West", status: "pending", price: 0 },
  batch: 5,
  source: "log",
};
export const isTruncate = (s: ChangeRecord): boolean => s.key === 0;
export const slipKey = (s: ChangeRecord): number | string => (isTruncate(s) ? "ALL" : s.key);

export function applyWave(table: readonly OrderRow[], wave: readonly ChangeRecord[], rules: Rules): { steps: Step[]; table: OrderRow[] } {
  const cur = new Map(table.map((r) => [r.order_id, r]));
  const dropped = new Set(rules.dedup ? dedupLatest(wave).dropped.map((s) => s.id) : []);
  const order = rules.sort ? sequenceSlips(wave) : [...wave];
  const steps: Step[] = [];
  for (const s of order) {
    const card = cur.get(s.key) ?? null;
    if (dropped.has(s.id)) steps.push({ slip: s, outcome: "dropped", after: card });
    else if (isTruncate(s)) {
      if (rules.truncates) cur.clear();
      steps.push({ slip: s, outcome: rules.truncates ? "truncated" : "ignored", after: null });
    } else if (rules.guard && card && s.seq <= card.last_seq) steps.push({ slip: s, outcome: "stale", after: card });
    else if (s.op === "D" && rules.deletes) {
      if (card) cur.delete(s.key);
      steps.push({ slip: s, outcome: card ? "deleted" : "ignored", after: card });
    } else {
      const next: OrderRow = { ...s.image, last_seq: s.seq, is_deleted: false };
      cur.set(s.key, next);
      steps.push({ slip: s, outcome: "applied", after: next });
    }
  }
  return { steps, table: [...cur.values()].sort((a, b) => a.order_id - b.order_id) };
}

/* ── The timeline ─────────────────────────────────────────────────────────────────────────── */

export interface Timing {
  start: number;
  /** Between two slips leaving. */
  gap: number;
  /** A slip's ride to the in tray. */
  ride: number;
  /** The sequencer arm's turn (only for a wave of two or more slips on a sorting desk). */
  seq: number;
  /** Between two slips being filed. */
  applyGap: number;
  /** A slip's trip from the tray to its card. */
  file: number;
  waveGap: number;
}

export const NORMAL: Timing = { start: 500, gap: 650, ride: 1500, seq: 1500, applyGap: 800, file: 800, waveGap: 500 };
export const FAST: Timing = { start: 500, gap: 280, ride: 1300, seq: 900, applyGap: 420, file: 650, waveGap: 400 };

export interface Item {
  slip: ChangeRecord;
  wave: number;
  /** The slip leaves its start and lands in the in tray. */
  depart: number;
  landed: number;
  /** The slip leaves the tray for its card (or the bin) and gets there. */
  out: number;
  done: number;
  outcome: Outcome;
  after: OrderRow | null;
  /** The part states while the slip is on the belt. */
  duplicate: boolean;
  stale: boolean;
  slot: number;
}

export interface WaveTimes {
  landed: number;
  seqStart: number;
  seqEnd: number;
  applyStart: number;
  applyEnd: number;
  sorts: boolean;
}

export interface Layout {
  startTable: readonly OrderRow[];
  /** Arrival order, all waves. */
  items: Item[];
  waves: WaveTimes[];
  table: OrderRow[];
  end: number;
}

export function layout(startTable: readonly OrderRow[], waves: readonly (readonly ChangeRecord[])[], rules: Rules, tm: Timing = NORMAL, rest = 1800): Layout {
  const items: Item[] = [];
  const times: WaveTimes[] = [];
  let table: readonly OrderRow[] = startTable;
  let t = tm.start;
  waves.forEach((wave, w) => {
    const flags = slipFlags(wave, table);
    const departs = wave.map((_, i) => t + i * tm.gap);
    const landed = departs.map((d) => d + tm.ride);
    const allLanded = Math.max(...landed);
    const sorts = rules.sort && wave.length > 1;
    const seqStart = allLanded + 150;
    const seqEnd = seqStart + (sorts ? tm.seq : 0);
    const applyStart = seqEnd + 250;
    const run = applyWave(table, wave, rules);
    const base = items.length;
    wave.forEach((s, i) => {
      const j = run.steps.findIndex((x) => x.slip.id === s.id);
      const out = applyStart + j * tm.applyGap;
      items[base + i] = {
        slip: s,
        wave: w,
        depart: departs[i],
        landed: landed[i],
        out,
        done: out + tm.file,
        outcome: run.steps[j].outcome,
        after: run.steps[j].after,
        duplicate: flags[s.id]?.duplicate ?? false,
        stale: flags[s.id]?.stale ?? false,
        slot: isTruncate(s) ? 0 : slotOfKey(s.key),
      };
    });
    const applyEnd = applyStart + (run.steps.length - 1) * tm.applyGap + tm.file;
    times.push({ landed: allLanded, seqStart, seqEnd, applyStart, applyEnd, sorts });
    table = run.table;
    t = applyEnd + tm.waveGap;
  });
  return { startTable, items, waves: times, table: [...table], end: t + rest };
}

/* ── SCD Type 2 ───────────────────────────────────────────────────────────────────────────── */

export interface Version {
  key: number;
  status: string;
  /** `__START_AT`: the sequence number of the slip that made this version (0 = the initial load). */
  from: number;
  /** `__END_AT`: null while it is the current version. */
  to: number | null;
  /** Index (in `Layout.items`) of the slip that made it (-1 = it was there at the start) and of the slip that ended it (-1 = not ended). */
  made: number;
  ended: number;
}

/** The versions of every key the layout touches, as an SCD Type 2 target holds them (slips applied in sequence order). */
export function scd2Versions(lay: Layout): Version[] {
  const keys = new Set(lay.items.map((i) => i.slip.key));
  const out: Version[] = lay.startTable.filter((r) => keys.has(r.order_id)).map((r) => ({ key: r.order_id, status: r.status, from: 0, to: null, made: -1, ended: -1 }));
  const ordered = lay.items.map((it, i) => ({ it, i })).sort((a, b) => a.it.out - b.it.out);
  for (const { it, i } of ordered) {
    if (it.outcome !== "applied" && it.outcome !== "deleted") continue;
    const cur = out.find((v) => v.key === it.slip.key && v.to === null);
    if (cur) {
      cur.to = it.slip.seq;
      cur.ended = i;
    }
    if (it.outcome === "applied") out.push({ key: it.slip.key, status: it.slip.image.status, from: it.slip.seq, to: null, made: i, ended: -1 });
  }
  return out.sort((a, b) => a.key - b.key || a.from - b.from);
}

/* ── Snapshots ────────────────────────────────────────────────────────────────────────────── */

/** The version of snapshot N (N-1 is version 1): every slip the diff derives carries it. */
export const SNAP_VERSION = 2;

/** The slips AUTO CDC FROM SNAPSHOT derives from snapshot N-1 and N: the net change only, all at the snapshot's version. */
export const derivedSlips = (): ChangeRecord[] => diffSnapshots(SNAPSHOT_N1, SNAPSHOT_N).map((s) => ({ ...s, seq: SNAP_VERSION }));

/** The orders as snapshot N-1 shows them, every card at snapshot version 1. */
export const snapshotStart = (table: readonly OrderRow[]): OrderRow[] => table.map((r) => ({ ...r, last_seq: 1 }));

/** The change feed of the same two days: batches 1 and 2 (10 slips; the last batch opens with the late seq 5). */
export const FEED_WAVES: readonly (readonly ChangeRecord[])[] = ORDER_BATCHES.slice(0, 2);

export { cdcCost };
