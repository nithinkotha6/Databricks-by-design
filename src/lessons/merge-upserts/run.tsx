"use client";

import { Box, Floor } from "@/sim/primitives/shapes";
import {
  BELT_H,
  BELT_R,
  BIN_AT,
  ChangeSlip,
  DESK_F,
  DeskBase,
  EMIT_AT,
  Hovered,
  InventoryCard,
  MergePoint,
  Mover,
  TRAY_IN_AT,
  cardSlot,
  info,
  slipFlags,
  slotOfKey,
  usePassedEach,
  useStateAt,
  viewOf,
  type CardState,
  type ChangeRecord,
  type DeskState,
  type LanePath,
  type SlipOutcome,
  type SlipState,
} from "../change-desk";
import type { Round } from "./model";

/*
 * The scene shared by steps 1 to 8: change slips ride the belt in and wait on the floor south of it (the in-box), then the reconciliation desk runs ONE
 * MERGE: each slip goes to its card (applied), or to the reject bin (stale, or nothing to match), or is dropped at the dedup funnel; a MERGE that fails
 * (two slips for one card) jams the desk and nothing moves. `planRounds` lays the timeline of one or more MERGE statements out (pure); `useRunView`
 * turns the playhead into card states, the desk's state and the funnel's; `RunWorld` draws them. The Base only draws the belt zone: everything here is a Scene.
 *
 * Timing per round (ms from its start): slips leave the source 520 apart and arrive after a distance-proportional ride; the MERGE starts 500 after the last
 * arrival; each slip then leaves for its card 150 apart (a MERGE decides on the table as it was BEFORE the statement, so the order does not matter) and lands 1100 later.
 */

export const VIEW = viewOf({ c0: 12, c1: 30, r0: 3.5, r1: 18, h: 0 }, 125);

export const T = { E0: 500, GAP: 520, WAIT: 500, GO: 300, STAGGER: 150, MOVE: 1100, GONE: 1300, TAIL: 900, JAM: 2400, SPEED: 0.0098 } as const;
export const FUNNEL_AT: readonly [number, number] = [13.4, BELT_R];
const FUNNEL_STOP_C = FUNNEL_AT[0] - 0.9;
const TRAY_H = DESK_F.h + 0.16;

/** The in-box: slot k of the floor south of the belt (3 columns, rows going south). */
export const inboxAt = (k: number): readonly [number, number] => [14.6 + (k % 3) * 1.9, 10.4 + Math.floor(k / 3) * 1.8];

const lenToBelt = (c: number) => c - EMIT_AT[0];

export type StaleMode = "show" | "after" | "hide";

export interface SlipPlan {
  s: ChangeRecord;
  outcome: SlipOutcome;
  dest: "card" | "bin" | "funnel" | "inbox";
  emit: number;
  arrive: number;
  go: number;
  done: number;
  /** Time the dropped slip meets its twin at the funnel. */
  meet: number;
  slot: number;
  duplicate: boolean;
  stale: boolean;
  /** The round deduplicates first: a duplicate-key slip is not flagged as a jam. */
  dedupFlag: boolean;
}

export interface RoundPlan {
  slips: SlipPlan[];
  merge: number;
  end: number;
  jam: boolean;
}

const destOf = (outcome: SlipOutcome, failed: boolean): SlipPlan["dest"] =>
  failed ? "inbox" : outcome === "dropped-duplicate" ? "funnel" : outcome === "skipped-stale" || outcome === "ignored" ? "bin" : "card";

/** One round's timeline (pure). */
export function planRound(round: Round, start: number): RoundPlan {
  const { batch, result, before } = round;
  const failed = !result.ok;
  const flags = slipFlags(batch, before);
  let slot = 0;
  const slips: SlipPlan[] = batch.map((s, i) => {
    const outcome = result.outcomes[s.id] ?? "ignored";
    const dest = destOf(outcome, failed);
    const emit = start + T.E0 + i * T.GAP;
    const k = dest === "funnel" ? -1 : slot++;
    const [ic, ir] = inboxAt(Math.max(k, 0));
    const len = dest === "funnel" ? lenToBelt(FUNNEL_STOP_C) : lenToBelt(ic) + (ir - BELT_R);
    return { s, outcome, dest, emit, arrive: emit + len / T.SPEED, go: Infinity, done: Infinity, meet: Infinity, slot: k, duplicate: flags[s.id].duplicate, stale: flags[s.id].stale, dedupFlag: !!round.opts.dedup };
  });
  slips.forEach((sp) => {
    if (sp.dest !== "funnel") return;
    const kept = slips.find((o) => o.s.key === sp.s.key && o.dest !== "funnel");
    const passes = kept ? kept.emit + lenToBelt(FUNNEL_AT[0]) / T.SPEED : sp.arrive;
    sp.meet = Math.max(sp.arrive, passes);
  });
  const queued = slips.filter((sp) => sp.dest !== "funnel");
  const last = queued.length ? Math.max(...queued.map((sp) => sp.arrive)) : start + T.E0;
  const merge = last + T.WAIT;
  let j = 0;
  slips.forEach((sp) => {
    if (sp.dest === "card" || sp.dest === "bin") {
      sp.go = merge + T.GO + j++ * T.STAGGER;
      sp.done = sp.go + T.MOVE;
    }
  });
  const landed = slips.filter((sp) => Number.isFinite(sp.done)).map((sp) => sp.done);
  return { slips, merge, jam: failed, end: failed ? merge + T.JAM : (landed.length ? Math.max(...landed) : merge) + T.TAIL };
}

