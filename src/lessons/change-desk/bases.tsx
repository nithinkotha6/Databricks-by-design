"use client";

import { Crate } from "@/sim/primitives/objects";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { Dim, LedgerBinder, Page } from "@/sim/primitives/yard";
import { ConveyorBelt, type BeltState } from "../conveyor-hall/parts";
import { Hovered, info, Lift, FloorText, useMark } from "../security-office/parts";
import { W } from "@/sim/iso";
import type { OrderRow } from "./estate";
import {
  AutoChangeDesk,
  BulletinBoard,
  DiffMachine,
  HistoryCard,
  HistoryDrawer,
  InventoryCard,
  MergePoint,
  ReconciliationDesk,
  SnapshotBinder,
  SourceDatabase,
  type AutoDeskState,
  type CardState,
  type DeskState,
  type FunnelState,
  type StripSpec,
} from "./parts";
import {
  BELT,
  BINDER_A_AT,
  BINDER_AT,
  BINDER_B_AT,
  CART_R,
  cardSlot,
  FILE_SIZE,
  FUNNEL_AT,
  GOLD_F,
  histSlot,
  LEDGER_F,
  OUT_BELT,
  pageAt,
  slotOfKey,
  TARGET_F,
  TIMELINE,
  timelineC,
  ZONES,
  fileAt,
  type ZoneId,
} from "./world";

/*
 * Persistent Bases of the Change-Order Desk: draw the zone(s) your lesson needs in its `Base` (drawn once under every step: drive them from store state only;
 * everything that moves is a Scene part from parts.tsx on top). Every Base takes `dim` (context at 40% saturation). `belt` ("running" | "stopped" | "drained")
 * is the belt's state in every zone: pass the SAME value to every Base on screen so the belt reads as one.
 *
 *   <SourceBase belt? emitting? binder? dim />      the source database, the snapshot cart lane (dashed, south) and, with `binder`, the binder of the day's full snapshot ("N")
 *   <BeltBase belt? diff? funnel? binders? dim />   the belt zone: `diff` "off" | "idle" | "comparing" draws the diff machine and `binders` ("a" = N-1, "b" = N) beside it;
 *                                                   `funnel` "off" | "idle" | "merging" draws the dedup funnel (`merge-point`) on the belt
 *   <DeskBase belt? desk? state? inTray? outTray? cards? slots? dim />   the desk zone: `desk` "reconciliation" | "auto" (the SAME footprint), its `state` (DeskState, or AutoDeskState
 *                                                   for "auto"), tray stacks, and the inventory cards (`cards` = CardSpec[]: build them from a table with `cardsOf`);
 *                                                   `slots` (default true) outlines the 12 card slots on the floor
 *   <TargetBase belt? files? pages? name? dim />    the silver table (`contoso.silver.orders`), its file crates (`files` = [{i, state: "live" | "ghost" | "new" | "touched"}],
 *                                                   i = FILE slot 0-7; touched = a slip on the crate: the file MERGE rewrites; ghost = removed, new = dashed, added) and the
 *                                                   ledger with sealed pages (`pages` = version numbers, newest 8)
 *   <HistoryBase cards? retired? marker? dim />     the history drawer, its cards (`cards` = HistoryCardSpec[]), the date timeline (`marker` = an ISO date: a flag on it)
 *   <BulletinBase strips? posting? gold? dim />     the outbound bulletin board (`strips` newest first, up to 8) and, with `gold`, the downstream gold aggregator
 *                                                   (`contoso.gold.revenue`; `gold.state` "idle" | "reading" and `gold.crates` 0-4)
 *   <HallBase zones? belt? source? beltZone? desk? target? history? bulletin? dim />   the whole lot or any subset (default: source, belt, desk, target); per-zone props go to that Base
 *
 * `cardsOf(table, opts?)` builds the card specs of a table: `show` "status" | "price" picks the value line, `changed` / `fresh` mark keys (blue ring / dashed), and `before`
 * (the previous table) adds a ghosted card for each hard-deleted key.
 */

export type { BeltState };

