"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Footprint, type Point } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { cardsOf, cardSlot, DeskBase, DESK_F, keyOf, mergeBatch, MergePoint, slipById, slotOfKey } from "../change-desk";
import { TABLE0 } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { FUNNEL_AT, VIEW } from "./run";
import { useMerge } from "./store";

/* Step 10 · Recap — dedupe, order, then merge: each term goes on the object it names (funnel, card with its last sequence, desk, flagged card). */

const ST = VIEW;
const T = { recap: 1200, end: 2000 } as const;
/** The table with order #9 soft-deleted: a flagged card stays in place. */
const TABLE = mergeBatch(TABLE0, [slipById("s6")], { guard: true, deletes: "soft" }).table;

const CHIPS: RecapChipRule[] = [
  { id: "dedupe", label: "Dedupe", objectId: "merge-point", keepLabel: true, accepts: ["funnel"], hint: "Deduplicating keeps one slip per key before the MERGE: that is the funnel." },
  { id: "order", label: "Sequence guard", objectId: "record", keepLabel: true, accepts: ["card"], hint: "The guard compares a slip with the last sequence stored on the card: look at the cards." },
  { id: "merge", label: "MERGE", objectId: "reconciliation-desk", keepLabel: true, accepts: ["desk"], hint: "The MERGE itself runs at the desk, in one commit." },
  { id: "soft", label: "Soft-delete flag", objectId: "record", keepLabel: true, accepts: ["flagged"], hint: "A soft delete keeps the card and marks it: find the card that is struck through." },
];

const pt = (c: number, r: number, h = 0): Point => project(ST, c, r, h);
const around = (c: number, r: number, w = 34, up = 38, down = 6): [number, number, number, number] => {
  const [x, y] = pt(c, r, 0.5);
  return [x - w, y - up, x + w, y + down];
};
const topFace = (f: Footprint): Point[] => [project(ST, f.c0, f.r0, f.h), project(ST, f.c1, f.r0, f.h), project(ST, f.c1, f.r1, f.h), project(ST, f.c0, f.r1, f.h)];
const card = (n: number) => cardSlot(slotOfKey(keyOf(n)));
const TARGETS: DropTarget[] = [
  { id: "funnel", label: "The dedup funnel", shape: { kind: "rect", rect: around(FUNNEL_AT[0], FUNNEL_AT[1], 30, 46, 8) } },
  { id: "desk", label: "The reconciliation desk", shape: { kind: "poly", points: topFace(DESK_F) } },
  { id: "card", label: "Inventory card #4", shape: { kind: "rect", rect: around(card(4)[0], card(4)[1]) } },
  { id: "flagged", label: "Inventory card #9", shape: { kind: "rect", rect: around(card(9)[0], card(9)[1]) } },
];

const NAMED: Record<string, PlateItem> = {
  dedupe: { id: "dedupe", at: [FUNNEL_AT[0], FUNNEL_AT[1], 1.7], dx: -20, dy: -70, ring: "var(--success-text)", factory: ["DEDUPE"], technical: ["row_number() ... rn = 1", "one slip per key"] },
  order: { id: "order", at: [...card(4), 1.0], dx: 30, dy: -64, ring: "var(--success-text)", factory: ["ORDER: SEQUENCE GUARD"], technical: ["s.seq > t.last_seq", "last_seq stored on the row"] },
  merge: { id: "merge", at: [(DESK_F.c0 + DESK_F.c1) / 2, 8, DESK_F.h + 1.1], dx: -30, dy: -96, ring: "var(--success-text)", factory: ["MERGE: ONE COMMIT"], technical: ["MERGE INTO", "one atomic Delta commit"] },
  soft: { id: "soft", at: [...card(9), 1.0], dx: 30, dy: 56, ring: "var(--success-text)", factory: ["SOFT DELETE"], technical: ["is_deleted = true", "the row stays"] },
};

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const s = useMerge.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release });
  };
  return { drop, release };
}

function Scene() {
  const placed = useMerge((s) => s.placed);
  const picked = useMerge((s) => s.picked);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const { drop } = useRecap();
  const items: PlateItem[] = placed.map((id) => NAMED[id]);
  return (
    <>
      <World>
        <MergePoint c={FUNNEL_AT[0]} r={FUNNEL_AT[1]} />
        <DeskBase belt="running" cards={cardsOf(TABLE).map((c) => (c.state === "deleted" ? { ...c, value: "is_deleted" } : c))} />
        <CheckRing f={{ c0: 11, c1: 30, r0: 5, r1: 16.5, h: 0 }} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useMerge.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const placed = useMerge((s) => s.placed);
  const showMe = () => {
    CHIPS.filter((c) => !useMerge.getState().placed.includes(c.id)).forEach((c, i) =>
      schedule(() => placeChip({ chips: CHIPS, chipId: c.id, targetId: c.accepts[0], placed: useMerge.getState().placed, patch: useMerge.getState().set, release: () => player.release("recap") }), 600 + i * 600),
    );
  };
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
  const placed = useMerge((s) => s.placed);
  const picked = useMerge((s) => s.picked);
  const hint = useMerge((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "dedupe", label: "Step 1", value: "Dedupe", sub: "one slip per key" },
    { id: "order", label: "Step 2", value: "Order", sub: "a sequence guard" },
    { id: "merge", label: "Step 3", value: "Merge", sub: "one atomic commit" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={10}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[10])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useMerge.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step10: StepDef = {
  station: ST,
  zone: "Desk",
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
  legend: { focal: legendFromDictionary(["merge-point", "reconciliation-desk", "record", "change-slip"]), context: [] },
  realNames: REAL_NAMES[10],
};