/** Plan several MERGE statements in a row: round i starts at `starts[i]`, or a gap after the previous one ends. */
export function planRounds(rounds: readonly Round[], starts: ReadonlyArray<number | undefined> = [], gap = 900): RoundPlan[] {
  const plans: RoundPlan[] = [];
  rounds.forEach((r, i) => plans.push(planRound(r, starts[i] ?? (i === 0 ? 0 : plans[i - 1].end + gap))));
  return plans;
}

/* ── The view (playhead → states) ─────────────────────────────────────────────────────────── */

export interface CardView {
  k: number;
  value: string;
  seq: number;
  state: CardState;
  /** 1 for a second card of the same key (a duplicate row). */
  copy: number;
}

export interface ViewOptions {
  show?: "status" | "price";
  /** Cards removed at a time (the by-source delete): a ghost for a moment, then gone. */
  vanish?: { keys: readonly number[]; at: number };
}

export interface RunView {
  cards: CardView[];
  desk: DeskState;
  merging: boolean;
  /** Per round: the MERGE started / ended. */
  started: boolean[];
  ended: boolean[];
}

export function useRunView(rounds: readonly Round[], plans: readonly RoundPlan[], { show = "status", vanish }: ViewOptions = {}): RunView {
  const landings = plans.flatMap((pl, r) => pl.slips.filter((sp) => sp.dest === "card").map((sp) => ({ r, sp })));
  const done = usePassedEach(landings.map((l) => l.sp.done));
  const gone = usePassedEach(landings.map((l) => l.sp.done + T.GONE));
  const marks = usePassedEach(plans.flatMap((pl) => [pl.merge, pl.end]));
  const windows = plans.flatMap((pl) => pl.slips.filter((sp) => sp.dest === "funnel").flatMap((sp) => [sp.meet - 200, sp.meet + 1000]));
  const win = usePassedEach(windows);
  const [vanished, vanishedFor] = usePassedEach([vanish?.at ?? Infinity, (vanish?.at ?? Infinity) + T.GONE]);

  const text = (r: { price: number; status: string }) => (show === "price" ? r.price.toFixed(2) : r.status);
  const cards = new Map<number, CardView[]>();
  (rounds[0]?.before ?? []).forEach((r) => cards.set(r.order_id, [{ k: r.order_id, value: text(r), seq: r.last_seq, state: "live", copy: 0 }]));
  landings.forEach(({ r, sp }, i) => {
    if (!done[i]) return;
    const rows = rounds[r].result.table.filter((x) => x.order_id === sp.s.key);
    const cur = cards.get(sp.s.key) ?? [];
    const view = (row: (typeof rows)[number], state: CardState, copy: number): CardView => ({
      k: sp.s.key,
      value: row.is_deleted ? "is_deleted" : text(row),
      seq: row.last_seq,
      state: row.is_deleted ? "deleted" : state,
      copy,
    });
    if (sp.outcome === "deleted") cards.set(sp.s.key, gone[i] ? [] : cur.map((c) => ({ ...c, state: "deleted" })));
    else if (sp.outcome === "inserted") cards.set(sp.s.key, [...cur, view(rows[Math.min(cur.length, rows.length - 1)], "new", cur.length)]);
    else if (rows.length) cards.set(sp.s.key, [view(rows[0], "changed", 0)]);
  });
  if (vanish && vanished) {
    vanish.keys.forEach((k) => {
      const cur = cards.get(k) ?? [];
      cards.set(k, vanishedFor ? [] : cur.map((c) => ({ ...c, state: "deleted" })));
    });
  }

  let desk: DeskState = "idle";
  plans.forEach((pl, i) => {
    if (marks[2 * i] && (pl.jam || !marks[2 * i + 1])) desk = pl.jam ? "jammed" : "matching";
  });
  let merging = false;
  for (let i = 0; i < win.length; i += 2) if (win[i] && !win[i + 1]) merging = true;
  return {
    cards: [...cards.values()].flat().sort((a, b) => a.k - b.k || a.copy - b.copy),
    desk,
    merging,
    started: plans.map((_, i) => marks[2 * i]),
    ended: plans.map((_, i) => marks[2 * i + 1]),
  };
}

