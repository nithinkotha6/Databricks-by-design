"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import type { Footprint } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { BELT_H, BELT_R, BINDER_AT, cardsOf, ChangeSlip, DESK_F, DIFF_F, HallBase, SOURCE_F, TARGET_N1 } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BronzeTable } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useCdc } from "./store";
import { BRONZE_F, ST } from "./world";

/* Step 7 · Recap — drop each idea on the part of the lot it describes (a quiet lot: a snapshot binder at the source, the diff machine with its two binders, a slip on the belt, bronze, the desk). */

const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "src", label: "The source emits a numbered slip for each change", objectId: "source-depot", keepLabel: true, accepts: ["src"], hint: "The slips start at the source database." },
  { id: "binder", label: "A snapshot says what is there, not what changed", objectId: "snapshot-binder", keepLabel: true, accepts: ["binder"], hint: "A full snapshot is a binder of every row." },
  { id: "diff", label: "Diffing two snapshots derives the changes, at a higher cost", objectId: "diff-machine", keepLabel: true, accepts: ["diff"], hint: "Only the diff machine compares N with N-1." },
  { id: "slip", label: "A slip carries operation, key, sequence number and row image", objectId: "change-slip", keepLabel: true, accepts: ["slip"], hint: "The slip on the belt is one change record." },
  { id: "bronze", label: "Bronze keeps every slip, append-only", objectId: "table-bay", keepLabel: true, accepts: ["bronze"], hint: "The bronze table south of the belt only appends." },
  { id: "desk", label: "Silver applies the slips, in sequence order", objectId: "reconciliation-desk", keepLabel: true, accepts: ["desk"], hint: "The desk applies slips to the silver cards." },
];
const SHOW_ME: Record<string, string> = { src: "src", binder: "binder", diff: "diff", slip: "slip", bronze: "bronze", desk: "desk" };

const around = (c: number, r: number, dc: number, dr: number, h: number): Footprint => ({ c0: c - dc, c1: c + dc, r0: r - dr, r1: r + dr, h });
const SLIP_C = 8;
const TARGETS: DropTarget[] = [
  { id: "src", label: "The source database", shape: { kind: "rect", rect: silhouette(ST.wide, SOURCE_F) } },
  { id: "binder", label: "The snapshot binder at the source", shape: { kind: "rect", rect: silhouette(ST.wide, around(BINDER_AT[0], BINDER_AT[1], 0.6, 0.7, 0.5)) } },
  { id: "diff", label: "The diff machine", shape: { kind: "rect", rect: silhouette(ST.wide, DIFF_F) } },
  { id: "slip", label: "The change slip on the belt", shape: { kind: "rect", rect: silhouette(ST.wide, around(SLIP_C, BELT_R, 1.2, 1, 1.2)) } },
  { id: "bronze", label: "The bronze table", shape: { kind: "rect", rect: silhouette(ST.wide, BRONZE_F) } },
  { id: "desk", label: "The reconciliation desk", shape: { kind: "rect", rect: silhouette(ST.wide, DESK_F) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  switch (id) {
    case "src":
      return { id, at: [2.2, 6, 1.7], dx: -20, dy: -70, ring, factory: ["THE SOURCE", "ONE SLIP PER CHANGE"], technical: ["SQL Server source", "change records"] };
    case "binder":
      return { id, at: [BINDER_AT[0], BINDER_AT[1], 0.6], dx: -250, dy: -20, ring, factory: ["FULL SNAPSHOT", "WHAT IS THERE, NOT WHAT CHANGED"], technical: ["Full snapshot", "every row, deletes implicit"] };
    case "diff":
      return { id, at: [(DIFF_F.c0 + DIFF_F.c1) / 2, (DIFF_F.r0 + DIFF_F.r1) / 2, 1.5], dx: 20, dy: -60, ring, factory: ["DIFF MACHINE", "NET CHANGE, HIGHER COST"], technical: ["Snapshot diff", "reads both snapshots"] };
    case "slip":
      return { id, at: [SLIP_C, BELT_R, 0.5], dx: -30, dy: 55, ring, factory: ["CHANGE SLIP", "OPERATION · KEY · SEQUENCE · IMAGE"], technical: ["Change record", "operation, key, sequence, row image"] };
    case "bronze":
      return { id, at: [(BRONZE_F.c0 + BRONZE_F.c1) / 2, BRONZE_F.r1, 0.9], dx: -250, dy: 40, ring, factory: ["BRONZE", "EVERY SLIP KEPT, APPEND-ONLY"], technical: ["contoso.bronze.orders", "append-only Delta table"] };
    default:
      return { id, at: [23.7, 8, 1.2], dx: -30, dy: -78, ring, factory: ["SILVER APPLIES", "IN SEQUENCE ORDER"], technical: ["contoso.silver.orders", "applied from bronze"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useCdc.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

const RING: Footprint = { c0: -1, c1: 27, r0: 2, r1: 16, h: 0 };

function Scene() {
  const placed = useCdc((s) => s.placed);
  const picked = useCdc((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <HallBase source={{ binder: true }} beltZone={{ diff: "idle", binders: ["a", "b"] }} desk={{ cards: cardsOf(TARGET_N1) }} />
        <BronzeTable files={[0, 1, 2, 3].map((i) => ({ i }))} />
        <ChangeSlip c={SLIP_C} r={BELT_R} h={BELT_H} op="U" k={1000000003} seq={4} />
        <CheckRing f={RING} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST.wide} items={placed.map(named)} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useCdc.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useCdc((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useCdc.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useCdc((s) => s.placed);
  const picked = useCdc((s) => s.picked);
  const hint = useCdc((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "snap", label: "A snapshot says", value: "What is there", sub: "deletes are only missing rows" },
    { id: "slip", label: "A change record says", value: "What changed", sub: "operation, key, sequence number, row image" },
    { id: "layers", label: "Bronze · silver", value: "Keeps · applies", sub: "the slips, then the cards" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[7])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useCdc.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step7: StepDef = {
  station: ST.wide,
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
  legend: { focal: legendFromDictionary(["source-depot", "snapshot-binder", "diff-machine", "change-slip", "table-bay", "reconciliation-desk"]), context: [] },
  realNames: REAL_NAMES[7],
};
