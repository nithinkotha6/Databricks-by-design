"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project } from "@/sim/iso";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import {
  AutoChangeDesk,
  BINDER_A_AT,
  BINDER_B_AT,
  cardSlot,
  DESK_F,
  DIFF_F,
  DiffMachine,
  HISTORY_F,
  histSlot,
  HistoryCard,
  InventoryCard,
  keyOf,
  ReconciliationDesk,
  slotOfKey,
  SnapshotBinder,
  TARGET_N1,
  viewOf,
} from "../change-desk";
import type { Footprint } from "@/sim/iso";
import { PANELS, REAL_NAMES } from "./panels";
import { useAuto } from "./store";

/* Step 8 · Recap — the desk at rest, with a history drawer, the diff machine and a hand-written MERGE desk for custom logic: drop each term on the part it names. */

const T = { recap: 1000, end: 1800 } as const;
const ST = viewOf({ c0: 10, c1: 30, r0: 2, r1: 30, h: 0 }, 130);
const MERGE_F: Footprint = { c0: 12.4, c1: 16.2, r0: 11.6, r1: 14.8, h: 0.85 };
const K4 = keyOf(4);
const K9 = keyOf(9);
const SETTLED: Record<number, string> = { [keyOf(2)]: "packed", [keyOf(3)]: "shipped", [K4]: "shipped" };

const CHIPS: RecapChipRule[] = [
  { id: "keys", label: "KEYS", objectId: "record", keepLabel: true, accepts: ["card"], hint: "KEYS names the column that identifies a card: slips with the same order_id belong to the same inventory card." },
  { id: "sequence", label: "SEQUENCE BY", objectId: "auto-change-desk", keepLabel: true, accepts: ["desk"], hint: "SEQUENCE BY is the sequencer arm: it gives the desk the true order of the changes, whatever order the slips arrived in." },
  { id: "delete", label: "APPLY AS DELETE WHEN", objectId: "record", keepLabel: true, accepts: ["gone"], hint: "APPLY AS DELETE WHEN says which records remove a card: the ghosted card is the one a delete record removed." },
  { id: "scd2", label: "STORED AS SCD TYPE 2", objectId: "history-drawer", keepLabel: true, accepts: ["drawer"], hint: "STORED AS SCD TYPE 2 keeps every version as a history card stamped with __START_AT and __END_AT: the history drawer." },
  { id: "snapshot", label: "FROM SNAPSHOT", objectId: "diff-machine", keepLabel: true, accepts: ["diff"], hint: "AUTO CDC FROM SNAPSHOT compares two snapshots and derives the slips itself: the diff machine." },
  { id: "merge", label: "Hand-written MERGE", objectId: "reconciliation-desk", keepLabel: true, accepts: ["merge"], hint: "A hand-written MERGE is still the right desk for your own rules, or for a target outside a pipeline." },
];

const [C4, R4] = cardSlot(slotOfKey(K4));
const [C9, R9] = cardSlot(slotOfKey(K9));
const at = (c: number, r: number, h: number) => project(ST, c, r, h);
const circle = (c: number, r: number, h: number) => ({ kind: "circle" as const, c: at(c, r, h), r: 26 });
const TARGETS: DropTarget[] = [
  { id: "card", label: "Inventory card #4", shape: circle(C4, R4, 0.5) },
  { id: "desk", label: "The auto-change desk", shape: { kind: "rect", rect: silhouette(ST, { ...DESK_F, h: 2.0 }) } },
  { id: "gone", label: "The removed card #9", shape: circle(C9, R9, 0.5) },
  { id: "drawer", label: "The history drawer", shape: { kind: "rect", rect: silhouette(ST, { ...HISTORY_F, h: 1.0 }) } },
  { id: "diff", label: "The diff machine", shape: { kind: "rect", rect: silhouette(ST, { ...DIFF_F, h: 1.15 }) } },
  { id: "merge", label: "The hand-written MERGE desk", shape: { kind: "rect", rect: silhouette(ST, { ...MERGE_F, h: 1.0 }) } },
];

