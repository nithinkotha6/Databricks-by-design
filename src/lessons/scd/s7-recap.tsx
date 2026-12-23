"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Footprint, type Point } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropShape, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { cardSlot, DESK_F, HISTORY_F, TIMELINE, timelineC } from "../change-desk";
import { AFTER_TWO, cityOf, fabOf, FAB, OVERLAP_DATE, ST, under, verSlot } from "./model";
import { DeskCard, Others, VersionCard } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useScd } from "./store";

/* Step 7 · Recap: Type 1 for corrections, Type 2 for history. Drop each idea on the part of the scene it describes. */

const T = { open: 0, recap: 1200, end: 1800 } as const;
const ROWS = fabOf(AFTER_TWO(true));

const CHIPS: RecapChipRule[] = [
  { id: "typo", label: "Fix a typo: overwrite", objectId: "record", accepts: ["card"], keepLabel: true, hint: "A correction replaces the value in place: that is the inventory card on the desk (Type 1)." },
  { id: "keep", label: "Keep the old address", objectId: "history-drawer", accepts: ["drawer"], keepLabel: true, hint: "Old versions are kept where history lives: the history drawer (Type 2)." },
  { id: "stamp", label: "End date, is_current = false", objectId: "history-card", accepts: ["retired"], keepLabel: true, hint: "The end date is stamped on a retired card: a version that stopped being true." },
  { id: "asof", label: "An as-of question", objectId: "history-card", accepts: ["timeline"], keepLabel: true, hint: "A question about a date is answered along the timeline: the row whose range covers the date." },
  { id: "merge", label: "Expire and insert in one pass", objectId: "reconciliation-desk", accepts: ["desk"], keepLabel: true, hint: "One MERGE does both, and it runs at the reconciliation desk." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { typo: "card", keep: "drawer", stamp: "retired", asof: "timeline", merge: "desk" };

const top = (f: Footprint): Point[] => [project(ST, f.c0, f.r0, f.h), project(ST, f.c1, f.r0, f.h), project(ST, f.c1, f.r1, f.h), project(ST, f.c0, f.r1, f.h)];
const spot = (c: number, r: number, h: number, rad: number): DropShape => ({ kind: "circle", c: project(ST, c, r, h), r: rad });
const [CARD_C, CARD_R] = cardSlot(0);
const [RET_C, RET_R] = verSlot(1);
const STRIP: Footprint = { c0: TIMELINE.c0, c1: TIMELINE.c1, r0: TIMELINE.r + 0.2, r1: TIMELINE.r + 0.9, h: 0.05 };
const TARGETS: DropTarget[] = [
  { id: "desk", label: "The reconciliation desk", shape: { kind: "poly", points: top(DESK_F) } },
  { id: "card", label: "The inventory card on the desk", shape: spot(CARD_C, CARD_R, 0.55, 30) },
  { id: "drawer", label: "The history drawer", shape: { kind: "poly", points: top(HISTORY_F) } },
  { id: "timeline", label: "The date timeline", shape: { kind: "poly", points: top(STRIP) } },
  { id: "retired", label: "A retired history card", shape: spot(RET_C, RET_R, 0.55, 34) },
];

const NAMED: Record<string, PlateItem> = {
  typo: { id: "typo", at: [CARD_C, CARD_R, 0.7], dx: -190, dy: -30, ring: "var(--success-text)", factory: ["TYPE 1", "OVERWRITE IN PLACE"], technical: ["UPDATE in place", "no old row kept"] },
  keep: { id: "keep", at: [HISTORY_F.c1, (HISTORY_F.r0 + HISTORY_F.r1) / 2, 1.1], dx: 40, dy: -30, ring: "var(--success-text)", factory: ["TYPE 2", "OLD VERSIONS KEPT"], technical: ["one row per version", "table keeps its history"] },
  stamp: { id: "stamp", at: [RET_C, RET_R, 0.8], ...under(1), ring: "var(--success-text)", factory: ["ENDED 2026-04-10"], technical: [`valid_to = ${ROWS[1].valid_to}`, "is_current = false"] },
  asof: { id: "asof", at: [timelineC(OVERLAP_DATE), TIMELINE.r, 0.1], dx: 40, dy: -34, ring: "var(--success-text)", factory: ["AS-OF QUESTION"], technical: ["valid_from ≤ date < valid_to"] },
  merge: { id: "merge", at: [DESK_F.c0 + 1.9, DESK_F.r0 + 1.6, DESK_F.h + 0.8], dx: 40, dy: -40, ring: "var(--success-text)", factory: ["ONE MERGE", "EXPIRE AND INSERT"], technical: ["WHEN MATCHED + NOT MATCHED", "one commit"] },
};

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useScd.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useScd((s) => s.placed);
  const picked = useScd((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <Others except={[FAB]} />
        <DeskCard id={FAB} name="Fabrikam" value={cityOf(ROWS[3].address)} />
        {ROWS.map((row, i) => (
          <VersionCard key={row.valid_from} slot={i} row={row} />
        ))}
        <CheckRing f={DESK_F} show={done} />
      </World>
      <AnchoredPlates station={ST} items={placed.flatMap((id) => (NAMED[id] ? [NAMED[id]] : []))} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useScd.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useScd((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useScd.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useScd((s) => s.placed);
  const picked = useScd((s) => s.picked);
  const hint = useScd((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "t1", label: "Type 1 keeps", value: "1 row", sub: "per customer: today's address" },
    { id: "t2", label: "Type 2 keeps", value: `${ROWS.length} rows`, sub: "for Fabrikam: one per address" },
    { id: "merge", label: "MERGE statements needed", value: 1, sub: "for either type, per batch" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[7])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useScd.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step7: StepDef = {
  station: ST,
  zone: "Customers",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "open", label: "Open", at: T.open },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["record", "history-drawer", "history-card", "reconciliation-desk"]), context: [] },
  realNames: REAL_NAMES[7],
};