const ZoneFloor = ({ zone }: { zone: ZoneId }) => <Floor f={ZONES[zone]} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

/* ── Source ───────────────────────────────────────────────────────────────────────────────── */

export function SourceBase({ belt = "running", emitting = false, binder = false, dim = false }: { belt?: BeltState; emitting?: boolean; binder?: boolean; dim?: boolean }) {
  return (
    <Dim on={dim}>
      <ZoneFloor zone="source" />
      <WorldLine points={[[-3, CART_R, 0], [9.5, CART_R, 0]]} stroke="var(--scene-lane)" dash="2 4" opacity={0.7} />
      <SourceDatabase state={emitting ? "emitting" : "idle"} />
      {binder && <SnapshotBinder c={BINDER_AT[0]} r={BINDER_AT[1]} label="N" />}
      <ConveyorBelt c0={BELT.c0} c1={ZONES.belt.c0} state={belt} beacon={false} />
    </Dim>
  );
}

/* ── Belt zone ────────────────────────────────────────────────────────────────────────────── */

export interface BeltBaseProps {
  belt?: BeltState;
  diff?: "off" | "idle" | "comparing";
  funnel?: "off" | FunnelState;
  binders?: readonly ("a" | "b")[];
  dim?: boolean;
}

export function BeltBase({ belt = "running", diff = "off", funnel = "off", binders = [], dim = false }: BeltBaseProps) {
  return (
    <Dim on={dim}>
      <ZoneFloor zone="belt" />
      <ConveyorBelt c0={ZONES.belt.c0} c1={ZONES.desk.c0} state={belt} beacon={false} />
      {diff !== "off" && <DiffMachine state={diff} />}
      {binders.includes("a") && <SnapshotBinder c={BINDER_A_AT[0]} r={BINDER_A_AT[1]} label="N-1" />}
      {binders.includes("b") && <SnapshotBinder c={BINDER_B_AT[0]} r={BINDER_B_AT[1]} label="N" />}
      {funnel !== "off" && <MergePoint c={FUNNEL_AT[0]} r={FUNNEL_AT[1]} state={funnel} />}
    </Dim>
  );
}

/* ── Desk ─────────────────────────────────────────────────────────────────────────────────── */

export interface CardSpec {
  /** The order_id (its slot is `slotOfKey(k)`). */
  k: number;
  value: string;
  seq?: number;
  state?: CardState;
}

export interface CardsOfOptions {
  show?: "status" | "price";
  /** Keys whose card just changed (blue ring). */
  changed?: Iterable<number>;
  /** Keys that were just inserted (dashed). */
  fresh?: Iterable<number>;
  /** The previous table: a hard-deleted key (in `before`, not in `table`) is drawn as a ghosted card. */
  before?: readonly OrderRow[];
}

/** Card specs of a table (soft-deleted rows show as deleted cards). */
export function cardsOf(table: readonly OrderRow[], { show = "status", changed = [], fresh = [], before = [] }: CardsOfOptions = {}): CardSpec[] {
  const ch = new Set(changed);
  const fr = new Set(fresh);
  const text = (r: OrderRow) => (show === "price" ? r.price.toFixed(2) : r.status);
  const live = new Set(table.map((r) => r.order_id));
  return [
    ...table.map((r): CardSpec => ({ k: r.order_id, value: text(r), seq: r.last_seq, state: r.is_deleted ? "deleted" : fr.has(r.order_id) ? "new" : ch.has(r.order_id) ? "changed" : "live" })),
    ...before.filter((r) => !live.has(r.order_id)).map((r): CardSpec => ({ k: r.order_id, value: text(r), seq: r.last_seq, state: "deleted" })),
  ];
}

export interface DeskBaseProps {
  belt?: BeltState;
  desk?: "reconciliation" | "auto";
  state?: DeskState | AutoDeskState;
  inTray?: number;
  outTray?: number;
  cards?: readonly CardSpec[];
  slots?: boolean;
  dim?: boolean;
}