/* ── Drawing ──────────────────────────────────────────────────────────────────────────────── */

const pathIn = (sp: SlipPlan): LanePath => {
  const belt: [number, number, number] = [EMIT_AT[0], BELT_R, BELT_H];
  if (sp.dest === "funnel") return [belt, [FUNNEL_STOP_C, BELT_R, BELT_H]];
  const [c, r] = inboxAt(sp.slot);
  return [belt, [c, BELT_R, BELT_H], [c, r, 0.12]];
};

const pathOut = (sp: SlipPlan): LanePath => {
  const [c, r] = inboxAt(sp.slot);
  const start: [number, number, number] = [c, r, 0.12];
  if (sp.dest === "bin") return [start, [TRAY_IN_AT[0], BELT_R, TRAY_H + 0.3], [TRAY_IN_AT[0], 4.6, DESK_F.h + 0.4], [BIN_AT[0], BIN_AT[1], 0.1]];
  const [cc, cr] = cardSlot(slotOfKey(sp.s.key));
  return [start, [TRAY_IN_AT[0], BELT_R, TRAY_H + 0.3], [TRAY_IN_AT[0], BELT_R, DESK_F.h + 0.8], [cc, cr - 0.4, 1.8], [cc, cr - 0.05, 1.2]];
};

function SlipTrack({ sp, stale }: { sp: SlipPlan; stale: StaleMode }) {
  const initial: SlipState = sp.duplicate && !sp.dedupFlag ? "duplicate" : sp.stale && stale === "show" ? "stale" : "pending";
  const changes: Array<readonly [number, SlipState]> =
    sp.dest === "card"
      ? [[sp.done, sp.stale && stale === "after" ? "stale" : "applied"]]
      : sp.dest === "funnel"
        ? [[sp.meet, "dropped"]]
        : sp.dest === "bin"
          ? [[sp.done, sp.outcome === "ignored" ? "dropped" : "stale"]]
          : [];
  const state = useStateAt(changes, initial);
  const [left] = usePassedEach([sp.go]);
  const part = <ChangeSlip op={sp.s.op} k={sp.s.key} seq={sp.s.seq} state={state} />;
  const leaves = sp.dest === "card" || sp.dest === "bin";
  return (
    <>
      <Mover path={pathIn(sp)} t0={sp.emit} t1={sp.arrive} ease={false} showAfter>
        {leaves && left ? null : part}
      </Mover>
      {leaves && (
        <Mover path={pathOut(sp)} t0={sp.go} t1={sp.done} arc={sp.dest === "bin" ? 0 : 6}>
          {part}
        </Mover>
      )}
    </>
  );
}

function RejectBin() {
  return (
    <Hovered i={info("change-slip", "REJECT BIN", "Slips that were not applied", "A stale slip, or a delete for a card that is not there, ends here: MERGE does nothing with it")}>
      <g>
        <Box f={{ c0: BIN_AT[0] - 0.8, c1: BIN_AT[0] + 0.8, r0: BIN_AT[1] - 0.55, r1: BIN_AT[1] + 0.55, h: 0.22 }} mat="paper" />
      </g>
    </Hovered>
  );
}

const slotBox = (key: number) => {
  const [c, r] = cardSlot(slotOfKey(key));
  return { c0: c - 0.9, c1: c + 0.9, r0: r - 0.65, r1: r + 0.65, h: 0 };
};

export interface RunWorldProps {
  rounds: readonly Round[];
  plans: readonly RoundPlan[];
  view: RunView;
  funnel?: boolean;
  stale?: StaleMode;
  /** Card keys to ring (the clause picker). */
  rings?: readonly number[];
}

export function RunWorld({ rounds, plans, view, funnel = false, stale = "show", rings = [] }: RunWorldProps) {
  return (
    <>
      <DeskBase belt="running" state={view.desk} />
      <RejectBin />
      {funnel && <MergePoint c={FUNNEL_AT[0]} r={FUNNEL_AT[1]} state={view.merging ? "merging" : "idle"} />}
      {rings.map((k) => (
        <Floor key={`ring-${k}`} f={slotBox(k)} stroke="var(--focus-ring)" strokeWidth={2.5} />
      ))}
      {view.cards.map((c) => {
        const [cc, cr] = cardSlot(slotOfKey(c.k));
        return <InventoryCard key={`${c.k}-${c.copy}`} c={cc + c.copy * 2.4} r={cr} k={c.k} value={c.value} seq={c.seq} state={c.state} />;
      })}
      {plans.flatMap((pl, r) =>
        [...pl.slips].reverse().map((sp) => <SlipTrack key={`${rounds[r].id}-${sp.s.id}`} sp={sp} stale={stale} />),
      )}
    </>
  );
}
