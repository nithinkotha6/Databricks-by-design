"use client";

import { Fragment, type ReactNode } from "react";
import {
  AutoChangeDesk,
  BELT,
  BELT_R,
  cardSlot,
  ChangeSlip,
  diffOutPath,
  fileToCard,
  intoDesk,
  InventoryCard,
  keyTag,
  Mover,
  opLabel,
  ReconciliationDesk,
  SLIP_TINT,
  toBin,
  TRAY_IN_AT,
  slotOfKey,
  usePassedEach,
  useStateAt,
  type AutoDeskState,
  type CardState,
  type ChangeRecord,
  type DeskState,
  type LanePath,
  type OrderRow,
  type SlipState,
} from "../change-desk";
import { slipKey, type Item, type Layout } from "./run";

/*
 * Parts local to lesson 09.04 (the kit draws the desk, a card and a slip, but not a whole run):
 *   <RunDesk lay desk />     the auto-change desk (`auto`) or the reconciliation desk (`merge`) with its tray stack and its state following the layout
 *   <RunCards lay />         the 12 inventory cards, each changing when its slip is filed (blue ring = changed, dashed = new, ghosted = deleted)
 *   <RunSlips lay lane />    every slip: its ride to the in tray (`lane` "belt" from the west, "diff" from the diff machine) and its trip to its card or the bin
 *   <At t>                   draws its children once the playhead has passed t
 *   <ClauseCard>             an HTML card of AUTO CDC clauses (the active ones marked), top left of the scene
 *   <TapeCard>               an HTML card: the slips in the order they arrived, then in sequence order
 *   <SlipChip>               a slip-tinted glyph tile with its key and number (HTML)
 */

export function At({ t, children }: { t: number; children: ReactNode }) {
  const [on] = usePassedEach([t]);
  return on ? <>{children}</> : null;
}

/* ── The desk ─────────────────────────────────────────────────────────────────────────────── */

export function RunDesk({ lay, desk, hover }: { lay: Layout; desk: "auto" | "merge"; hover?: false }) {
  const landed = usePassedEach(lay.items.map((i) => i.landed));
  const out = usePassedEach(lay.items.map((i) => i.out));
  const inTray = Math.min(4, lay.items.filter((_, i) => landed[i] && !out[i]).length);
  const changes: Array<readonly [number, string]> = lay.waves.flatMap((w): Array<readonly [number, string]> =>
    desk === "auto"
      ? [...(w.sorts ? ([[w.seqStart, "sequencing"]] as const) : []), [w.applyStart, "applying"], [w.applyEnd, "idle"]]
      : [[w.landed, "matching"], [w.applyEnd, "idle"]],
  );
  const state = useStateAt<string>(changes, "idle");
  return desk === "auto" ? <AutoChangeDesk state={state as AutoDeskState} inTray={inTray} hover={hover} /> : <ReconciliationDesk state={state as DeskState} inTray={inTray} hover={hover} />;
}

/* ── The cards ────────────────────────────────────────────────────────────────────────────── */

interface Shown {
  row: OrderRow;
  state: CardState;
}

/** The cards at the playhead: the start table, then every slip filed so far (in the order they were filed). */
export function cardsAt(lay: Layout, filed: readonly boolean[]): Map<number, Shown> {
  const cards = new Map<number, Shown>();
  lay.startTable.forEach((r) => cards.set(r.order_id, { row: r, state: "live" }));
  lay.items
    .map((it, i) => ({ it, i }))
    .filter(({ i }) => filed[i])
    .sort((a, b) => a.it.done - b.it.done)
    .forEach(({ it }) => {
      const k = it.slip.key;
      if (it.outcome === "applied" && it.after) cards.set(k, { row: it.after, state: cards.has(k) ? "changed" : "new" });
      else if (it.outcome === "deleted" && it.after) cards.set(k, { row: it.after, state: "deleted" });
      else if (it.outcome === "truncated") cards.forEach((v, key) => cards.set(key, { ...v, state: "deleted" }));
    });
  return cards;
}

export function RunCards({ lay, hover }: { lay: Layout; hover?: false }) {
  const filed = usePassedEach(lay.items.map((i) => i.done));
  const cards = cardsAt(lay, filed);
  return (
    <>
      {[...cards.entries()].map(([k, { row, state }]) => {
        const [c, r] = cardSlot(slotOfKey(k));
        return <InventoryCard key={k} c={c} r={r} k={k} value={row.status} seq={row.last_seq} state={state} hover={hover} />;
      })}
    </>
  );
}

/* ── The slips ────────────────────────────────────────────────────────────────────────────── */

