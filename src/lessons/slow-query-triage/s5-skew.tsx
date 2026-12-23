"use client";

import { useTransform } from "framer-motion";
import { useSim, useT } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fmtMs, LEVERS, SLOW_PROFILES, TaskSummaryTable } from "../repair-bay";
import { BranchTree } from "./branch";
import { HOT_AT, SkewScene, SLICES_AT, tasksDone } from "./areas";
import { ProfileCard } from "./cards";
import { HOT_TASK, SKEW_FIXED, SKEW_TL } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useTriage } from "./store";
import { footAt, ST } from "./world";

/* Step 5 · Mechanism — Skew: one task holds the stage. Stage 17 of the demo query: the pallets and the straggler are the REAL captured join of 11.04 (open-source Spark, laptop); AQE's split is MODELLED by `applyLever`. */

const STATION = ST.skew;
const END = 9000;
const AQE = [
  { value: "off" as const, label: "Off" },
  { value: "on" as const, label: "On" },
];
type AqeChoice = "off" | "on";
const TABLE_AT = footAt(STATION, 690, 330, 0);

function useCase() {
  const aqe = useTriage((s) => s.aqe);
  const p = aqe ? { ...SKEW_FIXED.after, basis: "modelled" as const, title: "Orders joined to customers, AQE skew join" } : SLOW_PROFILES.skewed;
  return { aqe, p, ratio: p.tasks.maxMs / Math.max(1, p.tasks.medianMs) };
}

function Scene() {
  const { aqe, p, ratio } = useCase();
  const items: PlateItem[] = [
    aqe
      ? { id: "hot", at: [SLICES_AT[0], SLICES_AT[1], 0.6], dx: 20, dy: 40, ring: "var(--success-text)", factory: ["THE HOT PALLET IS SPLIT", "6 SLICES (MODELLED)"], technical: ["skew join: the partition is split", "6 tasks instead of 1 (modelled)"] }
      : { id: "hot", at: [HOT_AT[0], HOT_AT[1], 1.3], dx: 30, dy: -30, ring: "var(--warning-text)", factory: ["THE STRAGGLER", `${ratio.toFixed(0)}× THE MEDIAN TASK`], technical: [`task 17.${HOT_TASK}`, `max ÷ median = ${ratio.toFixed(1)}`] },
  ];
  return (
    <>
      <World>
        <BranchTree st={STATION} branch="skewed" p={p} />
        <SkewScene aqe={aqe} />
        <TaskSummaryTable c={TABLE_AT[0]} r={TABLE_AT[1]} h={0} stageId={17} flag={!aqe} scale={0.72} width={520} />
      </World>
      <AnchoredPlates station={STATION} items={items} />
      <Screen>
        <ProfileCard p={p} highlight="skewed" />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const t = useT();
  const { aqe } = useCase();
  const set = useTriage((s) => s.set);
  const text = useTransform(t, (v): string => `${tasksDone(v, aqe)}/32`);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (next: boolean) => {
    player.reset();
    set({ aqe: next });
    player.play();
  };
  const showMe = () => {
    restart(false);
    schedule(() => restart(true), END + 300);
  };
  return (
    <>
      <MiniOverlay label="Stage 17 · tasks done" value={text} />
      <ControlsOverlay>
        <ControlSegmented<AqeChoice> label="AQE skew join" value={aqe ? "on" : "off"} onChange={(v) => restart(v === "on")} options={AQE} />
        <ControlButton onClick={() => restart(aqe)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { aqe, p, ratio } = useCase();
  const real = LEVERS.skewed.real;
  const facts: Fact[] = [
    { id: "max", label: "Longest task", value: fmtMs(p.tasks.maxMs), sub: aqe ? "modelled after the split" : "captured: laptop timing", better: "lower" },
    { id: "median", label: "Median task", value: fmtMs(p.tasks.medianMs), sub: aqe ? "unchanged" : "captured: laptop timing" },
    { id: "ratio", label: "Longest ÷ median", value: `${ratio.toFixed(1)}×`, sub: "the course flags 5× or more", better: "lower" },
    { id: "real", label: "Captured AQE run", value: real ? real.after : "—", sub: real ? real.source : "" },
  ];
  const log = useTimedLog("s5", [
    { at: SKEW_TL.run, line: "● 32 tasks start on the join stage (the real captured run)" },
    { at: SKEW_TL.others, line: "● 31 of 32 tasks are done: their slots sit idle" },
    { at: aqe ? SKEW_TL.splitAt : undefined, line: "● AQE splits the hot partition into slices (modelled)" },
    { at: aqe ? SKEW_TL.splitEnd : SKEW_TL.hotEnd, line: aqe ? "✓ The slices finish: the stage is done (modelled)" : `▲ The straggler is done at last: the stage waited ${fmtMs(p.tasks.maxMs)} for it` },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: STATION,
  zone: "Skew",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "run", label: "Tasks run", at: SKEW_TL.run },
      { id: "idle", label: "Slots idle", at: SKEW_TL.others },
      { id: "end", label: "Stage ends", at: SKEW_TL.hotEnd },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "line-segment", "control-screen"]), context: [] },
  realNames: REAL_NAMES[5],
};