export function DeskBase({ belt = "running", desk = "reconciliation", state = "idle", inTray = 0, outTray = 0, cards = [], slots = true, dim = false }: DeskBaseProps) {
  return (
    <Dim on={dim}>
      <ZoneFloor zone="desk" />
      <ConveyorBelt c0={ZONES.desk.c0} c1={21.8} state={belt} beacon={false} />
      <ConveyorBelt c0={OUT_BELT.c0} c1={ZONES.desk.c1} state={belt} beacon={false} />
      {desk === "auto" ? (
        <AutoChangeDesk state={state as AutoDeskState} inTray={inTray} outTray={outTray} />
      ) : (
        <ReconciliationDesk state={state as DeskState} inTray={inTray} outTray={outTray} />
      )}
      {slots &&
        Array.from({ length: 12 }, (_, i) => {
          const [c, r] = cardSlot(i);
          return <Floor key={i} f={{ c0: c - 0.75, c1: c + 0.75, r0: r - 0.5, r1: r + 0.5, h: 0 }} stroke="var(--scene-lane)" strokeWidth={0.75} opacity={0.7} />;
        })}
      {cards.map((card) => {
        const [c, r] = cardSlot(slotOfKey(card.k));
        return <InventoryCard key={card.k} c={c} r={r} k={card.k} value={card.value} seq={card.seq} state={card.state} />;
      })}
    </Dim>
  );
}

/* ── Target ───────────────────────────────────────────────────────────────────────────────── */

export interface FileSpec {
  /** The crate slot (0 to 7; 4 per row). */
  i: number;
  state?: "live" | "ghost" | "new" | "touched";
}

export function TargetBase({ belt = "running", files = [], pages = [], name = "contoso.silver.orders", dim = false }: { belt?: BeltState; files?: readonly FileSpec[]; pages?: readonly number[]; name?: string; dim?: boolean }) {
  const f = TARGET_F;
  return (
    <Dim on={dim}>
      <ZoneFloor zone="target" />
      <ConveyorBelt c0={ZONES.target.c0} c1={f.c0} state={belt} beacon />
      <Hovered i={info("table-bay", `SILVER TABLE · ${name}`, "Delta table (the MERGE target)", "Its rows are the inventory cards; each MERGE rewrites only the files that hold a matched row")}>
        <g>
          <Box f={f} mat="silver" sheen />
          {files.map(({ i, state = "live" }) => {
            const [c, r] = fileAt(i);
            return (
              <Lift key={i} h={f.h}>
                <Crate c={c} r={r} layer="silver" size={FILE_SIZE} state={state === "ghost" ? "ghost" : state === "new" ? "dashed" : "live"} slip flag={state === "touched"} />
              </Lift>
            );
          })}
        </g>
      </Hovered>
      <Hovered i={info("ledger", "LEDGER", "Delta log (_delta_log)", "One numbered page per commit: a MERGE is one atomic commit")}>
        <LedgerBinder f={LEDGER_F} />
      </Hovered>
      {pages.slice(-8).map((v, i) => {
        const [c, r] = pageAt(i);
        return <Page key={v} c={c} r={r} h={0} n={v} state="sealed" fontSize={6.5} />;
      })}
    </Dim>
  );
}

/* ── History ──────────────────────────────────────────────────────────────────────────────── */

export interface HistoryCardSpec {
  address: string;
  from: string;
  to?: string | null;
  state?: "current" | "retired";
  asOf?: boolean;
  cols?: "valid" | "auto";
}