const intoDeskLane = (c0: number): LanePath => intoDesk(c0);
const diffIntoDesk = (): LanePath => [...diffOutPath(BELT.c1), [TRAY_IN_AT[0], BELT_R, TRAY_IN_AT[2]]];

const OUT_STATE: Record<Item["outcome"], SlipState> = { applied: "applied", deleted: "applied", truncated: "applied", stale: "stale", dropped: "dropped", ignored: "dropped" };

export function RunSlips({ lay, lane = "belt", desk = "auto", from = 13.6 }: { lay: Layout; lane?: "belt" | "diff"; desk?: "auto" | "merge"; from?: number }) {
  return (
    <>
      {lay.items.map((it) => {
        const toCard = it.outcome === "applied" || it.outcome === "deleted" || it.outcome === "truncated";
        const key = slipKey(it.slip);
        const onBelt: SlipState = it.stale ? "stale" : it.duplicate && desk !== "auto" ? "duplicate" : "pending";
        return (
          <Fragment key={it.slip.id}>
            <Mover path={lane === "belt" ? intoDeskLane(from) : diffIntoDesk()} t0={it.depart} t1={it.landed} showAfter={false}>
              <ChangeSlip op={it.slip.op} k={key} seq={it.slip.seq} state={onBelt} />
            </Mover>
            <Mover path={toCard ? (it.outcome === "truncated" ? fileToCard(5) : fileToCard(it.slot)) : toBin()} t0={it.out} t1={it.done} showAfter={!toCard}>
              <ChangeSlip op={it.slip.op} k={key} seq={it.slip.seq} state={OUT_STATE[it.outcome]} />
            </Mover>
          </Fragment>
        );
      })}
    </>
  );
}

/* ── HTML cards ───────────────────────────────────────────────────────────────────────────── */

export interface Clause {
  text: string;
  /** The clause the step is about (marked). */
  on?: boolean;
  /** Not in the statement at the moment (greyed, e.g. an option the learner has not chosen). */
  off?: boolean;
}

export function ClauseCard({ title, lines, note, bottom = false }: { title: string; lines: readonly Clause[]; note?: string; bottom?: boolean }) {
  return (
    <div className={`absolute ${bottom ? "bottom-4" : "top-20"} left-4 z-10 w-[19.5rem] rounded-3 border border-border-default bg-surface-raised p-3 shadow-e1 max-md:hidden`} aria-label={title}>
      <p className="type-overline text-text-secondary">{title}</p>
      <pre className="mt-2 flex flex-col font-mono text-[11px] leading-[1.45] whitespace-pre-wrap text-text-primary">
        {lines.map((l, i) => (
          <span key={i} className={l.on ? "-mx-1 rounded-1 bg-surface-sunk px-1 font-bold" : l.off ? "text-text-secondary line-through opacity-60" : undefined}>
            {l.text || " "}
          </span>
        ))}
      </pre>
      {note && <p className="mt-2 type-mono-xs text-text-secondary">{note}</p>}
    </div>
  );
}

/** A slip-tinted glyph tile with the key and the number, as an HTML chip. */
export function SlipChip({ slip }: { slip: ChangeRecord }) {
  const tint = SLIP_TINT[slip.op];
  return (
    <span className="inline-flex items-center gap-1 rounded-1 border border-border-default bg-surface-base py-px pr-1 pl-px font-mono text-[11px] text-text-primary">
      <span className="flex size-4 items-center justify-center rounded-1 font-bold" style={{ background: tint.fill, color: tint.glyph }} aria-hidden>
        {opLabel(slip.op)}
      </span>
      {slip.key === 0 ? "ALL" : keyTag(slip.key)}·{slip.seq}
    </span>
  );
}

export function TapeCard({ lay, sorted }: { lay: Layout; sorted: ChangeRecord[] }) {
  const landed = usePassedEach(lay.items.map((i) => i.depart));
  const [done] = usePassedEach([lay.waves[0].seqEnd]);
  return (
    <div className="absolute bottom-4 left-4 z-10 w-[19.5rem] rounded-3 border border-border-default bg-surface-raised p-3 shadow-e1 max-md:hidden" aria-label="Slip order">
      <p className="type-overline text-text-secondary">Arrived, in this order (key · seq)</p>
      <div className="mt-1 flex min-h-[22px] flex-wrap gap-1">
        {lay.items.map((it, i) => (landed[i] ? <SlipChip key={it.slip.id} slip={it.slip} /> : null))}
      </div>
      <p className="mt-2 type-overline text-text-secondary">After the sequencer arm</p>
      <div className="mt-1 flex min-h-[22px] flex-wrap gap-1">{done ? sorted.map((s) => <SlipChip key={s.id} slip={s} />) : <span className="type-mono-xs text-text-secondary">waiting for the arm…</span>}</div>
    </div>
  );
}
