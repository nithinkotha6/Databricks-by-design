"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, useLog, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { BAY_H, bay, BlueprintRoll, PAD_SCALE, Pallet, ReferenceSheet, slotTop, SortingHub, ZONES } from "../spark-floor";
import { AqePanel } from "./cards";
import { BROADCAST, COALESCE, fmtB, fmtShort, SKEW } from "./data";
import { Gauge, Manager, sizeOfBytes, TinyFiles, FILES_RECAP } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { SKEW_ON } from "./run";
import { useAqe } from "./store";
import { around, bayCenter, gaugeAt, ROLL_AT, ST_RECAP as ST } from "./world";

/* Step 8 · Recap — Estimates make the plan; measurements correct it: drop each idea on the part of the floor it names. */

const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "gauge", label: "The gauge: real sizes", objectId: "stage-gauge", keepLabel: true, accepts: ["gauge"], hint: "AQE pauses at a shuffle boundary and reads the real size of every partition: that is the stage gauge." },
  { id: "coalesce", label: `Coalesce: ${COALESCE.planned} → ${COALESCE.tasks}`, objectId: "pallet", keepLabel: true, accepts: ["merged"], hint: "Coalescing merges many tiny partitions into one read: the single merged pallet." },
  { id: "broadcast", label: "Switch to broadcast", objectId: "reference-sheet", keepLabel: true, accepts: ["sheet"], hint: "A small side that measures small is copied to every workstation: the reference sheet." },
  { id: "skew", label: `Skew split: ${SKEW.pieces.length} slices`, objectId: "pallet", keepLabel: true, accepts: ["slices"], hint: "A skewed partition is split into slices that run side by side: the four pallets on one bench." },
  { id: "final", label: "isFinalPlan=true", objectId: "blueprint-roll", keepLabel: true, accepts: ["plan"], hint: "The plan as it finally ran is the final plan: the blueprint on the booth's roof." },
  { id: "layout", label: "Not fixed: tiny files", objectId: "crate", keepLabel: true, accepts: ["crates"], hint: "AQE cannot fix how the files are laid out: that is the crates." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { gauge: "gauge", coalesce: "merged", broadcast: "sheet", skew: "slices", final: "plan", layout: "crates" };

const top = (f: { c0: number; c1: number; r0: number; r1: number }, h: number) => ({ ...f, h });
const [GC, GR] = gaugeAt(0, 1);
const [MC, MR, MH] = slotTop(0, 0);
const TARGETS: DropTarget[] = [
  { id: "gauge", label: "The stage gauge", shape: { kind: "rect", rect: silhouette(ST, around(GC, GR, 0.45, 0.9)) } },
  { id: "merged", label: "The merged pallet on workstation 1", shape: { kind: "rect", rect: silhouette(ST, around(MC, MR, 0.4, MH + 0.4)) } },
  { id: "sheet", label: "The reference sheet on workstation 2", shape: { kind: "rect", rect: silhouette(ST, top(bay(1), BAY_H + 0.15)) } },
  { id: "slices", label: "The four slices on workstation 3", shape: { kind: "rect", rect: silhouette(ST, top(bay(2), BAY_H + 0.15)) } },
  { id: "plan", label: "The blueprint on the booth", shape: { kind: "rect", rect: silhouette(ST, around(ROLL_AT[0], ROLL_AT[1], 0.8, ROLL_AT[2] + 0.2)) } },
  { id: "crates", label: "The tiny files", shape: { kind: "rect", rect: silhouette(ST, FILES_RECAP) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  const [bc1, br1] = bayCenter(1);
  const [bc2, br2] = bayCenter(2);
  switch (id) {
    case "gauge":
      return { id, at: [GC, GR, 0.8], dx: -60, dy: -90, ring, factory: ["THE STAGE GAUGE", "REAL SIZES"], technical: ["map-output statistics", `${fmtB(COALESCE.total)} measured`] };
    case "coalesce":
      return { id, at: [MC, MR, MH + 0.3], dx: 40, dy: -20, ring, factory: ["COALESCED", `${COALESCE.planned} → ${COALESCE.tasks}`], technical: ["AQEShuffleRead coalesced", "CoalescedPartitionSpec"] };
    case "broadcast":
      return { id, at: [bc1, br1, BAY_H + 0.3], dx: -190, dy: 40, ring, factory: ["SWITCHED TO", "BROADCAST"], technical: ["BroadcastHashJoin", `${fmtB(BROADCAST.customers.total)} ≤ ${fmtShort(BROADCAST.runThreshold)}`] };
    case "skew":
      return { id, at: [bc2, br2, BAY_H + 0.3], dx: 50, dy: 40, ring, factory: ["SKEW SPLIT", `${SKEW.pieces.length} SLICES`], technical: ["SortMergeJoin(skew=true)", `${fmtB(SKEW.hotBytes)} → ${fmtB(SKEW.largestAfter)}`] };
    case "final":
      return { id, at: ROLL_AT, dx: 40, dy: -10, ring, factory: ["THE FINAL PLAN"], technical: ["AdaptiveSparkPlan", "isFinalPlan=true"] };
    default:
      return { id, at: [10.4, 14.2, 0.4], dx: -50, dy: -50, ring, factory: ["NOT FIXED BY AQE", "THE FILE LAYOUT"], technical: ["many small files", "OPTIMIZE"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useAqe.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useAqe((s) => s.placed);
  const picked = useAqe((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const items: PlateItem[] = placed.map(named);
  const [sc, sr, sh] = slotTop(1, 2);
  return (
    <>
      <World>
        <SortingHub />
        <BlueprintRoll c={ROLL_AT[0]} r={ROLL_AT[1]} h={ROLL_AT[2]} state="released" hover={{ factory: "THE PLAN", real: "AdaptiveSparkPlan isFinalPlan=true" }} />
        <Manager />
        <Gauge k={0} n={1} readAt={0} sizes={COALESCE.sizes} />
        <Pallet c={MC} r={MR} h={MH} size="small" state="done" tab={0} scale={PAD_SCALE} hover={{ factory: "MERGED PALLET", real: `${COALESCE.planned} partitions read as ${COALESCE.tasks} task` }} />
        <ReferenceSheet c={bayCenter(1)[0]} r={bayCenter(1)[1]} h={BAY_H + 0.1} scale={0.9} />
        <Pallet c={sc} r={sr} h={sh} size="large" state="done" tab={1} scale={PAD_SCALE} />
        {SKEW_ON.filter((t) => t.hot).map((t, k) => {
          const [c, r, h] = slotTop(2, k);
          return <Pallet key={k} c={c} r={r} h={h} size={sizeOfBytes(t.bytes)} state="done" tab={SKEW.hot} scale={PAD_SCALE} />;
        })}
        <TinyFiles at={FILES_RECAP} />
        <CheckRing f={ZONES.bays} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useAqe.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useAqe((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () =>
    CHIPS.filter((c) => !useAqe.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useAqe((s) => s.placed);
  const picked = useAqe((s) => s.picked);
  const hint = useAqe((s) => s.hint);
  const { waiting } = useGate("recap");
  const log = useLog(PANELS[8], "m8", [0, T.end]);
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "coalesce", label: "Shuffle partitions → tasks", value: `${COALESCE.planned} → ${COALESCE.tasks}`, sub: "real run, coalesced" },
    { id: "broadcast", label: "Filtered side vs threshold", value: `${fmtB(BROADCAST.customers.total)} ≤ ${fmtShort(BROADCAST.runThreshold)}`, sub: "so the join switched to broadcast" },
    { id: "skew", label: "Largest task", value: `${fmtB(SKEW.hotBytes)} → ${fmtB(SKEW.largestAfter)}`, sub: `hot partition split ${SKEW.pieces.length} ways` },
  ];
  return (
    <AqePanel
      n={8}
      facts={facts}
      log={log}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useAqe.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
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
  legend: { focal: legendFromDictionary(["stage-gauge", "pallet", "reference-sheet", "blueprint-roll", "crate", "check-ring"]), context: [] },
  realNames: REAL_NAMES[8],
};