export function HistoryBase({ cards = [], retired = 0, marker, dim = false }: { cards?: readonly HistoryCardSpec[]; retired?: number; marker?: string; dim?: boolean }) {
  const { px } = useMark();
  return (
    <Dim on={dim}>
      <ZoneFloor zone="history" />
      <HistoryDrawer retired={retired} />
      <WorldLine points={[[TIMELINE.c0, TIMELINE.r, 0.02], [TIMELINE.c1, TIMELINE.r, 0.02]]} stroke="var(--scene-lane)" width={1.5} />
      {[["2024-06-01", "2024"], ["2025-01-01", "2025"], ["2026-01-01", "2026"]].map(([d, y]) => (
        <g key={d}>
          <WorldLine points={[[timelineC(d), TIMELINE.r - 0.25, 0.02], [timelineC(d), TIMELINE.r + 0.25, 0.02]]} stroke="var(--scene-lane)" width={1.5} />
          <FloorText x={W(timelineC(d), TIMELINE.r + 0.7, 0)[0]} y={W(timelineC(d), TIMELINE.r + 0.7, 0)[1]} size={px(6)} weight={600}>
            {y}
          </FloorText>
        </g>
      ))}
      {marker && <WorldLine points={[[timelineC(marker), TIMELINE.r - 0.7, 0.02], [timelineC(marker), TIMELINE.r + 0.7, 0.02]]} stroke="var(--info-fill)" width={2.25} />}
      {cards.map((card, i) => {
        const [c, r] = histSlot(i);
        return <HistoryCard key={`${card.address}${card.from}`} c={c} r={r} address={card.address} from={card.from} to={card.to} state={card.state} asOf={card.asOf} cols={card.cols} />;
      })}
    </Dim>
  );
}

/* ── Bulletin ─────────────────────────────────────────────────────────────────────────────── */

export function BulletinBase({ strips = [], posting = false, gold, dim = false }: { strips?: readonly StripSpec[]; posting?: boolean; gold?: { state?: "idle" | "reading"; crates?: number }; dim?: boolean }) {
  const f = GOLD_F;
  const n = Math.max(0, Math.min(4, Math.round(gold?.crates ?? 2)));
  return (
    <Dim on={dim}>
      <ZoneFloor zone="bulletin" />
      <BulletinBoard state={posting ? "posting" : "idle"} strips={strips} />
      {gold && (
        <Hovered i={info("table-bay", "GOLD AGGREGATOR · contoso.gold.revenue", "Downstream Delta table (reads the change feed)", gold.state === "reading" ? "Reading only the change strips since its last version" : "Keeps revenue up to date from what changed, not from a re-read of silver")}>
          <g>
            <Box f={f} mat="gold" sheen />
            {Array.from({ length: n }, (_, i) => (
              <Lift key={i} h={f.h}>
                <Crate c={f.c0 + 0.6 + (i % 2) * 1.7} r={f.r0 + 0.5 + Math.floor(i / 2) * 1.9} layer="gold" size={1.2} slip />
              </Lift>
            ))}
          </g>
        </Hovered>
      )}
    </Dim>
  );
}

/* ── The whole lot ────────────────────────────────────────────────────────────────────────── */

export type DeskZone = "source" | "belt" | "desk" | "target" | "history" | "bulletin";
export const DESK_FLOW: readonly DeskZone[] = ["source", "belt", "desk", "target"];

export interface HallBaseProps {
  zones?: readonly DeskZone[];
  belt?: BeltState;
  source?: Omit<Parameters<typeof SourceBase>[0], "belt" | "dim">;
  beltZone?: Omit<BeltBaseProps, "belt" | "dim">;
  desk?: Omit<DeskBaseProps, "belt" | "dim">;
  target?: Omit<Parameters<typeof TargetBase>[0], "belt" | "dim">;
  history?: Omit<Parameters<typeof HistoryBase>[0], "dim">;
  bulletin?: Omit<Parameters<typeof BulletinBase>[0], "dim">;
  dim?: boolean;
}

/** The lot or any subset of its zones (default: source, belt, desk, target); `belt` is passed to every zone that draws one. */
export function HallBase({ zones = DESK_FLOW, belt = "running", source, beltZone, desk, target, history, bulletin, dim = false }: HallBaseProps) {
  const has = (z: DeskZone) => zones.includes(z);
  return (
    <Dim on={dim}>
      {has("source") && <SourceBase belt={belt} {...source} />}
      {has("belt") && <BeltBase belt={belt} {...beltZone} />}
      {has("desk") && <DeskBase belt={belt} {...desk} />}
      {has("target") && <TargetBase belt={belt} {...target} />}
      {has("history") && <HistoryBase {...history} />}
      {has("bulletin") && <BulletinBase {...bulletin} />}
    </Dim>
  );
}
