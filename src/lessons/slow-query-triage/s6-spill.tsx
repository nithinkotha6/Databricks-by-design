"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { applyLever, BENCH, BENCH_F, fmtBytes, padAt, SLOW_PROFILES, SPILL_AT } from "../repair-bay";
import { BranchTree } from "./branch";
import { SPILL_TL, SpillScene } from "./areas";
import { ProfileCard } from "./cards";
import { spillEvidence, spillView } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useTriage, type Heap6, type Parts6 } from "./store";
import { ST } from "./world";

/* Step 6 · Mechanism — Spill: too little memory per task. One executor of the bench (8 tasks, an ILLUSTRATIVE 8 GB or 16 GB heap) with the repair bay's unified-memory model (Spark's documented defaults); MODELLED. The evidence beside it is CAPTURED (14.03). */

const STATION = ST.spill;
const END = 5200;
const PARTS = [
  { value: "64" as const, label: "64" },
  { value: "192" as const, label: "192" },
];
const HEAP = [
  { value: "8" as const, label: "8 GB" },
  { value: "16" as const, label: "16 GB" },
];
const SPILLING = SLOW_PROFILES.spilling;
const FIXED = { ...applyLever(SPILLING, "spilling").after, basis: "modelled" as const, title: "Customer lifetime value, no spill" };

function useCase() {
  const parts = useTriage((s) => s.parts6);
  const heap = useTriage((s) => s.heap6);
  const v = spillView(parts, heap);
  return { parts, heap, v, p: v.spill.spilled ? SPILLING : FIXED };
}

function Scene() {
  const { parts, heap, v, p } = useCase();
  const items: PlateItem[] = [
    { id: "task", at: [padAt(3)[0], padAt(3)[1], 0.8], dx: -30, dy: -34, ring: v.spill.spilled ? "var(--warning-text)" : "var(--success-text)", factory: [`A TASK MAY HOLD ${fmtBytes(v.per.max)}`, `ITS PARTITION NEEDS ${fmtBytes(v.need)}`], technical: [`unified memory ÷ ${BENCH.cores} tasks = ${fmtBytes(v.per.max)}`, `${parts} partitions: ${fmtBytes(v.need)} each`] },
  ];
  if (v.spill.spilled) items.push({ id: "spill", at: [SPILL_AT[0], SPILL_AT[1], 0.3], dx: 50, dy: 20, ring: "var(--warning-text)", factory: ["SPILL TO LOCAL DISK", "SLOWER, NEVER FATAL"], technical: ["Spill (Disk)", `${fmtBytes(v.spill.spilledBytes)} per task (modelled)`] });
  else items.push({ id: "fits", at: [BENCH_F.c0 + 4, BENCH_F.r0 + 1.7, 1.2], dx: 20, dy: -50, ring: "var(--success-text)", factory: ["EVERYTHING FITS ON THE BENCH"], technical: ["no spill: each task holds its partition"] });
  return (
    <>
      <World>
        <BranchTree st={STATION} branch="spilling" p={p} />
        <SpillScene parts={parts} heap={heap} />
      </World>
      <AnchoredPlates station={STATION} items={items} />
      <Screen>
        <ProfileCard p={p} highlight="spilling" />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { parts, heap, v } = useCase();
  const set = useTriage((s) => s.set);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { parts6?: Parts6; heap6?: Heap6 } = {}) => {
    const cur = useTriage.getState();
    player.reset();
    set({ parts6: cur.parts6, heap6: cur.heap6, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ parts6: "64", heap6: "8" });
    schedule(() => restart({ parts6: "192" }), END + 300);
    schedule(() => restart({ parts6: "64", heap6: "16" }), (END + 300) * 2);
  };
  return (
    <>
      <MiniOverlay label="Spill per task (modelled)" value={v.spill.spilled ? fmtBytes(v.spill.spilledBytes) : "none"} />
      <ControlsOverlay>
        <ControlSegmented<Parts6> label="Shuffle partitions" value={parts} onChange={(x) => restart({ parts6: x })} options={PARTS} />
        <ControlSegmented<Heap6> label="Executor memory" value={heap} onChange={(x) => restart({ heap6: x })} options={HEAP} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { v } = useCase();
  const ev = spillEvidence();
  const facts: Fact[] = [
    { id: "per", label: "Memory a task may hold", value: fmtBytes(v.per.max), sub: `${fmtBytes(v.layout.unified)} unified ÷ ${BENCH.cores} tasks (illustrative executor)` },
    { id: "need", label: "Data per task", value: fmtBytes(v.need), sub: `61 GB shuffled over ${v.parts} partitions (modelled)`, better: "lower" },
    { id: "spill", label: "Spill per task", value: v.spill.spilled ? fmtBytes(v.spill.spilledBytes) : "none", sub: v.spill.spilled ? `${Math.round(v.spill.spilledShare * 100)}% of its data · about ${v.spill.slowdown.toFixed(1)}× slower (modelled)` : "it fits", better: "lower" },
    { id: "real", label: "Captured run", value: ev.after, sub: `was: ${ev.before}` },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: `● ${BENCH.cores} tasks start; each reads a ${fmtBytes(v.need)} partition (modelled)` },
    { at: SPILL_TL.fill1, line: "● The tasks pile their working data on the bench" },
    { at: SPILL_TL.fill3, line: v.spill.spilled ? `▲ The bench is full: each task writes ${fmtBytes(v.spill.spilledBytes)} to local disk` : "✓ Everything fits: no spill" },
    { at: SPILL_TL.end, line: v.spill.spilled ? "▲ Every spilled task is slower: the whole query waits for them" : "✓ The tasks finish in memory" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: STATION,
  zone: "Spill",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Tasks start", at: 0 },
      { id: "fill", label: "Bench fills", at: SPILL_TL.fill1 },
      { id: "full", label: "Bench full", at: SPILL_TL.fill3 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workbench", "spill-puddle", "pallet"]), context: [] },
  realNames: REAL_NAMES[6],
};