const NAMED: Record<string, PlateItem> = {
  keys: { id: "keys", at: [C4, R4, 1.3], dx: 28, dy: -10, ring: "var(--success-text)", factory: ["KEYS"], technical: ["KEYS (order_id)", "which card a slip belongs to"] },
  sequence: { id: "sequence", at: [23.7, 7.6, 2.0], dx: -40, dy: -76, ring: "var(--success-text)", factory: ["SEQUENCE BY"], technical: ["SEQUENCE BY seq", "the arm orders the slips"] },
  delete: { id: "delete", at: [C9, R9, 1.3], dx: -230, dy: 40, ring: "var(--success-text)", factory: ["APPLY AS DELETE WHEN"], technical: ["APPLY AS DELETE WHEN op = 'D'", "removes the card"] },
  scd2: { id: "scd2", at: [(HISTORY_F.c0 + HISTORY_F.c1) / 2, HISTORY_F.r1, 1.4], dx: 70, dy: -24, ring: "var(--success-text)", factory: ["STORED AS SCD TYPE 2"], technical: ["STORED AS SCD TYPE 2", "__START_AT, __END_AT"] },
  snapshot: { id: "snapshot", at: [(DIFF_F.c0 + DIFF_F.c1) / 2, DIFF_F.r1, 1.3], dx: 40, dy: -60, ring: "var(--success-text)", factory: ["FROM SNAPSHOT"], technical: ["AUTO CDC … FROM SNAPSHOT", "changes derived by comparing"] },
  merge: { id: "merge", at: [(MERGE_F.c0 + MERGE_F.c1) / 2, MERGE_F.r1, 1.0], dx: -100, dy: 56, ring: "var(--success-text)", factory: ["HAND-WRITTEN MERGE", "FOR CUSTOM LOGIC"], technical: ["MERGE INTO …", "custom rules, or a target outside a pipeline"] },
};

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useAuto.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: s.set, release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useAuto((s) => s.placed);
  const picked = useAuto((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const items: PlateItem[] = placed.map((id) => NAMED[id]);
  return (
    <>
      <World>
        <DiffMachine />
        <SnapshotBinder c={BINDER_A_AT[0]} r={BINDER_A_AT[1]} label="N-1" />
        <SnapshotBinder c={BINDER_B_AT[0]} r={BINDER_B_AT[1]} label="N" />
        <ReconciliationDesk f={MERGE_F} label="MERGE" />
        <AutoChangeDesk />
        {TARGET_N1.map((row) => {
          const [c, r] = cardSlot(slotOfKey(row.order_id));
          return <InventoryCard key={row.order_id} c={c} r={r} k={row.order_id} value={SETTLED[row.order_id] ?? row.status} seq={SETTLED[row.order_id] ? row.last_seq + 2 : row.last_seq} state={row.order_id === K9 ? "deleted" : "live"} />;
        })}
        <HistoryCard c={histSlot(0)[0]} r={histSlot(0)[1]} address="#04 pending" from="0" to="5" state="retired" cols="auto" />
        <HistoryCard c={histSlot(1)[0]} r={histSlot(1)[1]} address="#04 packed" from="5" to="7" state="retired" cols="auto" />
        <HistoryCard c={histSlot(2)[0]} r={histSlot(2)[1]} address="#04 shipped" from="7" state="current" cols="auto" />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useAuto.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useAuto((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useAuto.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, c.accepts[0]), 500 + i * 600));
  return (
    <>
      <MiniOverlay label="Recap" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useAuto((s) => s.placed);
  const picked = useAuto((s) => s.picked);
  const hint = useAuto((s) => s.hint);
  const { waiting } = useGate("recap");
  const settled = usePassed([T.recap]) > 0;
  const facts: Fact[] = [
    { id: "declare", label: "You declare", value: "4 things", sub: "the keys, the order, the delete rule, the history shape" },
    { id: "hand", label: "Dedupe and sequence guard you write", value: 0, sub: "the desk does them", better: "lower" },
    { id: "keep", label: "Keep a MERGE for", value: "custom logic", sub: "or a target outside a pipeline" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting && settled },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0]}
      action={
        <RecapCheckCard
          instruction={recapOf(PANELS[8])}
          chips={CHIPS}
          placed={placed}
          pickedUp={picked}
          onPickUp={(id) => useAuto.getState().set({ picked: id, hint: null })}
          hint={hint ?? undefined}
        />
      }
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Recap",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "settle", label: "Settle", at: 0 },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["auto-change-desk", "history-drawer", "diff-machine", "reconciliation-desk", "record"]), context: [] },
  realNames: REAL_NAMES[8],
};
